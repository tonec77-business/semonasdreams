export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';
import { buildXfadeChain, buildCinematicPostFilter } from '@/lib/video-transitions';

function safeSend(controller: ReadableStreamDefaultController, encoder: TextEncoder, data: Record<string, unknown>) {
  try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`)); } catch { /* closed */ }
}
function safeClose(controller: ReadableStreamDefaultController) {
  try { controller.close(); } catch { /* already closed */ }
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    const project = await prisma.project.findFirst({
      where: { id: params?.id, userId },
      include: { scenes: { orderBy: { orderIndex: 'asc' } } },
    });
    if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await prisma.project.update({ where: { id: params.id }, data: { status: 'assembling' } });

    const scenes = project?.scenes ?? [];
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          const validScenes = scenes.filter((s: any) => s?.imageUrl);
          if (validScenes.length === 0) {
            await prisma.project.update({ where: { id: params.id }, data: { status: 'failed', errorMessage: 'No images to assemble' } });
            safeSend(controller, encoder, { status: 'error', message: 'No images available' });
            safeClose(controller);
            return;
          }

          safeSend(controller, encoder, { status: 'processing', message: 'Preparing video assembly...' });

          const imageInputs: Record<string, string> = {};
          for (let i = 0; i < validScenes.length; i++) {
            const scene = validScenes[i];
            if (!scene?.imageUrl) continue;
            if (scene.imageUrl.startsWith('data:')) {
              const base64Data = scene.imageUrl.split(',')[1] ?? '';
              const buffer = Buffer.from(base64Data, 'base64');
              const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(`scene_${i}.png`, 'image/png', true);
              await fetch(uploadUrl, {
                method: 'PUT',
                headers: { 'Content-Type': 'image/png', 'Content-Disposition': 'attachment' },
                body: buffer,
              });
              const publicUrl = await getFileUrl(cloud_storage_path, true);
              imageInputs[`in_${i + 1}`] = publicUrl;
            } else {
              imageInputs[`in_${i + 1}`] = scene.imageUrl;
            }
          }

          safeSend(controller, encoder, { status: 'processing', message: 'Creating slideshow video with audio...' });

          // Collect audio inputs from scenes that have narration
          const audioInputs: Record<string, string> = {};
          const audioSceneMap: number[] = []; // index into validScenes for each audio
          for (let i = 0; i < validScenes.length; i++) {
            const scene = validScenes[i] as any;
            if (scene?.audioUrl) {
              const audioKey = 'in_aud_' + (audioSceneMap.length + 1);
              audioInputs[audioKey] = scene.audioUrl;
              audioSceneMap.push(i);
            }
          }

          const numImages = Object.keys(imageInputs).length;
          const numAudio = Object.keys(audioInputs).length;
          const hasAudio = numAudio > 0;
          const duration = 10; // seconds per image for slideshow
          const fps = 24;
          const transitionDur = 1.0; // smooth 1s transitions
          const inputParts: string[] = [];
          const filterParts: string[] = [];
          const sceneDurations: number[] = [];

          // Ken Burns effects for slideshow — gentle motion instead of static images
          const kenBurnsEffects = [
            (frames: number) => `zoompan=z='min(zoom+0.0006,1.20)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
            (frames: number) => `zoompan=z='if(lte(zoom,1.0),1.20,max(1.001,zoom-0.0006))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
            (frames: number) => `zoompan=z='min(zoom+0.0003,1.10)':x='if(lte(on,1),0,min(x+1.2,iw-iw/zoom))':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
            (frames: number) => `zoompan=z='min(zoom+0.0003,1.10)':x='if(lte(on,1),iw-iw/zoom,max(x-1.2,0))':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
            (frames: number) => `zoompan=z='min(zoom+0.0005,1.18)':x='iw/2-(iw/zoom/2)':y='if(lte(on,1),ih/3,min(y+0.4,ih/2-ih/zoom/2))':d=${frames}:s=1280x720:fps=${fps}`,
            (frames: number) => `zoompan=z='min(zoom+0.0005,1.18)':x='if(lte(on,1),0,min(x+0.8,iw/2-iw/zoom/2))':y='if(lte(on,1),0,min(y+0.5,ih/2-ih/zoom/2))':d=${frames}:s=1280x720:fps=${fps}`,
          ];

          // Image inputs with Ken Burns motion (indices 0 to numImages-1)
          for (let i = 0; i < numImages; i++) {
            const sceneFrames = duration * fps;
            inputParts.push('-i {{in_' + (i + 1) + '}}');
            const kbEffect = kenBurnsEffects[i % kenBurnsEffects.length](sceneFrames);
            filterParts.push('[' + i + ':v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,' + kbEffect + '[v' + i + ']');
            sceneDurations.push(duration);
          }

          // Audio inputs (indices numImages to numImages+numAudio-1)
          for (let j = 0; j < numAudio; j++) {
            inputParts.push('-i {{in_aud_' + (j + 1) + '}}');
          }

          // Build cinematic crossfade transitions between scenes
          const xfadeResult = buildXfadeChain(sceneDurations, transitionDur);

          // Add cinematic color grading post-filter
          const postFilter = numImages > 1 ? buildCinematicPostFilter('[outv]', '[outv_graded]') : '';
          const finalVideoLabel = numImages > 1 ? '[outv_graded]' : '[outv]';

          let mapParts = `-map "${finalVideoLabel}"`;
          let codecParts = '-c:v libx264 -pix_fmt yuv420p -r 24 -preset medium -crf 20';
          let filterComplex = filterParts.join('; ') + '; ' + xfadeResult.filterChain + (postFilter ? '; ' + postFilter : '');

          // If we have audio, use smooth crossfade blending
          if (hasAudio) {
            const fadeInDur = Math.min(0.8, transitionDur);
            const fadeOutDur = Math.min(1.0, transitionDur * 1.2);
            const audioFilters = Array.from({ length: numAudio }, (_, j) => {
              const dur = sceneDurations[audioSceneMap[j]] || duration;
              const fadeOutStart = Math.max(dur - fadeOutDur, 0.5);
              return `[${numImages + j}:a]apad=whole_dur=${dur},atrim=0:${dur},afade=t=in:st=0:d=${fadeInDur.toFixed(2)},afade=t=out:st=${fadeOutStart.toFixed(2)}:d=${fadeOutDur.toFixed(2)}[a${j}]`;
            }).join('; ');

            let audioChain: string;
            if (numAudio === 1) {
              audioChain = audioFilters + '; [a0]anull[outa]';
            } else {
              const safeTd = Math.min(transitionDur, Math.min(...sceneDurations) * 0.4);
              const crossfadeParts: string[] = [];
              let prevLabel = '[a0]';
              for (let k = 0; k < numAudio - 1; k++) {
                const outLabel = k < numAudio - 2 ? `[axf${k}]` : '[outa]';
                crossfadeParts.push(`${prevLabel}[a${k + 1}]acrossfade=d=${safeTd.toFixed(2)}:c1=tri:c2=tri${outLabel}`);
                prevLabel = outLabel;
              }
              audioChain = audioFilters + '; ' + crossfadeParts.join('; ');
            }
            filterComplex += '; ' + audioChain;
            mapParts += ' -map "[outa]"';
            codecParts += ' -c:a aac -b:a 192k -shortest';
          }

          const ffmpegCommand = inputParts.join(' ') + ' -filter_complex "' + filterComplex + '" ' + mapParts + ' ' + codecParts + ' -movflags +faststart {{out_1}}';

          const allInputFiles = { ...imageInputs, ...audioInputs };

          const createResponse = await fetch('https://apps.abacus.ai/api/createRunFfmpegCommandRequest', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              deployment_token: process.env.ABACUSAI_API_KEY,
              input_files: allInputFiles,
              output_files: { out_1: 'video.mp4' },
              ffmpeg_command: ffmpegCommand,
              max_command_run_seconds: 600,
            }),
          });

          if (!createResponse.ok) throw new Error('Failed to create FFmpeg request');
          const { request_id } = await createResponse.json();
          if (!request_id) throw new Error('No request ID');

          let attempts = 0;
          const maxAttempts = 300;
          while (attempts < maxAttempts) {
            await new Promise(r => setTimeout(r, 2000));
            attempts++;

            safeSend(controller, encoder, { status: 'processing', message: `Assembling video... (${Math.min(Math.round((attempts / 60) * 100), 95)}%)` });

            const statusRes = await fetch('https://apps.abacus.ai/api/getRunFfmpegCommandStatus', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ request_id, deployment_token: process.env.ABACUSAI_API_KEY }),
            });
            const statusResult = await statusRes.json();
            const status = statusResult?.status ?? 'FAILED';

            if (status === 'SUCCESS') {
              const videoUrl = statusResult?.result?.result?.out_1;
              if (videoUrl) {
                // Preserve old video URL in history before overwriting
                const oldUrls: string[] = project.previousVideoUrls
                  ? JSON.parse(project.previousVideoUrls)
                  : [];
                if (project.videoUrl) {
                  oldUrls.push(project.videoUrl);
                }
                const updatedProject = await prisma.project.update({
                  where: { id: params.id },
                  data: {
                    status: 'completed',
                    videoUrl,
                    thumbnailUrl: validScenes?.[0]?.imageUrl ?? null,
                    previousVideoUrls: oldUrls.length > 0 ? JSON.stringify(oldUrls) : null,
                  },
                });
                safeSend(controller, encoder, { status: 'completed', videoUrl, message: 'Video ready!' });
                // Send notification (fire and forget)
                import('@/lib/notifications').then(({ notifyUserProjectComplete }) => {
                  notifyUserProjectComplete({ userId: updatedProject.userId, projectTitle: updatedProject.title, videoUrl }).catch(() => {});
                });
              } else {
                throw new Error('No video URL in output');
              }
              safeClose(controller);
              return;
            } else if (status === 'FAILED') {
              throw new Error(statusResult?.result?.error ?? 'FFmpeg processing failed');
            }
          }

          throw new Error('Video assembly timed out');
        } catch (err) {
          console.error('Assembly error:', err);
          const msg = err instanceof Error ? err.message : 'Video assembly failed';
          await prisma.project.update({ where: { id: params.id }, data: { status: 'failed', errorMessage: msg } });
          safeSend(controller, encoder, { status: 'error', message: msg });
          safeClose(controller);
        }
      },
    });

    return new Response(stream, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
    });
  } catch (err: unknown) {
    console.error('Assemble error:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}