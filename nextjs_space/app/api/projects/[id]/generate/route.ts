import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';
// Email notifications disabled
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { getVoiceById } from '@/lib/voices';
import { getAestheticEngine } from '@/lib/aesthetic-engines';
import { logUsage } from '@/lib/usage-tracking';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const LLM_API_URL = 'https://routellm.abacus.ai/v1/chat/completions';
const FFMPEG_CREATE_URL = 'https://apps.abacus.ai/api/createRunFfmpegCommandRequest';
const FFMPEG_STATUS_URL = 'https://apps.abacus.ai/api/getRunFfmpegCommandStatus';

// Paid subscription plans that get cinematic video quality
const PAID_PLANS = ['visionary', 'creator', 'pro', 'premium', 'enterprise'];

function sendEvent(controller: ReadableStreamDefaultController, data: Record<string, unknown>) {
  try {
    const encoder = new TextEncoder();
    controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
  } catch {
    // Controller already closed (client disconnected) – ignore
  }
}

function safeClose(controller: ReadableStreamDefaultController) {
  try {
    controller.close();
  } catch {
    // Already closed – ignore
  }
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }
  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  // Get user subscription info (include VIP status)
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { subscriptionPlan: true, subscriptionStatus: true, isVIP: true, vipType: true },
  });

  const isVIP = user?.isVIP === true;
  const hasPaidPlan = user && PAID_PLANS.includes(user.subscriptionPlan?.toLowerCase() || '');
  const isPaidUser = hasPaidPlan || isVIP;
  const videoQuality = isPaidUser ? 'cinematic' : 'slideshow';

  const project = await prisma.project.findFirst({
    where: { id: params.id, userId },
    include: { 
      scenes: { orderBy: { orderIndex: 'asc' } },
      voiceConfig: true,
      book: { 
        include: { 
          characters: true // Get all characters for the book
        } 
      },
    },
  });

  if (!project) {
    return new Response(JSON.stringify({ error: 'Project not found' }), { status: 404 });
  }

  // Get locked characters for consistent image generation
  const lockedCharacters = project.book?.characters?.filter(c => c.isLocked && c.visualPrompt) || [];
  const characterPromptSection = lockedCharacters.length > 0
    ? `\n\nIMPORTANT CHARACTER CONSISTENCY: The following characters must appear exactly as described whenever they are in a scene:\n${lockedCharacters.map(c => `- ${c.visualPrompt}`).join('\n')}`
    : '';

  // Get aesthetic engine - project override takes precedence over book default
  const bookAestheticEngine = project.aestheticEngine || project.book?.aestheticEngine;
  const aestheticEngine = bookAestheticEngine ? getAestheticEngine(bookAestheticEngine) : null;
  const aestheticStylePrompt = aestheticEngine?.stylePrompt || '';
  const aestheticNegativePrompt = aestheticEngine?.negativePrompt || '';

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Update status with video quality
        await prisma.project.update({ 
          where: { id: params.id }, 
          data: { status: 'generating', errorMessage: null, videoQuality } 
        });

        // ========== STEP 1: ANALYZE SCENES ==========
        await sendEvent(controller, { 
          step: 'analyze', 
          message: `Analyzing chapter into scenes... (${isPaidUser ? 'Cinematic' : 'Standard'} quality)`, 
          progress: 5,
          videoQuality,
        });

        const voiceStylePrompts: Record<string, string> = {
          dramatic: 'Use dramatic, cinematic narration with emotional depth and vivid imagery.',
          neutral: 'Use clear, professional narration with balanced delivery.',
          warm: 'Use warm, conversational narration with an inviting, friendly tone.',
        };
        const styleInstruction = voiceStylePrompts[project.voiceStyle] || voiceStylePrompts.dramatic;

        // Pacing affects narration length
        const pacingGuide: Record<string, string> = {
          slow: 'Write longer, more detailed narration (4-6 sentences per scene). Take time to build atmosphere and emotion.',
          balanced: 'Write moderate narration (2-3 sentences per scene). Balance description with forward momentum.',
          fast: 'Write concise, punchy narration (1-2 sentences per scene). Keep the pace energetic and dynamic.',
        };
        const pacingInstruction = pacingGuide[project.pacing] || pacingGuide.balanced;
        const targetScenes = project.sceneCount || 6;

        const analyzePrompt = `Analyze this book chapter and identify exactly ${targetScenes} key visual scenes for a video adaptation.
For each scene, provide:
1. A short title (3-5 words)
2. A detailed visual description for image generation (50-80 words, cinematic, specific visual elements)
3. Narration text to be spoken (${pacingInstruction} ${styleInstruction})

Chapter Text:
${project.chapterText}

Respond ONLY with valid JSON array:
[{"title": "...", "description": "...", "narration": "..."}]`;

        const analyzeRes = await fetch(LLM_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
          body: JSON.stringify({ model: 'gpt-4.1-mini', messages: [{ role: 'user', content: analyzePrompt }], max_tokens: 4000 }),
        });

        if (!analyzeRes.ok) throw new Error('Failed to analyze scenes');
        const analyzeData = await analyzeRes.json();
        const rawContent = analyzeData?.choices?.[0]?.message?.content ?? '[]';
        const jsonMatch = rawContent.match(/\[\s*\{[\s\S]*\}\s*\]/);
        const scenesArray = JSON.parse(jsonMatch?.[0] ?? '[]');

        if (!scenesArray.length) throw new Error('No scenes generated');

        // Log scene analysis usage
        await logUsage({
          userId,
          projectId: params.id,
          operationType: 'scene_analysis',
          model: 'gpt-4.1-mini',
          inputTokens: Math.round(project.chapterText?.length || 0 / 4), // rough estimate
          outputTokens: Math.round(rawContent.length / 4),
          metadata: { sceneCount: scenesArray.length },
        });

        // Delete old scenes and create new ones
        await prisma.scene.deleteMany({ where: { projectId: params.id } });
        const createdScenes = await Promise.all(
          scenesArray.map((s: { title: string; description: string; narration: string }, i: number) =>
            prisma.scene.create({
              data: {
                projectId: params.id,
                orderIndex: i,
                title: s.title || `Scene ${i + 1}`,
                description: s.description || '',
                narrationText: s.narration || '',
              },
            })
          )
        );

        await sendEvent(controller, { step: 'analyze', message: `Created ${createdScenes.length} scenes`, progress: 15 });

        // ========== STEP 2: GENERATE IMAGES WITH CHARACTER CONSISTENCY ==========
        const totalScenes = createdScenes.length;
        for (let i = 0; i < totalScenes; i++) {
          const scene = createdScenes[i];
          const progressPct = 15 + Math.round((i / totalScenes) * 35);
          await sendEvent(controller, { step: 'images', message: `Generating image ${i + 1}/${totalScenes}...`, progress: progressPct });

          // Build image prompt with character consistency and aesthetic style
          let imagePrompt = `Cinematic, high-quality illustration: ${scene.description}.`;
          
          // Apply aesthetic engine style if configured
          if (aestheticStylePrompt) {
            imagePrompt += ` VISUAL STYLE: ${aestheticStylePrompt}.`;
            if (aestheticNegativePrompt) {
              imagePrompt += ` AVOID: ${aestheticNegativePrompt}.`;
            }
          } else {
            imagePrompt += ` Style: dramatic lighting, rich colors, film-like composition.`;
          }
          
          // Inject locked character descriptions for consistency
          if (characterPromptSection) {
            imagePrompt += characterPromptSection;
          }
          
          const imgRes = await fetch(LLM_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
            body: JSON.stringify({
              model: 'gpt-5.1',
              modalities: ['image'],
              messages: [{ role: 'user', content: imagePrompt }],
              image_config: { size: '1792x1024', quality: 'hd' },
            }),
          });

          if (imgRes.ok) {
            const imgData = await imgRes.json();
            // Handle multiple response formats from the API
            let imageUrl = imgData?.choices?.[0]?.message?.image_urls?.[0] ?? null;
            if (!imageUrl) {
              // Try alternative response format: images[].image_url.url
              imageUrl = imgData?.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;
            }
            if (imageUrl) {
              // If it's a base64 data URL, upload to S3 to get a public URL for FFmpeg
              if (imageUrl.startsWith('data:')) {
                try {
                  const base64Data = imageUrl.split(',')[1] ?? '';
                  const buffer = Buffer.from(base64Data, 'base64');
                  const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
                    `scene_${params.id}_${i}.png`, 'image/png', true
                  );
                  await fetch(uploadUrl, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'image/png', 'Content-Disposition': 'attachment' },
                    body: buffer,
                  });
                  const publicUrl = await getFileUrl(cloud_storage_path, true);
                  imageUrl = publicUrl;
                } catch (uploadErr) {
                  console.error(`Failed to upload scene ${i} image to S3:`, uploadErr);
                }
              }
              await prisma.scene.update({ where: { id: scene.id }, data: { imageUrl } });
              
              // Log image generation usage
              await logUsage({
                userId,
                projectId: params.id,
                operationType: 'image_generation',
                model: 'gpt-5.1',
                imageCount: 1,
                metadata: { sceneIndex: i, quality: 'hd', size: '1792x1024' },
              });
            }
          } else {
            console.error(`Image generation failed for scene ${i}:`, await imgRes.text().catch(() => 'unknown'));
          }
          await new Promise((r) => setTimeout(r, 1000));
        }

        await sendEvent(controller, { step: 'images', message: 'All images generated', progress: 50 });

        // ========== STEP 3: GENERATE AUDIO (Edge TTS with Custom Voice) ==========
        // Priority: 1) Custom VoiceConfig, 2) voiceStyle mapping, 3) Default
        const voiceMap: Record<string, string> = {
          dramatic: 'en-US-GuyNeural',
          neutral: 'en-US-AriaNeural',
          warm: 'en-US-JennyNeural',
          narrator: 'en-US-GuyNeural',
        };
        
        // Use custom voice config if available, otherwise fallback to style mapping
        let selectedVoice = voiceMap[project.voiceStyle] || 'en-US-GuyNeural';
        if (project.voiceConfig?.voiceName) {
          selectedVoice = project.voiceConfig.voiceName;
          const voiceInfo = getVoiceById(selectedVoice);
          await sendEvent(controller, { 
            step: 'audio', 
            message: `Using voice: ${voiceInfo?.name || selectedVoice} (${voiceInfo?.languageName || 'Unknown'})`, 
            progress: 50 
          });
        }
        
        const updatedScenes = await prisma.scene.findMany({ where: { projectId: params.id }, orderBy: { orderIndex: 'asc' } });

        for (let i = 0; i < updatedScenes.length; i++) {
          const scene = updatedScenes[i];
          const progressPct = 50 + Math.round((i / updatedScenes.length) * 25);
          await sendEvent(controller, { step: 'audio', message: `Generating narration ${i + 1}/${updatedScenes.length}...`, progress: progressPct });

          if (!scene.narrationText) continue;
          try {
            const tts = new MsEdgeTTS();
            await tts.setMetadata(selectedVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
            const result = tts.toStream(scene.narrationText);
            const audioStream = result.audioStream;
            const chunks: Buffer[] = [];
            for await (const chunk of audioStream) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            }
            const buffer = Buffer.concat(chunks);

            if (buffer.length > 0) {
              const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
                `audio_${params.id}_${i}.mp3`, 'audio/mpeg', true
              );
              const uploadHeaders: Record<string, string> = { 'Content-Type': 'audio/mpeg' };
              const presignedUrl = new URL(uploadUrl);
              const signedHeaders = presignedUrl.searchParams.get('X-Amz-SignedHeaders') || '';
              if (signedHeaders.includes('content-disposition')) {
                uploadHeaders['Content-Disposition'] = 'attachment';
              }
              await fetch(uploadUrl, { method: 'PUT', headers: uploadHeaders, body: buffer });
              const audioUrl = await getFileUrl(cloud_storage_path, true);
              await prisma.scene.update({ where: { id: scene.id }, data: { audioUrl } });
              
              // Log TTS usage (free via Edge TTS)
              const audioDurationSec = buffer.length / (48000 / 8); // rough estimate: 48kbps mono
              await logUsage({
                userId,
                projectId: params.id,
                operationType: 'tts',
                model: 'msedge-tts',
                audioDuration: audioDurationSec,
                metadata: { sceneIndex: i, voice: selectedVoice },
              });
            }
          } catch (ttsErr) {
            console.error(`TTS generation failed for scene ${i}:`, ttsErr);
            await sendEvent(controller, { step: 'audio', message: `Warning: Audio for scene ${i + 1} could not be generated, will use silence`, progress: 50 + Math.round((i / updatedScenes.length) * 25) });
          }
          await new Promise((r) => setTimeout(r, 300));
        }

        await sendEvent(controller, { step: 'audio', message: 'All narration generated', progress: 75 });

        // ========== STEP 4: ASSEMBLE VIDEO ==========
        await sendEvent(controller, { step: 'video', message: 'Assembling final video...', progress: 80 });

        const finalScenes = await prisma.scene.findMany({ where: { projectId: params.id }, orderBy: { orderIndex: 'asc' } });
        const validScenes = finalScenes.filter((s) => s.imageUrl);

        if (validScenes.length === 0) throw new Error('No valid scenes for video');

        // Build FFmpeg command - CINEMATIC (Ken Burns) for paid, SLIDESHOW for free
        const inputFiles: Record<string, string> = {};
        const pacingDuration: Record<string, number> = { slow: 12, balanced: 8, fast: 5 };
        const duration = pacingDuration[project.pacing] || 8; // seconds per scene
        const fps = 24;
        const frames = duration * fps; // 192 frames per scene
        const inputParts: string[] = [];
        const filterParts: string[] = [];
        const n = validScenes.length;

        // Ken Burns effect variations for CINEMATIC motion (PAID users only)
        const kenBurnsEffects = [
          // Slow zoom in from center
          `zoompan=z='min(zoom+0.001,1.3)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
          // Slow zoom out from center
          `zoompan=z='if(lte(zoom,1.0),1.3,max(1.001,zoom-0.001))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
          // Pan left to right with slight zoom
          `zoompan=z='min(zoom+0.0005,1.15)':x='if(lte(on,1),0,min(x+2,iw-iw/zoom))':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
          // Pan right to left with slight zoom  
          `zoompan=z='min(zoom+0.0005,1.15)':x='if(lte(on,1),iw-iw/zoom,max(x-2,0))':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
          // Zoom in on upper portion (dramatic reveal)
          `zoompan=z='min(zoom+0.0012,1.35)':x='iw/2-(iw/zoom/2)':y='if(lte(on,1),ih/4,min(y+0.5,ih/2-ih/zoom/2))':d=${frames}:s=1280x720:fps=${fps}`,
          // Diagonal pan (top-left to center) with zoom
          `zoompan=z='min(zoom+0.0008,1.25)':x='if(lte(on,1),0,min(x+1.5,iw/2-iw/zoom/2))':y='if(lte(on,1),0,min(y+0.8,ih/2-ih/zoom/2))':d=${frames}:s=1280x720:fps=${fps}`,
        ];

        // Collect scenes that have audio (public URLs, not data: URIs)
        const scenesWithAudio = validScenes.filter(s => s.audioUrl && !s.audioUrl.startsWith('data:'));
        const hasAnyAudio = scenesWithAudio.length > 0;
        const allHaveAudio = scenesWithAudio.length === n;
        
        console.log(`[Video Assembly] ${scenesWithAudio.length}/${n} scenes have audio. isPaidUser=${isPaidUser}, isVIP=${isVIP}, videoQuality=${videoQuality}`);

        // Images first (in_1 .. in_N)
        for (let i = 0; i < n; i++) {
          const imgKey = `in_${i + 1}`;
          inputFiles[imgKey] = validScenes[i].imageUrl!;
          
          if (isPaidUser) {
            // CINEMATIC: Ken Burns effects with pan & zoom
            inputParts.push(`-i {{${imgKey}}}`);
            const kbEffect = kenBurnsEffects[i % kenBurnsEffects.length];
            filterParts.push(
              `[${i}:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,${kbEffect},fade=t=in:st=0:d=0.8,fade=t=out:st=${duration - 0.8}:d=0.8[v${i}]`
            );
          } else {
            // SLIDESHOW: Static images with fade transitions (FREE users)
            inputParts.push(`-loop 1 -t ${duration} -i {{${imgKey}}}`);
            filterParts.push(
              `[${i}:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fade=t=in:st=0:d=1,fade=t=out:st=${duration - 1}:d=1[v${i}]`
            );
          }
        }

        // Audio inputs (in_a1 .. in_aN) appended after images
        // Include audio if ANY scene has audio; generate silence for scenes missing audio
        if (hasAnyAudio) {
          for (let i = 0; i < n; i++) {
            const scene = validScenes[i];
            const hasAudio = scene.audioUrl && !scene.audioUrl.startsWith('data:');
            if (hasAudio) {
              const audKey = `in_a${i + 1}`;
              inputFiles[audKey] = scene.audioUrl!;
              inputParts.push(`-i {{${audKey}}}`);
            } else {
              // Generate silence via lavfi for scenes without audio
              inputParts.push(`-f lavfi -t ${duration} -i anullsrc=channel_layout=mono:sample_rate=24000`);
            }
          }
        }

        const videoConcatInputs = Array.from({ length: n }, (_, i) => `[v${i}]`).join('');

        let filterComplex: string;
        let mapArgs: string;
        if (hasAnyAudio) {
          const audioFilters = Array.from({ length: n }, (_, i) => `[${n + i}:a]apad=whole_dur=${duration},atrim=0:${duration},afade=t=in:st=0:d=0.3,afade=t=out:st=${duration - 0.3}:d=0.3[a${i}]`).join('; ');
          const audioConcatInputs = Array.from({ length: n }, (_, i) => `[a${i}]`).join('');
          filterComplex = filterParts.join('; ') + '; ' + audioFilters +
            `; ${videoConcatInputs}concat=n=${n}:v=1:a=0[outv]; ${audioConcatInputs}concat=n=${n}:v=0:a=1[outa]`;
          mapArgs = '-map "[outv]" -map "[outa]" -c:v libx264 -c:a aac -b:a 192k';
        } else {
          filterComplex = filterParts.join('; ') +
            `; ${videoConcatInputs}concat=n=${n}:v=1:a=0[outv]`;
          mapArgs = '-map "[outv]" -c:v libx264';
        }

        const ffmpegCommand = `${inputParts.join(' ')} -filter_complex "${filterComplex}" ${mapArgs} -pix_fmt yuv420p -r 24 -preset fast -crf 23 -movflags +faststart {{out_1}}`;

        const ffmpegRes = await fetch(FFMPEG_CREATE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deployment_token: process.env.ABACUSAI_API_KEY,
            input_files: inputFiles,
            output_files: { out_1: 'video.mp4' },
            ffmpeg_command: ffmpegCommand,
            max_command_run_seconds: 600,
          }),
        });

        if (!ffmpegRes.ok) throw new Error('Failed to create FFmpeg request');
        const ffmpegData = await ffmpegRes.json();
        const requestId = ffmpegData?.request_id;

        if (!requestId) throw new Error('No request ID from FFmpeg');

        // Poll for completion
        let videoUrl = '';
        for (let attempt = 0; attempt < 300; attempt++) {
          await new Promise((r) => setTimeout(r, 2000));

          const statusRes = await fetch(FFMPEG_STATUS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ request_id: requestId, deployment_token: process.env.ABACUSAI_API_KEY }),
          });
          const statusData = await statusRes.json();
          const status = statusData?.status ?? 'FAILED';

          if (status === 'SUCCESS') {
            videoUrl = statusData?.result?.result?.out_1 ?? '';
            break;
          } else if (status === 'FAILED') {
            throw new Error(statusData?.result?.error ?? 'Video assembly failed');
          }

          await sendEvent(controller, { step: 'video', message: `Assembling video... (${Math.min(80 + Math.round((attempt / 60) * 15), 95)}%)`, progress: Math.min(80 + Math.round((attempt / 60) * 15), 95) });
        }

        if (!videoUrl) throw new Error('Video assembly timed out');

        // Update project
        const thumbUrl = validScenes[0]?.imageUrl || '';
        await prisma.project.update({
          where: { id: params.id },
          data: { status: 'completed', videoUrl, thumbnailUrl: thumbUrl },
        });

        // Log video assembly usage (free via Abacus FFmpeg API)
        await logUsage({
          userId,
          projectId: params.id,
          operationType: 'video_assembly',
          model: 'ffmpeg-api',
          metadata: { 
            sceneCount: validScenes.length, 
            quality: videoQuality,
            hasAudio: scenesWithAudio.length > 0,
          },
        });

        // If the book doesn't have a master video yet, set this as the master
        if (project.bookId) {
          const book = await prisma.book.findUnique({ where: { id: project.bookId }, select: { masterVideoUrl: true } });
          if (book && !book.masterVideoUrl) {
            await prisma.book.update({
              where: { id: project.bookId },
              data: { masterVideoUrl: videoUrl, masterThumbnailUrl: thumbUrl },
            });
          }
        }

        await sendEvent(controller, { step: 'complete', message: 'Video generated successfully!', progress: 100, status: 'completed', videoUrl });
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'An error occurred';
        await prisma.project.update({ where: { id: params.id }, data: { status: 'failed', errorMessage: errorMsg } });
        await sendEvent(controller, { step: 'error', message: errorMsg, status: 'error' });
      } finally {
        safeClose(controller);
      }
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
  });
}
