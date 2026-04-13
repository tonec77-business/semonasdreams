export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { checkPaidAccess } from '@/lib/usage-limits';
import { getAestheticEngine } from '@/lib/aesthetic-engines';

async function parallelLimit<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let idx = 0;
  async function worker() {
    while (idx < tasks.length) {
      const i = idx++;
      results[i] = await tasks[i]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, () => worker()));
  return results;
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Require paid subscription for image generation
    const accessCheck = await checkPaidAccess(userId);
    if (!accessCheck.allowed) {
      return NextResponse.json({ error: accessCheck.reason, limitReached: true }, { status: 403 });
    }

    const project = await prisma.project.findFirst({
      where: { id: params?.id, userId },
      include: { scenes: { orderBy: { orderIndex: 'asc' } }, book: { select: { aestheticEngine: true } } },
    });
    if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await prisma.project.update({ where: { id: params.id }, data: { status: 'generating_images' } });

    // Resolve aesthetic engine for style-consistent image generation
    const engineId = project.aestheticEngine || project.book?.aestheticEngine;
    const engine = engineId ? getAestheticEngine(engineId) : null;
    const stylePrompt = engine?.stylePrompt || '';
    const negativePrompt = engine?.negativePrompt || '';

    const scenes = project?.scenes ?? [];
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        function safeSend(data: Record<string, unknown>) {
          try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`)); } catch { /* closed */ }
        }
        try {
          let completed = 0;

          const tasks = scenes.filter(s => !!s).map((scene, i) => async () => {
            try {
              // Build style-aware image prompt
              let imageContent = `Cinematic, high-quality illustration: ${scene?.description ?? scene?.title ?? 'A dramatic moment'}.`;
              if (stylePrompt) {
                imageContent += ` VISUAL STYLE: ${stylePrompt}.`;
                if (negativePrompt) imageContent += ` AVOID: ${negativePrompt}.`;
              } else {
                imageContent += ` Style: Rich colors, dramatic lighting, detailed backgrounds, like a high-quality animated movie frame.`;
              }
              imageContent += ` No text or words in the image.`;

              const imgRes = await fetch('https://apps.abacus.ai/v1/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
                body: JSON.stringify({
                  model: 'gpt-5.1',
                  messages: [{ role: 'user', content: imageContent }],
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
            completed++;
            safeSend({ status: 'processing', current: completed, total: scenes.length, message: `Generated image ${completed}/${scenes.length}: ${scene?.title ?? ''}` });
          });

          await parallelLimit(tasks, 3);

          await prisma.project.update({ where: { id: params.id }, data: { status: 'images_ready' } });
          safeSend({ status: 'completed', message: 'All images generated!' });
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
