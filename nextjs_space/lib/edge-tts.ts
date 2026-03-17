/**
 * Pure-JavaScript Edge TTS client using Node 22 native WebSocket.
 * Eliminates the dependency on msedge-tts and the ws npm package.
 */

const TRUSTED_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const WSS_URL = `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TRUSTED_TOKEN}`;

// Output format strings matching Edge TTS protocol
export const EDGE_TTS_OUTPUT_FORMAT = {
  AUDIO_24KHZ_48KBITRATE_MONO_MP3: 'audio-24khz-48kbitrate-mono-mp3',
  AUDIO_24KHZ_96KBITRATE_MONO_MP3: 'audio-24khz-96kbitrate-mono-mp3',
  AUDIO_24KHZ_16BIT_MONO_PCM: 'audio-24khz-16bit-mono-pcm',
} as const;

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function generateConnectionId(): string {
  return generateUUID().replace(/-/g, '');
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSSML(voice: string, text: string, rate = '+0%', pitch = '+0Hz', volume = '+0%'): string {
  return `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>` +
    `<voice name='${voice}'>` +
    `<prosody pitch='${pitch}' rate='${rate}' volume='${volume}'>` +
    escapeXml(text) +
    `</prosody></voice></speak>`;
}

function buildConfigMessage(format: string): string {
  return `Content-Type:application/json; charset=utf-8\r\n` +
    `Path:speech.config\r\n\r\n` +
    JSON.stringify({
      context: {
        synthesis: {
          audio: {
            metadataOptions: { sentenceBoundaryEnabled: 'false', wordBoundaryEnabled: 'false' },
            outputFormat: format,
          },
        },
      },
    });
}

function buildSSMLMessage(requestId: string, ssml: string): string {
  return `X-RequestId:${requestId}\r\n` +
    `Content-Type:application/ssml+xml\r\n` +
    `Path:ssml\r\n\r\n` + ssml;
}

const AUDIO_HEADER_SEPARATOR = 'Path:audio\r\n';

/**
 * Convert text to speech using Microsoft Edge TTS via native WebSocket.
 * Returns a Buffer containing the MP3 audio data.
 */
export async function edgeTtsToBuffer(
  text: string,
  voice: string = 'en-US-GuyNeural',
  format: string = EDGE_TTS_OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,
  options?: { rate?: string; pitch?: string; volume?: string }
): Promise<Buffer> {
  const { rate = '+0%', pitch = '+0Hz', volume = '+0%' } = options || {};

  return new Promise((resolve, reject) => {
    const connectionId = generateConnectionId();
    const requestId = generateUUID().replace(/-/g, '');
    const wsUrl = `${WSS_URL}&ConnectionId=${connectionId}`;
    const audioChunks: Buffer[] = [];
    let resolved = false;
    
    // Timeout after 60 seconds
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        try { ws.close(); } catch { /* ignore */ }
        reject(new Error('Edge TTS timed out after 60s'));
      }
    }, 60000);

    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      // Send config
      ws.send(buildConfigMessage(format));
      // Send SSML
      const ssml = buildSSML(voice, text, rate, pitch, volume);
      ws.send(buildSSMLMessage(requestId, ssml));
    };

    ws.onmessage = (event: MessageEvent) => {
      try {
        const data = event.data;
        if (typeof data === 'string') {
          // Text message — check for turn.end
          if (data.includes('Path:turn.end')) {
            clearTimeout(timeout);
            resolved = true;
            ws.close();
            resolve(Buffer.concat(audioChunks));
          }
        } else if (data instanceof ArrayBuffer) {
          // Binary audio data
          const buf = Buffer.from(data);
          // Find the header separator in binary
          const headerStr = buf.toString('utf-8', 0, Math.min(buf.length, 400));
          const sepIdx = headerStr.indexOf(AUDIO_HEADER_SEPARATOR);
          if (sepIdx >= 0) {
            const audioStart = sepIdx + AUDIO_HEADER_SEPARATOR.length;
            if (audioStart < buf.length) {
              audioChunks.push(buf.subarray(audioStart));
            }
          }
        } else if (data instanceof Blob) {
          // Handle Blob (some WebSocket implementations return Blob)
          data.arrayBuffer().then((ab: ArrayBuffer) => {
            const buf = Buffer.from(ab);
            const headerStr = buf.toString('utf-8', 0, Math.min(buf.length, 400));
            const sepIdx = headerStr.indexOf(AUDIO_HEADER_SEPARATOR);
            if (sepIdx >= 0) {
              const audioStart = sepIdx + AUDIO_HEADER_SEPARATOR.length;
              if (audioStart < buf.length) {
                audioChunks.push(buf.subarray(audioStart));
              }
            }
          }).catch(() => { /* ignore blob read error */ });
        }
      } catch (msgErr) {
        console.error('[EdgeTTS] message processing error:', msgErr);
      }
    };

    ws.onerror = (err: Event) => {
      clearTimeout(timeout);
      if (!resolved) {
        resolved = true;
        reject(new Error(`Edge TTS WebSocket error: ${(err as ErrorEvent)?.message || 'unknown'}`));
      }
    };

    ws.onclose = () => {
      clearTimeout(timeout);
      if (!resolved) {
        resolved = true;
        // If we have audio data, resolve with it; otherwise reject
        if (audioChunks.length > 0) {
          resolve(Buffer.concat(audioChunks));
        } else {
          reject(new Error('Edge TTS connection closed without audio data'));
        }
      }
    };
  });
}
