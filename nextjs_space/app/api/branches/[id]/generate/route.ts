export const dynamic = 'force-dynamic';
export const maxDuration = 300;

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { logUsage, deductCredits } from '@/lib/usage-tracking';
import { checkVideoGenerationLimit, CREDIT_COSTS } from '@/lib/usage-limits';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';
import { edgeTtsToBuffer, EDGE_TTS_OUTPUT_FORMAT } from '@/lib/edge-tts';
import { getVoiceById } from '@/lib/voices';
import { getAestheticEngine } from '@/lib/aesthetic-engines';

const LLM_API_URL = 'https://routellm.abacus.ai/v1/chat/completions';
const FFMPEG_CREATE_URL = 'https://apps.abacus.ai/api/createRunFfmpegCommandRequest';
const FFMPEG_STATUS_URL = 'https://apps.abacus.ai/api/getRunFfmpegCommandStatus';

function sendEvent(controller: ReadableStreamDefaultController, data: Record<string, unknown>) {
  try {
    const encoder = new TextEncoder();
    controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
  } catch { /* ignore */ }
}

function safeClose(controller: ReadableStreamDefaultController) {
  try { controller.close(); } catch { /* ignore */ }
}

// POST /api/branches/[id]/generate - Generate "What If" video for a branch
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }
  const userId = (session.user as { id?: string })?.id;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  // ── USAGE LIMIT CHECK ──
  const limitCheck = await checkVideoGenerationLimit(userId);
  if (!limitCheck.allowed) {
    return new Response(
      JSON.stringify({ error: limitCheck.reason, limitReached: true }),
      { status: 403 }
    );
  }

  // Deduct credits
  try {
    await deductCredits(userId, CREDIT_COSTS.branch_video, 'branch_video', params.id, 'Branch "What If" video generation');
  } catch { /* best-effort */ }

  // Get branch with plot point and book context
  const branch = await prisma.narrativeBranch.findUnique({
    where: { id: params.id },
    include: {
      plotPoint: {
        include: {
          book: {
            include: { characters: true },
          },
        },
      },
    },
  });

  if (!branch) {
    return new Response(JSON.stringify({ error: 'Branch not found' }), { status: 404 });
  }

  if (branch.userId !== userId) {
    return new Response(JSON.stringify({ error: 'Not authorized' }), { status: 403 });
  }

  const book = branch.plotPoint.book;
  const plotPoint = branch.plotPoint;

  // Get locked characters for consistency
  const lockedCharacters = book.characters?.filter(c => c.isLocked && c.visualPrompt) || [];
  const characterPromptSection = lockedCharacters.length > 0
    ? `\n\nCHARACTER CONSISTENCY: ${lockedCharacters.map(c => c.visualPrompt).join('; ')}`
    : '';

  // Get aesthetic engine
  const aestheticEngine = book.aestheticEngine ? getAestheticEngine(book.aestheticEngine) : null;
  const aestheticStyle = aestheticEngine?.stylePrompt || 'dramatic lighting, rich colors, film-like composition';

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Update branch status
        await prisma.narrativeBranch.update({
          where: { id: params.id },
          data: { status: 'generating' },
        });

        // ========== STEP 1: REWRITE NARRATIVE ==========
        sendEvent(controller, { step: 'rewrite', message: 'Rewriting alternative narrative...', progress: 5 });

        const rewritePrompt = `You are a master storyteller. Rewrite this story moment based on the alternative scenario.

ORIGINAL PLOT POINT:
"${plotPoint.title}"
${plotPoint.description}

Original passage:
"${plotPoint.originalText}"

ALTERNATIVE SCENARIO ("What If"):
Title: ${branch.title}
Premise: ${branch.premise}

Rewrite this moment with the alternative scenario. Create a compelling 3-4 paragraph narrative that:
1. Diverges from the original at this decision point
2. Shows the immediate consequences of this different choice
3. Maintains the characters' voices and the story's tone
4. Creates dramatic tension and emotional impact

Write the rewritten narrative (300-500 words):`;

        const rewriteRes = await fetch(LLM_API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'gpt-4.1',
            messages: [{ role: 'user', content: rewritePrompt }],
            max_tokens: 2000,
          }),
        });

        if (!rewriteRes.ok) throw new Error('Failed to rewrite narrative');
        const rewriteData = await rewriteRes.json();
        const rewrittenText = rewriteData?.choices?.[0]?.message?.content || '';

        await prisma.narrativeBranch.update({
          where: { id: params.id },
          data: { rewrittenText },
        });

        sendEvent(controller, { step: 'rewrite', message: 'Narrative rewritten', progress: 15 });

        // ========== STEP 2: ANALYZE INTO SCENES ==========
        sendEvent(controller, { step: 'analyze', message: 'Breaking into scenes...', progress: 20 });

        const scenePrompt = `Analyze this alternative narrative and create exactly 4 visual scenes for a video.

Narrative:
"${rewrittenText}"

For each scene provide:
1. title: Short scene title (3-5 words)
2. description: Visual description for image generation (50-80 words, cinematic details)
3. narration: Narration text to be spoken (2-3 sentences)

Respond with ONLY valid JSON:
[{"title": "...", "description": "...", "narration": "..."}]`;

        const sceneRes = await fetch(LLM_API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'gpt-4.1-mini',
            messages: [{ role: 'user', content: scenePrompt }],
            max_tokens: 2000,
            response_format: { type: 'json_object' },
          }),
        });

        if (!sceneRes.ok) throw new Error('Failed to analyze scenes');
        const sceneData = await sceneRes.json();
        const rawScenes = sceneData?.choices?.[0]?.message?.content || '[]';
        
        let scenes: Array<{ title: string; description: string; narration: string; imageUrl?: string; audioUrl?: string }>;
        try {
          const parsed = JSON.parse(rawScenes);
          scenes = Array.isArray(parsed) ? parsed : parsed.scenes || [];
        } catch {
          scenes = [];
        }

        if (scenes.length === 0) throw new Error('No scenes generated');

        // Log usage for analysis
        await logUsage({
          userId,
          operationType: 'scene_analysis',
          model: 'gpt-4.1',
          metadata: { type: 'branch_rewrite', branchId: params.id },
        });

        sendEvent(controller, { step: 'analyze', message: `Created ${scenes.length} scenes`, progress: 25 });

        // ========== STEP 3: GENERATE IMAGES ==========
        for (let i = 0; i < scenes.length; i++) {
          const scene = scenes[i];
          const progress = 25 + Math.round((i / scenes.length) * 30);
          sendEvent(controller, { step: 'images', message: `Generating image ${i + 1}/${scenes.length}...`, progress });

          const imagePrompt = `Cinematic illustration: ${scene.description}. Style: ${aestheticStyle}.${characterPromptSection} No text or words.`;

          const imgRes = await fetch(LLM_API_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
            },
            body: JSON.stringify({
              model: 'gpt-5.1',
              modalities: ['image'],
              messages: [{ role: 'user', content: imagePrompt }],
              image_config: { size: '1792x1024', quality: 'hd' },
            }),
          });

          if (imgRes.ok) {
            const imgData = await imgRes.json();
            let imageUrl = imgData?.choices?.[0]?.message?.image_urls?.[0] ??
                           imgData?.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;

            if (imageUrl?.startsWith('data:')) {
              const base64Data = imageUrl.split(',')[1] ?? '';
              const buffer = Buffer.from(base64Data, 'base64');
              const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
                `branch_${params.id}_scene_${i}.png`, 'image/png', true
              );
              await fetch(uploadUrl, {
                method: 'PUT',
                headers: { 'Content-Type': 'image/png', 'Content-Disposition': 'attachment' },
                body: buffer,
              });
              imageUrl = await getFileUrl(cloud_storage_path, true);
            }

            scene.imageUrl = imageUrl;

            await logUsage({
              userId,
              operationType: 'image_generation',
              model: 'gpt-5.1',
              imageCount: 1,
              metadata: { branchId: params.id, sceneIndex: i },
            });
          }

          await new Promise(r => setTimeout(r, 500));
        }

        sendEvent(controller, { step: 'images', message: 'All images generated', progress: 55 });

        // ========== STEP 4: GENERATE AUDIO ==========
        for (let i = 0; i < scenes.length; i++) {
          const scene = scenes[i];
          const progress = 55 + Math.round((i / scenes.length) * 20);
          sendEvent(controller, { step: 'audio', message: `Generating narration ${i + 1}/${scenes.length}...`, progress });

          if (!scene.narration) continue;

          try {
            const buffer = await edgeTtsToBuffer(
              scene.narration,
              'en-US-GuyNeural',
              EDGE_TTS_OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
            );

            if (buffer.length > 0) {
              const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
                `branch_${params.id}_audio_${i}.mp3`, 'audio/mpeg', true
              );
              const uploadHeaders: Record<string, string> = { 'Content-Type': 'audio/mpeg' };
              const presignedUrl = new URL(uploadUrl);
              if (presignedUrl.searchParams.get('X-Amz-SignedHeaders')?.includes('content-disposition')) {
                uploadHeaders['Content-Disposition'] = 'attachment';
              }
              await fetch(uploadUrl, { method: 'PUT', headers: uploadHeaders, body: buffer });
              scene.audioUrl = await getFileUrl(cloud_storage_path, true);
            }
          } catch (ttsErr) {
            console.error(`TTS error for branch scene ${i}:`, ttsErr);
          }

          await new Promise(r => setTimeout(r, 200));
        }

        sendEvent(controller, { step: 'audio', message: 'All narration generated', progress: 75 });

        // Save scenes to branch
        await prisma.narrativeBranch.update({
          where: { id: params.id },
          data: { scenes: JSON.stringify(scenes) },
        });

        // ========== STEP 5: ASSEMBLE VIDEO ==========
        sendEvent(controller, { step: 'video', message: 'Assembling alternative video...', progress: 80 });

        const validScenes = scenes.filter(s => s.imageUrl);
        if (validScenes.length === 0) throw new Error('No valid scenes for video');

        const inputFiles: Record<string, string> = {};
        const duration = 8;
        const inputParts: string[] = [];
        const filterParts: string[] = [];
        const n = validScenes.length;

        // Build FFmpeg command (slideshow style)
        for (let i = 0; i < n; i++) {
          const imgKey = `in_${i + 1}`;
          inputFiles[imgKey] = validScenes[i].imageUrl!;
          inputParts.push(`-loop 1 -t ${duration} -i {{${imgKey}}}`);
          filterParts.push(
            `[${i}:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fade=t=in:st=0:d=1,fade=t=out:st=${duration - 1}:d=1[v${i}]`
          );
        }

        // Add audio
        const scenesWithAudio = validScenes.filter(s => s.audioUrl);
        for (let i = 0; i < n; i++) {
          if (validScenes[i].audioUrl) {
            const audKey = `in_a${i + 1}`;
            inputFiles[audKey] = validScenes[i].audioUrl!;
            inputParts.push(`-i {{${audKey}}}`);
          }
        }

        const videoConcat = validScenes.map((_, i) => `[v${i}]`).join('');
        let filterComplex = filterParts.join(';');
        filterComplex += `;${videoConcat}concat=n=${n}:v=1:a=0[outv]`;

        let outputMap = '-map "[outv]"';
        if (scenesWithAudio.length === n) {
          const audioStreams = validScenes.map((_, i) => `[${n + i}:a]`).join('');
          filterComplex += `;${audioStreams}concat=n=${n}:v=0:a=1[outa]`;
          outputMap = '-map "[outv]" -map "[outa]"';
        }

        const ffmpegCmd = `${inputParts.join(' ')} -filter_complex "${filterComplex}" ${outputMap} -c:v libx264 -preset fast -crf 23 -c:a aac -b:a 128k -movflags +faststart -y {{out_1}}`;

        const ffmpegRes = await fetch(FFMPEG_CREATE_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
          },
          body: JSON.stringify({
            ffmpeg_command: ffmpegCmd,
            input_files: inputFiles,
            output_file_formats: { out_1: 'mp4' },
          }),
        });

        if (!ffmpegRes.ok) throw new Error('FFmpeg request failed');
        const { requestId } = await ffmpegRes.json();

        // Poll for completion
        let videoUrl = '';
        for (let attempt = 0; attempt < 60; attempt++) {
          await new Promise(r => setTimeout(r, 3000));
          const statusRes = await fetch(`${FFMPEG_STATUS_URL}?requestId=${requestId}`, {
            headers: { Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
          });
          const statusData = await statusRes.json();

          if (statusData?.result?.status === 'completed') {
            videoUrl = statusData?.result?.result?.out_1 ?? '';
            break;
          } else if (statusData?.result?.status === 'failed') {
            throw new Error('Video assembly failed');
          }
          sendEvent(controller, { step: 'video', message: `Assembling... (${Math.min(80 + attempt, 95)}%)`, progress: Math.min(80 + attempt, 95) });
        }

        if (!videoUrl) throw new Error('Video assembly timed out');

        // Update branch with video
        const thumbnailUrl = validScenes[0]?.imageUrl || '';
        await prisma.narrativeBranch.update({
          where: { id: params.id },
          data: {
            status: 'video_ready',
            videoUrl,
            thumbnailUrl,
          },
        });

        sendEvent(controller, {
          step: 'complete',
          message: 'Alternative video generated!',
          progress: 100,
          status: 'completed',
          videoUrl,
        });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Generation failed';
        await prisma.narrativeBranch.update({
          where: { id: params.id },
          data: { status: 'draft' },
        });
        sendEvent(controller, { step: 'error', message: errorMsg, status: 'error' });
      } finally {
        safeClose(controller);
      }
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
  });
}
