export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';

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
          // Collect image URLs that are publicly accessible for FFmpeg
          const validScenes = scenes.filter((s: any) => s?.imageUrl);
          if (validScenes.length === 0) {
            await prisma.project.update({ where: { id: params.id }, data: { status: 'failed', errorMessage: 'No images to assemble' } });
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'error', message: 'No images available' })}\n\n`));
            controller.close();
            return;
          }

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'processing', message: 'Preparing video assembly...' })}\n\n`));

          // Upload images to S3 as public files for FFmpeg to access
          const imageInputs: Record<string, string> = {};
          for (let i = 0; i < validScenes.length; i++) {
            const scene = validScenes[i];
            if (!scene?.imageUrl) continue;
            
            // If the imageUrl is a data URL (base64), upload to S3 first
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

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'processing', message: 'Creating slideshow video...' })}\n\n`));

          // Build FFmpeg command for slideshow
          // Each image shows for 10 seconds with fade transitions
          const numImages = Object.keys(imageInputs).length;
          const duration = 10; // seconds per image
          
          // Create concat filter with crossfade
          let filterParts: string[] = [];
          let inputParts: string[] = [];
          
          for (let i = 0; i < numImages; i++) {
            inputParts.push(`-loop 1 -t ${duration} -i {{in_${i + 1}}}`);
            filterParts.push(`[${i}:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fade=t=in:st=0:d=1,fade=t=out:st=${duration - 1}:d=1[v${i}]`);
          }
          
          const concatInputs = Array.from({ length: numImages }, (_, i) => `[v${i}]`).join('');
          const filterComplex = filterParts.join('; ') + `; ${concatInputs}concat=n=${numImages}:v=1:a=0[outv]`;

          const ffmpegCommand = `${inputParts.join(' ')} -filter_complex "${filterComplex}" -map "[outv]" -c:v libx264 -pix_fmt yuv420p -r 24 -preset fast -crf 23 -movflags +faststart {{out_1}}`;

          // Call FFmpeg API
          const createResponse = await fetch('https://apps.abacus.ai/api/createRunFfmpegCommandRequest', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              deployment_token: process.env.ABACUSAI_API_KEY,
              input_files: imageInputs,
              output_files: { out_1: 'video.mp4' },
              ffmpeg_command: ffmpegCommand,
              max_command_run_seconds: 600,
            }),
          });

          if (!createResponse.ok) {
            throw new Error('Failed to create FFmpeg request');
          }

          const { request_id } = await createResponse.json();
          if (!request_id) throw new Error('No request ID');

          // Poll for completion
          let attempts = 0;
          const maxAttempts = 300;
          while (attempts < maxAttempts) {
            await new Promise(r => setTimeout(r, 2000));
            attempts++;

            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'processing', message: `Assembling video... (${Math.min(Math.round((attempts / 60) * 100), 95)}%)` })}\n\n`));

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
                await prisma.project.update({
                  where: { id: params.id },
                  data: { status: 'completed', videoUrl, thumbnailUrl: validScenes?.[0]?.imageUrl ?? null },
                });
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'completed', videoUrl, message: 'Video ready!' })}\n\n`));
              } else {
                throw new Error('No video URL in output');
              }
              controller.close();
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
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'error', message: msg })}\n\n`));
          controller.close();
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
