export const dynamic = 'force-dynamic';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    const userId = (session.user as { id?: string })?.id;
    const project = await prisma.project.findFirst({ where: { id: params?.id, userId } });
    if (!project) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });

    await prisma.project.update({ where: { id: params.id }, data: { status: 'analyzing' } });

    const chapterText = (project.chapterText ?? '').substring(0, 8000);
    const voiceStyle = project.voiceStyle ?? 'dramatic';

    const voicePrompt = voiceStyle === 'dramatic'
      ? 'Write the narration in a dramatic, cinematic storytelling style with vivid descriptions.'
      : voiceStyle === 'warm'
        ? 'Write the narration in a warm, friendly, conversational tone.'
        : 'Write the narration in a clear, neutral narrator style.';

    const response = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}` },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: [{
          role: 'user',
          content: `Analyze this book chapter and identify exactly 10 key visual moments/scenes that would make compelling illustrated frames for an animated video.

For each scene, provide:
1. A short title (5-8 words)
2. A detailed visual description for AI image generation (describe setting, characters, mood, lighting, colors - 2-3 sentences)
3. A narration text paragraph (3-5 sentences) that tells the story of this scene. ${voicePrompt}

Chapter text:
"""${chapterText}"""

Respond with raw JSON only. No code blocks, no markdown.
{
  "scenes": [
    {
      "title": "Scene title here",
      "description": "Detailed visual description for illustration",
      "narrationText": "Narration paragraph for this scene"
    }
  ]
}`,
        }],
        max_tokens: 6000,
        response_format: { type: 'json_object' },
        stream: true,
      }),
    });

    if (!response.ok) {
      await prisma.project.update({ where: { id: params.id }, data: { status: 'failed', errorMessage: 'Scene analysis failed' } });
      return new Response(JSON.stringify({ error: 'Scene analysis failed' }), { status: 500 });
    }

    const reader = response?.body?.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let buffer = '';
    let partialRead = '';

    const stream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader!.read();
            if (done) break;
            partialRead += decoder.decode(value, { stream: true });
            const lines = partialRead.split('\n');
            partialRead = lines.pop() ?? '';
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                if (data === '[DONE]') {
                  // Parse scenes from buffer
                  try {
                    const parsed = JSON.parse(buffer);
                    const scenes = parsed?.scenes ?? [];
                    // Delete old scenes
                    await prisma.scene.deleteMany({ where: { projectId: params.id } });
                    // Create new scenes
                    for (let i = 0; i < scenes.length; i++) {
                      const s = scenes[i];
                      await prisma.scene.create({
                        data: {
                          projectId: params.id,
                          orderIndex: i,
                          title: s?.title ?? `Scene ${i + 1}`,
                          description: s?.description ?? '',
                          narrationText: s?.narrationText ?? '',
                        },
                      });
                    }
                    await prisma.project.update({ where: { id: params.id }, data: { status: 'analyzed' } });
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'completed', sceneCount: scenes.length })}\n\n`));
                  } catch (parseErr) {
                    console.error('Parse error:', parseErr);
                    await prisma.project.update({ where: { id: params.id }, data: { status: 'failed', errorMessage: 'Failed to parse scene data' } });
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'error', message: 'Failed to parse scenes' })}\n\n`));
                  }
                  return;
                }
                try {
                  const parsed = JSON.parse(data);
                  buffer += parsed?.choices?.[0]?.delta?.content ?? '';
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'processing', message: 'Analyzing scenes...' })}\n\n`));
                } catch { /* skip */ }
              }
            }
          }
        } catch (err) {
          console.error('Stream error:', err);
          try { controller.enqueue(encoder.encode(`data: ${JSON.stringify({ status: 'error', message: 'Stream failed' })}\n\n`)); } catch { /* closed */ }
        } finally {
          try { controller.close(); } catch { /* already closed */ }
        }
      },
    });

    return new Response(stream, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
    });
  } catch (err: unknown) {
    console.error('Analyze error:', err);
    return new Response(JSON.stringify({ error: 'Analysis failed' }), { status: 500 });
  }
}
