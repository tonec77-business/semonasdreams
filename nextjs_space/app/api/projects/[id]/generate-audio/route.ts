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

    await prisma.project.update({ where: { id: params.id }, data: { status: 'generating_audio' } });

    const scenes = project?.scenes ?? [];
    const voiceStyle = project?.voiceStyle ?? 'dramatic';
    // Map voice style to TTS voice
    const voiceMap: Record<string, string> = {
      dramatic: 'onyx',
      neutral: 'alloy',
      warm: 'nova',
    };
    const voice = voiceMap[voiceStyle] ?? 'onyx';
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for (let i = 0; i < scenes.length; i++) {
            const scene = scenes[i];
            if (!scene) continue;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'processing', current: i + 1, total: scenes.length, message: `Generating narration ${i + 1}/${scenes.length}` })}\n\n`));

            try {
              const ttsRes = await fetch('https://apps.abacus.ai/v1/audio/speech', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
                body: JSON.stringify({
                  model: 'tts-1',
                  input: scene?.narrationText ?? scene?.description ?? 'A scene from the story.',
                  voice,
                }),
              });

              if (ttsRes.ok) {
                // Get audio as base64 data URL
                const audioBuffer = await ttsRes.arrayBuffer();
                const base64 = Buffer.from(audioBuffer).toString('base64');
                const audioUrl = `data:audio/mpeg;base64,${base64}`;
                await prisma.scene.update({ where: { id: scene.id }, data: { audioUrl } });
              }
            } catch (audioErr) {
              console.error(`Audio gen error for scene ${i}:`, audioErr);
            }

            if (i < scenes.length - 1) {
              await new Promise(r => setTimeout(r, 500));
            }
          }

          await prisma.project.update({ where: { id: params.id }, data: { status: 'audio_ready' } });
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'completed', message: 'All narration generated!' })}\n\n`));
        } catch (err) {
          console.error('Audio gen stream error:', err);
          await prisma.project.update({ where: { id: params.id }, data: { status: 'failed', errorMessage: 'Audio generation failed' } });
          try { controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'error', message: 'Audio generation failed' })}\n\n`)); } catch { /* closed */ }
        } finally {
          try { controller.close(); } catch { /* already closed */ }
        }
      },
    });

    return new Response(stream, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
    });
  } catch (err: unknown) {
    console.error('Generate audio error:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
