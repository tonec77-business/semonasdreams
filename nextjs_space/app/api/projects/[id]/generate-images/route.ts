export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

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

    await prisma.project.update({ where: { id: params.id }, data: { status: 'generating_images' } });

    const scenes = project?.scenes ?? [];
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for (let i = 0; i < scenes.length; i++) {
            const scene = scenes[i];
            if (!scene) continue;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'processing', current: i + 1, total: scenes.length, message: `Generating image ${i + 1}/${scenes.length}: ${scene?.title ?? ''}` })}\n\n`));

            try {
              const imgRes = await fetch('https://apps.abacus.ai/v1/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
                body: JSON.stringify({
                  model: 'gpt-5.1',
                  messages: [{ role: 'user', content: `Create a beautiful, cinematic book illustration in a digital painting style. Scene: ${scene?.description ?? scene?.title ?? 'A dramatic moment'}. Style: Rich colors, dramatic lighting, detailed backgrounds, like a high-quality animated movie frame. No text or words in the image.` }],
                  modalities: ['image'],
                  image_config: { num_images: 1, aspect_ratio: '16:9' },
                }),
              });

              if (imgRes.ok) {
                const imgData = await imgRes.json();
                const images = imgData?.choices?.[0]?.message?.images ?? [];
                const imageUrl = images?.[0]?.image_url?.url ?? images?.[0]?.url ?? null;
                if (imageUrl) {
                  await prisma.scene.update({ where: { id: scene.id }, data: { imageUrl } });
                }
              }
            } catch (imgErr) {
              console.error(`Image gen error for scene ${i}:`, imgErr);
            }

            // Small delay between generations
            if (i < scenes.length - 1) {
              await new Promise(r => setTimeout(r, 1000));
            }
          }

          await prisma.project.update({ where: { id: params.id }, data: { status: 'images_ready' } });
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'completed', message: 'All images generated!' })}\n\n`));
        } catch (err) {
          console.error('Image gen stream error:', err);
          await prisma.project.update({ where: { id: params.id }, data: { status: 'failed', errorMessage: 'Image generation failed' } });
          try { controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'error', message: 'Image generation failed' })}\n\n`)); } catch { /* closed */ }
        } finally {
          try { controller.close(); } catch { /* already closed */ }
        }
      },
    });

    return new Response(stream, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
    });
  } catch (err: unknown) {
    console.error('Generate images error:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
