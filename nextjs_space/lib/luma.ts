/**
 * Luma AI Dream Machine API Client
 * Handles image-to-video generation using Ray Flash 2 model
 */

const LUMA_API_BASE = 'https://api.lumalabs.ai/dream-machine/v1';

function getLumaApiKey(): string {
  const key = process.env.LUMA_API_KEY;
  if (!key) throw new Error('LUMA_API_KEY not configured');
  return key;
}

export interface LumaGenerationResult {
  id: string;
  state: string; // 'queued' | 'dreaming' | 'completed' | 'failed'
  video?: { url: string } | null;
  assets?: { video?: string | null; image?: string | null } | null;
  failure_reason?: string | null;
}

/**
 * Create an image-to-video generation request.
 * Takes a public image URL and a motion prompt, returns the generation ID.
 */
export async function createImageToVideo(opts: {
  imageUrl: string;
  prompt: string;
  aspectRatio?: string;
  model?: string;
}): Promise<{ id: string }> {
  const apiKey = getLumaApiKey();
  const body: Record<string, unknown> = {
    prompt: opts.prompt,
    model: opts.model || 'ray-flash-2',
    keyframes: {
      frame0: {
        type: 'image',
        url: opts.imageUrl,
      },
    },
    aspect_ratio: opts.aspectRatio || '16:9',
    loop: false,
  };

  const res = await fetch(`${LUMA_API_BASE}/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => 'unknown');
    throw new Error(`Luma API creation failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  if (!data?.id) throw new Error('Luma API returned no generation ID');
  return { id: data.id };
}

/**
 * Check the status of a generation.
 */
export async function getGenerationStatus(generationId: string): Promise<LumaGenerationResult> {
  const apiKey = getLumaApiKey();
  const res = await fetch(`${LUMA_API_BASE}/generations/${generationId}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => 'unknown');
    throw new Error(`Luma status check failed (${res.status}): ${errText}`);
  }

  return await res.json();
}

/**
 * Generate a motion video from an image and poll until completion.
 * Returns the video URL or throws on failure/timeout.
 */
export async function generateMotionVideo(opts: {
  imageUrl: string;
  prompt: string;
  aspectRatio?: string;
  model?: string;
  maxWaitMs?: number;
  onProgress?: (state: string, elapsed: number) => void;
}): Promise<string> {
  const maxWait = opts.maxWaitMs || 300000; // 5 min default
  const pollInterval = 3000; // 3 seconds

  // Create generation
  const { id } = await createImageToVideo(opts);
  console.log(`[Luma] Created generation ${id} for prompt: "${opts.prompt.slice(0, 60)}..."`);

  // Poll for completion
  const startTime = Date.now();
  while (Date.now() - startTime < maxWait) {
    await new Promise((r) => setTimeout(r, pollInterval));

    const status = await getGenerationStatus(id);
    const elapsed = Date.now() - startTime;
    opts.onProgress?.(status.state, elapsed);

    if (status.state === 'completed') {
      // Luma API returns video URL in assets.video (string) or video.url (object)
      const videoUrl = status.assets?.video || status.video?.url;
      if (!videoUrl) {
        console.error(`[Luma] Generation ${id} completed but no video URL. Response:`, JSON.stringify(status));
        throw new Error('Luma generation completed but no video URL returned');
      }
      console.log(`[Luma] Generation ${id} completed in ${Math.round(elapsed / 1000)}s - URL: ${videoUrl.substring(0, 80)}...`);
      return videoUrl;
    }

    if (status.state === 'failed') {
      throw new Error(`Luma generation failed: ${status.failure_reason || 'unknown reason'}`);
    }
  }

  throw new Error(`Luma generation ${id} timed out after ${Math.round(maxWait / 1000)}s`);
}
