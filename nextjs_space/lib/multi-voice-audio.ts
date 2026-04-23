/**
 * Shared multi-voice audio generation helpers.
 * Used by both:
 *   - /api/projects/[id]/generate/route.ts  (full video pipeline)
 *   - /api/projects/[id]/generate-audio/route.ts  (audio-only regeneration)
 *
 * Takes a screenplay-formatted narrationText (with SPEAKER: labels) and produces
 * a single merged MP3 with distinct character voices + emotional performance.
 */
import { edgeTtsToBuffer, EDGE_TTS_OUTPUT_FORMAT } from './edge-tts';
import { parseDialogueScript, getEmotionSettings, type VoiceCast } from './character-voices';

const FFMPEG_CREATE_URL = 'https://apps.abacus.ai/api/v0/createFfmpegApiRequest';
const FFMPEG_STATUS_URL = 'https://apps.abacus.ai/api/v0/describeFfmpegApiRequest';

/**
 * Strip screenplay formatting to plain readable prose.
 * Turns:
 *   NARRATOR: The door creaked open.
 *   MARY (whispering): "I'm sorry."
 * Into:
 *   The door creaked open. I'm sorry.
 *
 * Used when we need a single-voice reading of screenplay-formatted text
 * (fallback when no voice cast exists, or for regenerating audio without characters).
 */
export function screenplayToPlainText(script: string): string {
  const lines = parseDialogueScript(script);
  if (lines.length === 0) return script.trim();
  return lines.map(l => l.text).filter(Boolean).join(' ').replace(/\s{2,}/g, ' ').trim();
}

/**
 * Check if a given text appears to be screenplay-formatted (has SPEAKER: labels).
 */
export function isScreenplayFormat(text: string): boolean {
  if (!text) return false;
  // Has at least two lines that look like SPEAKER: or SPEAKER (emotion): text
  const matches = text.match(/^[A-Z][A-Z\s_]{0,30}?\s*(?:\([^)]*\))?\s*:/gm);
  return (matches?.length ?? 0) >= 2;
}

export interface MultiVoiceResult {
  audioBuffer: Buffer;          // Concatenated MP3 as buffer
  lineBuffers: Buffer[];         // Individual line buffers (for fallback)
  mergedUrl?: string;            // FFmpeg-merged URL when merge succeeds
  durationSec: number;
}

/**
 * Generate per-line TTS buffers for a screenplay.
 * Each line uses its assigned character voice + emotion settings.
 */
export async function generateDialogueLineBuffers(
  scriptText: string,
  cast: VoiceCast
): Promise<Buffer[]> {
  const dialogueLines = parseDialogueScript(scriptText);
  const lineBuffers: Buffer[] = [];

  for (const line of dialogueLines) {
    let voice = cast.narratorVoice;
    if (line.speaker !== 'NARRATOR') {
      const charVoice = cast.characterVoices[line.speaker];
      if (charVoice) {
        voice = charVoice.voiceId;
      } else {
        const upperKeys = Object.keys(cast.characterVoices);
        const match = upperKeys.find(k => k.includes(line.speaker) || line.speaker.includes(k));
        if (match) voice = cast.characterVoices[match].voiceId;
      }
    }
    const emotionSettings = getEmotionSettings(line.emotion);
    try {
      const buf = await edgeTtsToBuffer(
        line.text,
        voice,
        EDGE_TTS_OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,
        { rate: emotionSettings.rate, pitch: emotionSettings.pitch, volume: emotionSettings.volume }
      );
      if (buf.length > 0) lineBuffers.push(buf);
    } catch (err) {
      console.error(`[MultiVoice] TTS failed for "${line.speaker}" (emotion: ${line.emotion || 'none'}): ${err}`);
    }
  }
  return lineBuffers;
}

/**
 * Merge multiple MP3 line buffers into a single MP3 via the FFmpeg API.
 * Returns the merged MP3 URL, or null on failure.
 * The caller must have first uploaded each buffer to get per-line URLs.
 */
export async function mergeLinesViaFfmpeg(
  lineUrls: string[],
  silenceSec: number = 0.15
): Promise<string | null> {
  if (lineUrls.length === 0) return null;
  if (lineUrls.length === 1) return lineUrls[0];

  const inputFiles: Record<string, string> = {};
  const inputParts: string[] = [];
  for (let li = 0; li < lineUrls.length; li++) {
    const key = `in_${li}`;
    inputFiles[key] = lineUrls[li];
    inputParts.push(`-i {{${key}}}`);
  }
  const silenceFilter = `-f lavfi -t ${silenceSec} -i anullsrc=channel_layout=mono:sample_rate=24000`;
  inputParts.push(silenceFilter);
  const silenceIdx = lineUrls.length;

  const concatParts: string[] = [];
  for (let li = 0; li < lineUrls.length; li++) {
    concatParts.push(`[${li}:a]`);
    if (li < lineUrls.length - 1) concatParts.push(`[${silenceIdx}:a]`);
  }
  const totalStreams = lineUrls.length + (lineUrls.length - 1);
  const filterComplex = `${concatParts.join('')}concat=n=${totalStreams}:v=0:a=1[outa]`;
  const ffmpegCommand = `${inputParts.join(' ')} -filter_complex "${filterComplex}" -map "[outa]" -c:a libmp3lame -b:a 48k -ar 24000 -ac 1 {{out_1}}`;

  try {
    const ffmpegRes = await fetch(FFMPEG_CREATE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deployment_token: process.env.ABACUSAI_API_KEY,
        input_files: inputFiles,
        output_files: { out_1: 'merged_audio.mp3' },
        ffmpeg_command: ffmpegCommand,
        max_command_run_seconds: 120,
      }),
    });
    if (!ffmpegRes.ok) {
      console.error(`[MultiVoice] FFmpeg merge failed: ${await ffmpegRes.text().catch(() => 'unknown')}`);
      return null;
    }
    const ffmpegData = await ffmpegRes.json();
    const requestId = ffmpegData?.request_id;
    if (!requestId) return null;

    for (let attempt = 0; attempt < 60; attempt++) {
      await new Promise(r => setTimeout(r, 2000));
      const statusRes = await fetch(FFMPEG_STATUS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestId, deployment_token: process.env.ABACUSAI_API_KEY }),
      });
      const statusData = await statusRes.json();
      const status = statusData?.status ?? 'FAILED';
      if (status === 'SUCCESS') {
        return statusData?.result?.result?.out_1 ?? null;
      } else if (status === 'FAILED') {
        console.error('[MultiVoice] FFmpeg merge execution failed:', statusData?.result?.error);
        return null;
      }
    }
  } catch (err) {
    console.error('[MultiVoice] FFmpeg merge error:', err);
  }
  return null;
}
