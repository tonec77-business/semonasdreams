/**
 * Edge TTS client using edge-tts-universal package.
 * Uses the Communicate class with MUID cookie auth for reliable TTS.
 */
import { Communicate } from 'edge-tts-universal';

// Re-export format constants for backward compatibility
export const EDGE_TTS_OUTPUT_FORMAT = {
  AUDIO_24KHZ_48KBITRATE_MONO_MP3: 'audio-24khz-48kbitrate-mono-mp3',
  AUDIO_24KHZ_96KBITRATE_MONO_MP3: 'audio-24khz-96kbitrate-mono-mp3',
  AUDIO_24KHZ_16BIT_MONO_PCM: 'audio-24khz-16bit-mono-pcm',
} as const;

/**
 * Convert text to speech using Microsoft Edge TTS.
 * Returns a Buffer containing the MP3 audio data.
 */
export async function edgeTtsToBuffer(
  text: string,
  voice: string = 'en-US-GuyNeural',
  _format?: string,
  options?: { rate?: string; pitch?: string; volume?: string }
): Promise<Buffer> {
  const { rate, pitch, volume } = options || {};

  // Sanitize text - remove empty or whitespace-only input
  const cleanText = (text || '').trim();
  if (!cleanText) {
    console.warn('[EdgeTTS] Empty text provided, returning empty buffer');
    return Buffer.alloc(0);
  }

  const maxRetries = 3;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[EdgeTTS] Attempt ${attempt}/${maxRetries} - voice=${voice}, text length=${cleanText.length}`);

      const comm = new Communicate(cleanText, {
        voice,
        rate: rate || '+0%',
        pitch: pitch || '+0Hz',
        volume: volume || '+0%',
        connectionTimeout: 30000,
      });

      const chunks: Buffer[] = [];
      for await (const item of comm.stream()) {
        if (item.type === 'audio' && item.data) {
          chunks.push(Buffer.from(item.data));
        }
      }

      const result = Buffer.concat(chunks);
      if (result.length === 0) {
        throw new Error('No audio data received from Edge TTS');
      }

      console.log(`[EdgeTTS] Success - ${result.length} bytes generated`);
      return result;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.error(`[EdgeTTS] Attempt ${attempt} failed:`, lastError.message);

      if (attempt < maxRetries) {
        // Wait before retry with exponential backoff
        await new Promise(r => setTimeout(r, 1000 * attempt));
      }
    }
  }

  throw lastError || new Error('Edge TTS failed after all retries');
}
