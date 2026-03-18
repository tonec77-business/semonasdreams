/**
 * Edge TTS client that spawns a child process to avoid WebSocket (ws) breakage
 * in Next.js standalone builds where ws's mask function gets minified incorrectly.
 */
import { execFile } from 'child_process';
import path from 'path';

// Force Next.js output file tracing to include these packages in standalone builds
// These are needed at runtime by the child process worker script
// eslint-disable-next-line @typescript-eslint/no-var-requires
try { require.resolve('edge-tts-universal'); require.resolve('ws'); } catch (_) {}

export const EDGE_TTS_OUTPUT_FORMAT = {
  AUDIO_24KHZ_48KBITRATE_MONO_MP3: 'audio-24khz-48kbitrate-mono-mp3',
  AUDIO_24KHZ_96KBITRATE_MONO_MP3: 'audio-24khz-96kbitrate-mono-mp3',
  AUDIO_24KHZ_16BIT_MONO_PCM: 'audio-24khz-16bit-mono-pcm',
} as const;

// The worker script that runs in a child process (outside webpack bundle)
const WORKER_SCRIPT = `
const text = process.argv[1];
const voice = process.argv[2] || 'en-US-GuyNeural';
const rate = process.argv[3] || '+0%';
const pitch = process.argv[4] || '+0Hz';
const volume = process.argv[5] || '+0%';

async function main() {
  // Dynamic require to load from actual node_modules (not webpack bundle)
  const { Communicate } = require('edge-tts-universal');
  const comm = new Communicate(text, {
    voice,
    rate,
    pitch,
    volume,
    connectionTimeout: 30000,
  });
  const chunks = [];
  for await (const item of comm.stream()) {
    if (item.type === 'audio' && item.data) {
      chunks.push(Buffer.from(item.data));
    }
  }
  const result = Buffer.concat(chunks);
  if (result.length === 0) {
    process.stderr.write('No audio data received');
    process.exit(1);
  }
  process.stdout.write(result);
}
main().catch(e => { process.stderr.write(e.message || 'Unknown TTS error'); process.exit(1); });
`;

/**
 * Find the node_modules path that contains edge-tts-universal.
 * In dev it's the standard node_modules, in production standalone
 * it's in the traced output.
 */
function findNodeModulesPath(): string {
  try {
    // Try to resolve edge-tts-universal to find its actual location
    const resolved = require.resolve('edge-tts-universal');
    // Go up to find the node_modules directory
    const nmIdx = resolved.lastIndexOf('node_modules');
    if (nmIdx >= 0) {
      return resolved.substring(0, nmIdx + 'node_modules'.length);
    }
  } catch (_e) {
    // Fallback
  }
  // Default paths to try
  return path.join(process.cwd(), 'node_modules');
}

/**
 * Convert text to speech using Microsoft Edge TTS.
 * Spawns a child process to avoid ws package issues in webpack bundles.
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

  const maxRetries = 3;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[EdgeTTS] Attempt ${attempt}/${maxRetries} - voice=${voice}, text length=${cleanText.length}`);
      const result = await runTtsWorker(cleanText, voice, rate, pitch, volume);
      if (result.length === 0) throw new Error('No audio data received from Edge TTS');
      console.log(`[EdgeTTS] Success - ${result.length} bytes generated`);
      return result;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.error(`[EdgeTTS] Attempt ${attempt} failed:`, lastError.message);
      if (attempt < maxRetries) {
        await new Promise(r => setTimeout(r, 1000 * attempt));
      }
    }
  }

  throw lastError || new Error('Edge TTS failed after all retries');
}

function runTtsWorker(
  text: string,
  voice: string,
  rate: string,
  pitch: string,
  volume: string
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const nmPath = findNodeModulesPath();
    const env = {
      ...process.env,
      NODE_PATH: nmPath,
    };

    const child = execFile(
      process.execPath, // Use the same Node.js binary
      ['-e', WORKER_SCRIPT, '--', text, voice, rate, pitch, volume],
      {
        encoding: 'buffer' as any,
        maxBuffer: 50 * 1024 * 1024, // 50MB max
        timeout: 60000, // 60 second timeout
        env,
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
