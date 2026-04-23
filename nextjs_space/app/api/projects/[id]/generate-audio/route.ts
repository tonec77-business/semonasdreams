export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';
import { generatePresignedUploadUrl, getFileUrl } from '@/lib/s3';
import { edgeTtsToBuffer, EDGE_TTS_OUTPUT_FORMAT } from '@/lib/edge-tts';
import { checkPaidAccess } from '@/lib/usage-limits';
import { assignCharacterVoices } from '@/lib/character-voices';
import { generateDialogueLineBuffers, mergeLinesViaFfmpeg, isScreenplayFormat, screenplayToPlainText } from '@/lib/multi-voice-audio';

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

    // Require paid subscription for audio generation
    const accessCheck = await checkPaidAccess(userId);
    if (!accessCheck.allowed) {
      return NextResponse.json({ error: accessCheck.reason, limitReached: true }, { status: 403 });
    }

    const project = await prisma.project.findFirst({
      where: { id: params?.id, userId },
      include: {
        scenes: { orderBy: { orderIndex: 'asc' } },
        book: { include: { characters: true } },
      },
    });
    if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await prisma.project.update({ where: { id: params.id }, data: { status: 'generating_audio' } });

    const scenes = project?.scenes ?? [];
    const voiceStyle = project?.voiceStyle ?? 'dramatic';
    const voiceMap: Record<string, string> = {
      dramatic: 'en-US-GuyNeural',
      neutral: 'en-US-AriaNeural',
      warm: 'en-US-JennyNeural',
      narrator: 'en-US-GuyNeural',
    };
    const edgeVoice = voiceMap[voiceStyle] ?? 'en-US-GuyNeural';
    // Build voice cast for multi-voice screenplay mode
    const useCharacterVoices = project.voiceMode !== 'narration';
    const bookCharacters = project.book?.characters ?? [];
    const voiceCast = useCharacterVoices && bookCharacters.length > 0
      ? assignCharacterVoices(bookCharacters, voiceStyle)
      : null;
    if (voiceCast) {
      console.log(`[GenerateAudio] Multi-voice cast: narrator=${voiceCast.narratorVoice}, characters=${Object.keys(voiceCast.characterVoices).length}`);
    }
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        function safeSend(data: Record<string, unknown>) {
          try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`)); } catch { /* closed */ }
        }
        try {
          let completed = 0;

          // Helper: upload one MP3 buffer to S3 and return its public URL
          const uploadAudioBuffer = async (buf: Buffer, fileName: string): Promise<string> => {
            const { uploadUrl, cloud_storage_path } = await generatePresignedUploadUrl(
              fileName, 'audio/mpeg', true
            );
            const uploadHeaders: Record<string, string> = { 'Content-Type': 'audio/mpeg' };
            const presignedUrl = new URL(uploadUrl);
            const signedHeaders = presignedUrl.searchParams.get('X-Amz-SignedHeaders') || '';
            if (signedHeaders.includes('content-disposition')) {
              uploadHeaders['Content-Disposition'] = 'attachment';
            }
            await fetch(uploadUrl, { method: 'PUT', headers: uploadHeaders, body: buf });
            return await getFileUrl(cloud_storage_path, true);
          };

          const tasks = scenes.filter(s => !!s).map((scene, i) => async () => {
            try {
              const rawText = scene?.narrationText ?? scene?.description ?? 'A scene from the story.';
              const isScreenplay = isScreenplayFormat(rawText);
              let audioUrl: string | null = null;

              // Multi-voice path: screenplay text + character voice cast
              if (isScreenplay && voiceCast) {
                const lineBuffers = await generateDialogueLineBuffers(rawText, voiceCast);
                if (lineBuffers.length > 0) {
                  // Upload each line buffer, then merge via FFmpeg
                  const lineUrls: string[] = [];
                  for (let li = 0; li < lineBuffers.length; li++) {
                    const url = await uploadAudioBuffer(lineBuffers[li], `audio_${params.id}_${i}_line${li}.mp3`);
                    lineUrls.push(url);
                  }
                  const merged = await mergeLinesViaFfmpeg(lineUrls);
                  audioUrl = merged || lineUrls[0];
                }
              }

              // Fallback: single-voice narration (strip screenplay formatting so SPEAKER labels aren't spoken)
              if (!audioUrl) {
                const spokenText = isScreenplay ? screenplayToPlainText(rawText) : rawText;
                const buffer = await edgeTtsToBuffer(
                  spokenText,
                  edgeVoice,
                  EDGE_TTS_OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
                );
                if (buffer.length > 0) {
                  audioUrl = await uploadAudioBuffer(buffer, `audio_${params.id}_${i}.mp3`);
                }
              }

              if (audioUrl) {
                await prisma.scene.update({ where: { id: scene.id }, data: { audioUrl } });
              }
            } catch (audioErr) {
              console.error(`Audio gen error for scene ${i}:`, audioErr);
            }
            completed++;
            safeSend({ status: 'processing', current: completed, total: scenes.length, message: `Generated audio ${completed}/${scenes.length}` });
          });

          await parallelLimit(tasks, 3);

          await prisma.project.update({ where: { id: params.id }, data: { status: 'audio_ready' } });
          safeSend({ status: 'completed', message: 'All narration generated!' });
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
