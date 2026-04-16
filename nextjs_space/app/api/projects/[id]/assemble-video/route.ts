export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';
import {
  buildXfadeChain,
  buildCinematicPostFilter,
  runFfmpegRequest,
  FFMPEG_BATCH_SIZE,
  CINEMATIC_TRANSITIONS,
} from '@/lib/video-transitions';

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

          // ── Prepare image URLs (upload base64 images to S3 if needed) ──
          const imageUrls: string[] = [];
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
              imageUrls.push(await getFileUrl(cloud_storage_path, true));
            } else {
              imageUrls.push(scene.imageUrl);
            }
          }

          // ── Collect audio URLs ──
          const audioUrls: string[] = [];
          for (let i = 0; i < validScenes.length; i++) {
            const scene = validScenes[i] as any;
            audioUrls.push(scene?.audioUrl || '');
          }

          const numScenes = imageUrls.length;
          const hasAudio = audioUrls.some(u => !!u);
          const fps = 24;
          const sceneDuration = 10; // seconds per scene
          const transitionDur = 1.0;

          // Ken Burns effects — gentle motion on each scene
          const kenBurnsEffects = [
            (frames: number) => `zoompan=z='min(zoom+0.0006,1.20)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
            (frames: number) => `zoompan=z='if(lte(zoom,1.0),1.20,max(1.001,zoom-0.0006))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
            (frames: number) => `zoompan=z='min(zoom+0.0003,1.10)':x='if(lte(on,1),0,min(x+1.2,iw-iw/zoom))':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
            (frames: number) => `zoompan=z='min(zoom+0.0003,1.10)':x='if(lte(on,1),iw-iw/zoom,max(x-1.2,0))':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`,
            (frames: number) => `zoompan=z='min(zoom+0.0005,1.18)':x='iw/2-(iw/zoom/2)':y='if(lte(on,1),ih/3,min(y+0.4,ih/2-ih/zoom/2))':d=${frames}:s=1280x720:fps=${fps}`,
            (frames: number) => `zoompan=z='min(zoom+0.0005,1.18)':x='if(lte(on,1),0,min(x+0.8,iw/2-iw/zoom/2))':y='if(lte(on,1),0,min(y+0.5,ih/2-ih/zoom/2))':d=${frames}:s=1280x720:fps=${fps}`,
          ];

          const sceneDurations = Array(numScenes).fill(sceneDuration);
          const sceneFrames = sceneDuration * fps;

          const sendProgress = (msg: string) => {
            safeSend(controller, encoder, { status: 'processing', message: msg });
          };

          let videoUrl: string;

          // ════════════════════════════════════════════════════════════
          // For ≤5 scenes: single-pass (original approach, fits in one command)
          // For >5 scenes: multi-pass batched approach
          // ════════════════════════════════════════════════════════════

          if (numScenes <= FFMPEG_BATCH_SIZE) {
            // ── SINGLE-PASS: all scenes + audio in one FFmpeg call ──
            sendProgress('Creating cinematic video...');

            const inputFiles: Record<string, string> = {};
            const inputParts: string[] = [];
            const filterParts: string[] = [];

            // Image inputs with Ken Burns
            for (let i = 0; i < numScenes; i++) {
              const key = `in_${i + 1}`;
              inputFiles[key] = imageUrls[i];
              inputParts.push(`-i {{${key}}}`);
              const kbEffect = kenBurnsEffects[i % kenBurnsEffects.length](sceneFrames);
              filterParts.push(`[${i}:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,${kbEffect}[v${i}]`);
            }

            // Audio inputs
            const audioKeys: string[] = [];
            for (let i = 0; i < numScenes; i++) {
              if (audioUrls[i]) {
                const key = `in_aud_${audioKeys.length + 1}`;
                inputFiles[key] = audioUrls[i];
                inputParts.push(`-i {{${key}}}`);
                audioKeys.push(key);
              }
            }

            // Video xfade chain
            const xfadeResult = buildXfadeChain(sceneDurations, transitionDur);
            const postFilter = numScenes > 1 ? buildCinematicPostFilter('[outv]', '[outv_graded]') : '';
            const finalVideoLabel = numScenes > 1 ? '[outv_graded]' : '[v0]';

            let filterComplex = filterParts.join('; ');
            if (xfadeResult.filterChain) filterComplex += '; ' + xfadeResult.filterChain;
            if (postFilter) filterComplex += '; ' + postFilter;

            let mapParts = `-map "${finalVideoLabel}"`;
            let codecParts = '-c:v libx264 -pix_fmt yuv420p -r 24 -preset medium -crf 20';

            // Audio chain
            if (audioKeys.length > 0) {
              const numAudio = audioKeys.length;
              const audioOffset = numScenes;
              const fadeInDur = Math.min(0.8, transitionDur);
              const fadeOutDur = Math.min(1.0, transitionDur * 1.2);
              const audioFilters = Array.from({ length: numAudio }, (_, j) => {
                const dur = sceneDuration;
                const fadeOutStart = Math.max(dur - fadeOutDur, 0.5);
                return `[${audioOffset + j}:a]apad=whole_dur=${dur},atrim=0:${dur},afade=t=in:st=0:d=${fadeInDur.toFixed(2)},afade=t=out:st=${fadeOutStart.toFixed(2)}:d=${fadeOutDur.toFixed(2)}[a${j}]`;
              }).join('; ');

              let audioChain: string;
              if (numAudio === 1) {
                audioChain = audioFilters + '; [a0]anull[outa]';
              } else {
                const safeTd = Math.min(transitionDur, sceneDuration * 0.4);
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
            const result = await runFfmpegRequest(inputFiles, { out_1: 'video.mp4' }, ffmpegCommand, 600, sendProgress);
            videoUrl = result.out_1;
          } else {
            // ── MULTI-PASS BATCHED ASSEMBLY (>5 scenes) ──
            // Pass 1: Ken Burns + xfade in batches of FFMPEG_BATCH_SIZE
            // Pass 2: Concatenate batches with crossfade + color grading
            // Pass 3: Merge all audio clips sequentially
            // Pass 4: Mux video + audio → final MP4

            // ── PASS 1: Video batches ──
            sendProgress(`Building cinematic video in ${Math.ceil(numScenes / FFMPEG_BATCH_SIZE)} batches...`);
            const batchVideoUrls: string[] = [];
            const batchDurations: number[] = [];

            for (let bStart = 0; bStart < numScenes; bStart += FFMPEG_BATCH_SIZE) {
              const bEnd = Math.min(bStart + FFMPEG_BATCH_SIZE, numScenes);
              const bN = bEnd - bStart;
              const batchIdx = Math.floor(bStart / FFMPEG_BATCH_SIZE) + 1;

              sendProgress(`Rendering batch ${batchIdx}/${Math.ceil(numScenes / FFMPEG_BATCH_SIZE)}...`);

              const bInputFiles: Record<string, string> = {};
              const bInputParts: string[] = [];
              const bFilterParts: string[] = [];

              for (let i = 0; i < bN; i++) {
                const globalIdx = bStart + i;
                const key = `in_${i}`;
                bInputFiles[key] = imageUrls[globalIdx];
                bInputParts.push(`-i {{${key}}}`);
                const kbEffect = kenBurnsEffects[globalIdx % kenBurnsEffects.length](sceneFrames);
                bFilterParts.push(
                  `[${i}:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,${kbEffect},settb=1/${fps}[v${i}]`
                );
              }

              let bVideoFilter: string;
              let bFinalLabel: string;
              if (bN > 1) {
                const bDurs = sceneDurations.slice(bStart, bEnd);
                const safeTd = Math.min(transitionDur, Math.min(...bDurs) * 0.4);
                const xParts: string[] = [];
                let prev = '[v0]';
                for (let k = 0; k < bN - 1; k++) {
                  let offset = 0;
                  for (let j = 0; j <= k; j++) offset += bDurs[j];
                  offset -= (k + 1) * safeTd;
                  offset = Math.max(0.5, offset);
                  const tr = CINEMATIC_TRANSITIONS[(bStart + k) % CINEMATIC_TRANSITIONS.length];
                  const next = k < bN - 2 ? `[xf${k}]` : '[outv]';
                  xParts.push(`${prev}[v${k + 1}]xfade=transition=${tr.ffmpegName}:duration=${safeTd.toFixed(2)}:offset=${offset.toFixed(2)}${next}`);
                  prev = next;
                }
                bVideoFilter = bFilterParts.join('; ') + '; ' + xParts.join('; ');
                bFinalLabel = '[outv]';
              } else {
                bVideoFilter = bFilterParts[0];
                bFinalLabel = '[v0]';
              }

              const bCmd = `${bInputParts.join(' ')} -filter_complex "${bVideoFilter}" -map "${bFinalLabel}" -c:v libx264 -pix_fmt yuv420p -r ${fps} -preset medium -crf 20 -movflags +faststart {{out_1}}`;
              const bResult = await runFfmpegRequest(bInputFiles, { out_1: `batch_${batchIdx}.mp4` }, bCmd, 600);
              const bUrl = bResult.out_1;
              if (!bUrl) throw new Error(`Batch ${batchIdx} failed - no output URL`);

              batchVideoUrls.push(bUrl);
              const bDurs = sceneDurations.slice(bStart, bEnd);
              const safeTd2 = bN > 1 ? Math.min(transitionDur, Math.min(...bDurs) * 0.4) : 0;
              batchDurations.push(bDurs.reduce((a: number, b: number) => a + b, 0) - (bN - 1) * safeTd2);
            }

            // ── PASS 2: Concatenate batches ──
            let videoOnlyUrl: string;
            if (batchVideoUrls.length === 1) {
              videoOnlyUrl = batchVideoUrls[0];
            } else {
              sendProgress('Joining video segments with transitions...');
              const cInputFiles: Record<string, string> = {};
              const cInputParts: string[] = [];
              for (let i = 0; i < batchVideoUrls.length; i++) {
                cInputFiles[`in_${i}`] = batchVideoUrls[i];
                cInputParts.push(`-i {{in_${i}}}`);
              }

              const bN = batchVideoUrls.length;
              const cFilterArr: string[] = [];
              for (let i = 0; i < bN; i++) {
                cFilterArr.push(`[${i}:v]settb=1/${fps}[v${i}]`);
              }
              let prev = '[v0]';
              for (let k = 0; k < bN - 1; k++) {
                let offset = 0;
                for (let j = 0; j <= k; j++) offset += batchDurations[j];
                offset -= (k + 1) * 1.0;
                offset = Math.max(0.5, offset);
                const next = k < bN - 2 ? `[xf${k}]` : '[outv]';
                cFilterArr.push(`${prev}[v${k + 1}]xfade=transition=fadeblack:duration=1.00:offset=${offset.toFixed(2)}${next}`);
                prev = next;
              }

              // Cinematic post-processing
              const postParts = buildCinematicPostFilter('[outv]', '[final]');
              const cFilter = cFilterArr.join('; ') + '; ' + postParts;

              const cCmd = `${cInputParts.join(' ')} -filter_complex "${cFilter}" -map "[final]" -c:v libx264 -pix_fmt yuv420p -r ${fps} -preset medium -crf 20 -movflags +faststart {{out_1}}`;
              const cResult = await runFfmpegRequest(cInputFiles, { out_1: 'video_only.mp4' }, cCmd, 300, sendProgress);
              videoOnlyUrl = cResult.out_1;
              if (!videoOnlyUrl) throw new Error('Video concatenation failed');
            }

            // ── PASS 3: Merge all audio clips ──
            const validAudioUrls = audioUrls.filter(u => !!u);
            let narrationUrl: string | null = null;
            if (validAudioUrls.length > 0) {
              sendProgress('Merging narration audio...');
              const aInputFiles: Record<string, string> = {};
              const aInputParts: string[] = [];
              for (let i = 0; i < validAudioUrls.length; i++) {
                const key = `in_${i}`;
                aInputFiles[key] = validAudioUrls[i];
                aInputParts.push(`-i {{${key}}}`);
              }
              const aN = validAudioUrls.length;
              const concatLabels = aInputParts.map((_, i) => `[${i}:a]`).join('');
              const aCmd = `${aInputParts.join(' ')} -filter_complex "${concatLabels}concat=n=${aN}:v=0:a=1[outa]" -map "[outa]" -c:a aac -b:a 192k -ar 24000 {{out_1}}`;
              const aResult = await runFfmpegRequest(aInputFiles, { out_1: 'narration.m4a' }, aCmd, 120);
              narrationUrl = aResult.out_1 || null;
            }

            // ── PASS 4: Mux video + audio ──
            if (narrationUrl) {
              sendProgress('Combining video and audio...');
              const fInputFiles = { in_video: videoOnlyUrl, in_audio: narrationUrl };
              const fCmd = `-i {{in_video}} -i {{in_audio}} -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart {{out_1}}`;
              const fResult = await runFfmpegRequest(fInputFiles, { out_1: 'final.mp4' }, fCmd, 120);
              videoUrl = fResult.out_1;
            } else {
              videoUrl = videoOnlyUrl;
            }
          }

          if (!videoUrl) throw new Error('No video URL in output');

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
          safeClose(controller);
          return;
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