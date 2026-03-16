import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';
import { sendNotificationEmail, videoCompleteEmail, videoFailedEmail } from '@/lib/notifications';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const LLM_API_URL = 'https://routellm.abacus.ai/v1/chat/completions';
const TTS_API_URL = 'https://routellm.abacus.ai/v1/audio/speech';
const FFMPEG_API_URL = process.env.FFMPEG_API_URL ?? '';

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

  const project = await prisma.project.findFirst({
    where: { id: params.id, userId },
    include: { scenes: { orderBy: { orderIndex: 'asc' } } },
  });

  if (!project) {
    return new Response(JSON.stringify({ error: 'Project not found' }), { status: 404 });
  }

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Update status
        await prisma.project.update({ where: { id: params.id }, data: { status: 'generating', errorMessage: null } });

        // ========== STEP 1: ANALYZE SCENES ==========
        await sendEvent(controller, { step: 'analyze', message: 'Analyzing chapter into scenes...', progress: 5 });

        const voiceStylePrompts: Record<string, string> = {
          dramatic: 'Use dramatic, cinematic narration with emotional depth and vivid imagery.',
          neutral: 'Use clear, professional narration with balanced delivery.',
          warm: 'Use warm, conversational narration with an inviting, friendly tone.',
        };
        const styleInstruction = voiceStylePrompts[project.voiceStyle] || voiceStylePrompts.dramatic;

        const analyzePrompt = `Analyze this book chapter and identify exactly 6 key visual scenes for a video adaptation.
For each scene, provide:
1. A short title (3-5 words)
2. A detailed visual description for image generation (50-80 words, cinematic, specific visual elements)
3. Narration text to be spoken (2-3 sentences, ${styleInstruction})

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

        // ========== STEP 2: GENERATE IMAGES ==========
        const totalScenes = createdScenes.length;
        for (let i = 0; i < totalScenes; i++) {
          const scene = createdScenes[i];
          const progressPct = 15 + Math.round((i / totalScenes) * 35);
          await sendEvent(controller, { step: 'images', message: `Generating image ${i + 1}/${totalScenes}...`, progress: progressPct });

          const imagePrompt = `Cinematic, high-quality illustration: ${scene.description}. Style: dramatic lighting, rich colors, film-like composition.`;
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
            }
          } else {
            console.error(`Image generation failed for scene ${i}:`, await imgRes.text().catch(() => 'unknown'));
          }
          await new Promise((r) => setTimeout(r, 1000));
        }

        await sendEvent(controller, { step: 'images', message: 'All images generated', progress: 50 });

        // ========== STEP 3: GENERATE AUDIO ==========
        const voiceMap: Record<string, string> = { dramatic: 'onyx', neutral: 'alloy', warm: 'nova' };
        const voice = voiceMap[project.voiceStyle] || 'onyx';
        const updatedScenes = await prisma.scene.findMany({ where: { projectId: params.id }, orderBy: { orderIndex: 'asc' } });

        for (let i = 0; i < updatedScenes.length; i++) {
          const scene = updatedScenes[i];
          const progressPct = 50 + Math.round((i / updatedScenes.length) * 25);
          await sendEvent(controller, { step: 'audio', message: `Generating narration ${i + 1}/${updatedScenes.length}...`, progress: progressPct });

          if (!scene.narrationText) continue;
          const ttsRes = await fetch(TTS_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
            body: JSON.stringify({ model: 'tts-1', input: scene.narrationText, voice }),
          });

          if (ttsRes.ok) {
            const audioBuffer = await ttsRes.arrayBuffer();
            const base64 = Buffer.from(audioBuffer).toString('base64');
            const audioUrl = `data:audio/mpeg;base64,${base64}`;
            await prisma.scene.update({ where: { id: scene.id }, data: { audioUrl } });
          }
          await new Promise((r) => setTimeout(r, 300));
        }

        await sendEvent(controller, { step: 'audio', message: 'All narration generated', progress: 75 });

        // ========== STEP 4: ASSEMBLE VIDEO ==========
        await sendEvent(controller, { step: 'video', message: 'Assembling final video...', progress: 80 });

        const finalScenes = await prisma.scene.findMany({ where: { projectId: params.id }, orderBy: { orderIndex: 'asc' } });
        const validScenes = finalScenes.filter((s) => s.imageUrl);

        if (validScenes.length === 0) throw new Error('No valid scenes for video');

        // Build FFmpeg command
        const inputs: Record<string, string> = {};
        let filterComplex = '';
        let concatInputs = '';

        for (let i = 0; i < validScenes.length; i++) {
          inputs[`in_img${i}`] = validScenes[i].imageUrl!;
          filterComplex += `[${i}:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p[v${i}];`;
          concatInputs += `[v${i}]`;
        }
        filterComplex += `${concatInputs}concat=n=${validScenes.length}:v=1:a=0[outv]`;

        const inputArgs = Object.keys(inputs).map((k, i) => `-loop 1 -t 5 -i {{${k}}}`).join(' ');
        const ffmpegCommand = `${inputArgs} -filter_complex "${filterComplex}" -map "[outv]" -c:v libx264 -preset fast -crf 23 -pix_fmt yuv420p -t ${validScenes.length * 5} {{out_video}}`;

        const ffmpegRes = await fetch(FFMPEG_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ffmpeg_command: ffmpegCommand, inputs, outputs: { out_video: 'video.mp4' } }),
        });

        if (!ffmpegRes.ok) throw new Error('FFmpeg API error');
        const ffmpegData = await ffmpegRes.json();
        const taskId = ffmpegData?.task_id;

        if (!taskId) throw new Error('No task ID from FFmpeg');

        // Poll for completion
        let videoUrl = '';
        for (let attempt = 0; attempt < 60; attempt++) {
          await new Promise((r) => setTimeout(r, 3000));
          const statusRes = await fetch(`${FFMPEG_API_URL}/status/${taskId}`);
          if (!statusRes.ok) continue;
          const statusData = await statusRes.json();

          if (statusData.status === 'completed') {
            videoUrl = statusData.output_urls?.out_video ?? '';
            break;
          } else if (statusData.status === 'failed') {
            throw new Error('Video assembly failed');
          }

          await sendEvent(controller, { step: 'video', message: `Assembling video... (${Math.min(80 + attempt, 95)}%)`, progress: Math.min(80 + attempt, 95) });
        }

        if (!videoUrl) throw new Error('Video assembly timed out');

        // Update project
        const thumbUrl = validScenes[0]?.imageUrl || '';
        await prisma.project.update({
          where: { id: params.id },
          data: { status: 'completed', videoUrl, thumbnailUrl: thumbUrl },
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

        // Send email notification (non-blocking)
        const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
        if (user?.email && process.env.NOTIF_ID_VIDEO_GENERATION_COMPLETE) {
          const tpl = videoCompleteEmail(project.title, videoUrl);
          sendNotificationEmail({ notificationId: process.env.NOTIF_ID_VIDEO_GENERATION_COMPLETE, recipientEmail: user.email, ...tpl }).catch(() => {});
        }
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'An error occurred';
        await prisma.project.update({ where: { id: params.id }, data: { status: 'failed', errorMessage: errorMsg } });
        await sendEvent(controller, { step: 'error', message: errorMsg, status: 'error' });

        // Send failure notification (non-blocking)
        const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
        if (user?.email && process.env.NOTIF_ID_VIDEO_GENERATION_FAILED) {
          const tpl = videoFailedEmail(project.title, errorMsg);
          sendNotificationEmail({ notificationId: process.env.NOTIF_ID_VIDEO_GENERATION_FAILED, recipientEmail: user.email, ...tpl }).catch(() => {});
        }
      } finally {
        safeClose(controller);
      }
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
  });
}
