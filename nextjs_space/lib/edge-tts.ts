/**
 * Edge TTS client that spawns a child process running a pre-bundled worker.
 * The worker (public/tts-worker.bundle.js) is built with esbuild and includes
 * edge-tts-universal + ws bundled together, avoiding webpack minification issues
 * that break ws's mask function in Next.js standalone builds.
 */
import { execFile } from 'child_process';
import path from 'path';
import fs from 'fs';

export const EDGE_TTS_OUTPUT_FORMAT = {
  AUDIO_24KHZ_48KBITRATE_MONO_MP3: 'audio-24khz-48kbitrate-mono-mp3',
  AUDIO_24KHZ_96KBITRATE_MONO_MP3: 'audio-24khz-96kbitrate-mono-mp3',
  AUDIO_24KHZ_16BIT_MONO_PCM: 'audio-24khz-16bit-mono-pcm',
} as const;

/**
 * Find the bundled TTS worker script.
 * In dev: public/tts-worker.bundle.js
 * In production standalone: .build/standalone/app/public/tts-worker.bundle.js or public/tts-worker.bundle.js
 */
function findWorkerPath(): string {
  const candidates = [
    // Production standalone (the build copies public/ into .build/standalone/app/public/)
    path.join(process.cwd(), 'public', 'tts-worker.bundle.js'),
    // Dev environment
    path.join(process.cwd(), '..', 'public', 'tts-worker.bundle.js'),
    // Fallback: relative to this file
    path.resolve(__dirname, '..', 'public', 'tts-worker.bundle.js'),
    path.resolve(__dirname, '..', '..', 'public', 'tts-worker.bundle.js'),
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    } catch {
      // continue
    }
  }

  // Last resort: just try cwd/public
  return path.join(process.cwd(), 'public', 'tts-worker.bundle.js');
}

// Fallback voices by language prefix — used when the requested voice is broken/deprecated
const FALLBACK_VOICES: Record<string, string> = {
  'en-US': 'en-US-JennyNeural',
  'en-GB': 'en-GB-SoniaNeural',
  'en-AU': 'en-AU-NatashaNeural',
  'es': 'es-ES-ElviraNeural',
  'fr': 'fr-FR-DeniseNeural',
  'de': 'de-DE-KatjaNeural',
  'it': 'it-IT-ElsaNeural',
  'pt': 'pt-BR-FranciscaNeural',
  'ja': 'ja-JP-NanamiNeural',
  'ko': 'ko-KR-SunHiNeural',
  'zh': 'zh-CN-XiaoxiaoNeural',
  'default': 'en-US-JennyNeural',
};

function getFallbackVoice(voice: string): string | null {
  // Try exact locale match first (e.g., en-US), then language prefix (e.g., en)
  const locale = voice.split('-').slice(0, 2).join('-');
  const lang = voice.split('-')[0];
  const fallback = FALLBACK_VOICES[locale] || FALLBACK_VOICES[lang] || FALLBACK_VOICES['default'];
  return fallback !== voice ? fallback : null;
}

/**
 * Convert text to speech using Microsoft Edge TTS.
 * Spawns a child process running the pre-bundled worker script.
 * If the requested voice fails, automatically retries with a fallback voice.
 */
export async function edgeTtsToBuffer(
  text: string,
  voice: string = 'en-US-GuyNeural',
  _format?: string,
  options?: { rate?: string; pitch?: string; volume?: string }
): Promise<Buffer> {
  const { rate = '+0%', pitch = '+0Hz', volume = '+0%' } = options || {};
  const cleanText = (text || '').trim();
  if (!cleanText) {
    console.warn('[EdgeTTS] Empty text, returning empty buffer');
    return Buffer.alloc(0);
  }

  // Try the requested voice first
  const result = await tryVoiceWithRetries(cleanText, voice, rate, pitch, volume);
  if (result) return result;

  // If the requested voice failed, try a fallback voice
  const fallback = getFallbackVoice(voice);
  if (fallback) {
    console.warn(`[EdgeTTS] Voice "${voice}" failed. Trying fallback voice "${fallback}"...`);
    const fallbackResult = await tryVoiceWithRetries(cleanText, fallback, rate, pitch, volume);
    if (fallbackResult) return fallbackResult;
  }

  throw new Error(`Edge TTS failed for voice "${voice}" and fallback "${fallback || 'none'}" after all retries`);
}

async function tryVoiceWithRetries(
  text: string, voice: string, rate: string, pitch: string, volume: string
): Promise<Buffer | null> {
  const maxRetries = 2;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[EdgeTTS] Attempt ${attempt}/${maxRetries} - voice=${voice}, text length=${text.length}`);
      const result = await runTtsWorker(text, voice, rate, pitch, volume);
      if (result.length === 0) throw new Error('No audio data received from Edge TTS');
      console.log(`[EdgeTTS] Success - ${result.length} bytes (voice=${voice})`);
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[EdgeTTS] Attempt ${attempt} failed (voice=${voice}):`, msg);
      if (attempt < maxRetries) {
        await new Promise(r => setTimeout(r, 1000 * attempt));
      }
    }
  }
  return null;
}

function runTtsWorker(
  text: string,
  voice: string,
  rate: string,
  pitch: string,
  volume: string
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const workerPath = findWorkerPath();
    console.log(`[EdgeTTS] Worker path: ${workerPath}`);

    const child = execFile(
      process.execPath, // Use the same Node.js binary
      [workerPath, text, voice, rate, pitch, volume],
      {
        encoding: 'buffer' as unknown as BufferEncoding,
        maxBuffer: 50 * 1024 * 1024, // 50MB max
        timeout: 60000, // 60 second timeout
      },
      (error, stdout, stderr) => {
        if (error) {
          const stderrStr = stderr ? Buffer.from(stderr).toString('utf-8') : '';
          reject(new Error(stderrStr || error.message));
          return;
        }
        resolve(Buffer.from(stdout));
      }
    );
  });
}
