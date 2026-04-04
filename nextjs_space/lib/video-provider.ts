/**
 * Multi-Provider Video Generation System
 * Supports Luma AI, Kling AI, with automatic fallback chain.
 * Paid users NEVER get downgraded to slideshow — they get cinematic Ken Burns at minimum.
 */

import jwt from 'jsonwebtoken';

// ─── Common Interface ───────────────────────────────────────────────

export interface VideoGenerationOptions {
  imageUrl: string;
  prompt: string;
  aspectRatio?: string;
  maxWaitMs?: number;
  onProgress?: (provider: string, state: string, elapsed: number) => void;
}

export interface VideoProvider {
  name: string;
  isAvailable(): boolean;
  generateVideo(opts: VideoGenerationOptions): Promise<string>; // returns video URL
}

// ─── Luma AI Provider ───────────────────────────────────────────────

const LUMA_API_BASE = 'https://api.lumalabs.ai/dream-machine/v1';

const lumaProvider: VideoProvider = {
  name: 'Luma',
  isAvailable() {
    return !!process.env.LUMA_API_KEY;
  },
  async generateVideo(opts) {
    const apiKey = process.env.LUMA_API_KEY!;
    const maxWait = opts.maxWaitMs || 240000;
    const pollInterval = 3000;

    // Create generation
    const createRes = await fetch(`${LUMA_API_BASE}/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        prompt: opts.prompt,
        model: 'ray-flash-2',
        keyframes: { frame0: { type: 'image', url: opts.imageUrl } },
        aspect_ratio: opts.aspectRatio || '16:9',
        loop: false,
      }),
    });

    if (!createRes.ok) {
      const errText = await createRes.text().catch(() => 'unknown');
      throw new Error(`Luma creation failed (${createRes.status}): ${errText}`);
    }

    const createData = await createRes.json();
    const genId = createData?.id;
    if (!genId) throw new Error('Luma returned no generation ID');
    console.log(`[Luma] Created generation ${genId}`);

    // Poll for completion
    const startTime = Date.now();
    while (Date.now() - startTime < maxWait) {
      await new Promise((r) => setTimeout(r, pollInterval));
      const statusRes = await fetch(`${LUMA_API_BASE}/generations/${genId}`, {
        headers: { Accept: 'application/json', Authorization: `Bearer ${apiKey}` },
      });
      if (!statusRes.ok) throw new Error(`Luma status check failed (${statusRes.status})`);
      const status = await statusRes.json();
      const elapsed = Date.now() - startTime;
      opts.onProgress?.('Luma', status.state, elapsed);

      if (status.state === 'completed') {
        const videoUrl = status.assets?.video || status.video?.url;
        if (!videoUrl) throw new Error('Luma completed but no video URL');
        console.log(`[Luma] Done in ${Math.round(elapsed / 1000)}s`);
        return videoUrl;
      }
      if (status.state === 'failed') {
        throw new Error(`Luma failed: ${status.failure_reason || 'unknown'}`);
      }
    }
    throw new Error(`Luma timed out after ${Math.round(maxWait / 1000)}s`);
  },
};

// ─── Higgsfield AI Provider (via Segmind) ───────────────────────────

const SEGMIND_API_BASE = 'https://api.segmind.com/v1';

const higgsFieldProvider: VideoProvider = {
  name: 'Higgsfield',
  isAvailable() {
    return !!process.env.SEGMIND_API_KEY;
  },
  async generateVideo(opts) {
    const apiKey = process.env.SEGMIND_API_KEY!;
    const maxWait = opts.maxWaitMs || 300000; // 5 min — Higgsfield takes ~150s
    const pollInterval = 5000;

    // Submit image-to-video generation
    const createRes = await fetch(`${SEGMIND_API_BASE}/higgsfield-image2video`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        model: 'dop-preview',
        prompt: opts.prompt,
        image_urls: [opts.imageUrl],
        motion_strength: 0.8,
        enhance_prompt: true,
        check_nsfw: false,
        seed: Math.floor(Math.random() * 2147483647),
      }),
    });

    if (!createRes.ok) {
      const errText = await createRes.text().catch(() => 'unknown');
      throw new Error(`Higgsfield creation failed (${createRes.status}): ${errText}`);
    }

    const createData = await createRes.json();

    // Segmind may return a direct video URL or an async poll URL
    if (createData?.output || createData?.video_url) {
      const directUrl = createData.output || createData.video_url;
      console.log(`[Higgsfield] Got direct result`);
      return directUrl;
    }

    const pollUrl = createData?.poll_url || createData?.status_url;
    const requestId = createData?.request_id || createData?.id;
    if (!pollUrl && !requestId) {
      console.error('[Higgsfield] Unexpected response:', JSON.stringify(createData).slice(0, 500));
      throw new Error('Higgsfield returned no poll URL or request ID');
    }
    console.log(`[Higgsfield] Async request ${requestId || 'unknown'}, polling...`);

    // Poll for completion
    const statusEndpoint = pollUrl || `${SEGMIND_API_BASE}/request/${requestId}`;
    const startTime = Date.now();
    while (Date.now() - startTime < maxWait) {
      await new Promise((r) => setTimeout(r, pollInterval));
      const statusRes = await fetch(statusEndpoint, {
        headers: { 'x-api-key': apiKey },
      });

      if (!statusRes.ok) {
        const errText = await statusRes.text().catch(() => 'unknown');
        // 404 = still processing on some Segmind endpoints
        if (statusRes.status === 404) continue;
        throw new Error(`Higgsfield status check failed (${statusRes.status}): ${errText}`);
      }

      const statusData = await statusRes.json();
      const elapsed = Date.now() - startTime;
      const state = statusData?.status || 'processing';
      opts.onProgress?.('Higgsfield', state, elapsed);

      if (state === 'COMPLETED' || state === 'completed' || statusData?.output || statusData?.video_url) {
        const videoUrl = statusData?.output || statusData?.video_url || statusData?.data?.url;
        if (!videoUrl) throw new Error('Higgsfield completed but no video URL');
        console.log(`[Higgsfield] Done in ${Math.round(elapsed / 1000)}s`);
        return videoUrl;
      }
      if (state === 'FAILED' || state === 'failed') {
        throw new Error(`Higgsfield failed: ${statusData?.error || statusData?.message || 'unknown'}`);
      }
    }
    throw new Error(`Higgsfield timed out after ${Math.round(maxWait / 1000)}s`);
  },
};

// ─── Kling AI Provider ──────────────────────────────────────────────

const KLING_API_BASE = 'https://api-singapore.klingai.com/v1';

// Kling uses JWT auth with HS256 — tokens valid for 30 min
let _klingTokenCache: { token: string; expiresAt: number } | null = null;

function getKlingJwt(): string {
  const accessKey = process.env.KLING_ACCESS_KEY;
  const secretKey = process.env.KLING_SECRET_KEY;
  if (!accessKey || !secretKey) throw new Error('KLING_ACCESS_KEY/KLING_SECRET_KEY not configured');

  // Reuse cached token if still valid (with 5-min buffer)
  if (_klingTokenCache && Date.now() < _klingTokenCache.expiresAt - 300000) {
    return _klingTokenCache.token;
  }

  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: accessKey,
    exp: now + 1800, // 30 minutes
    nbf: now - 5,    // small clock-skew buffer
  };

  const token = jwt.sign(payload, secretKey, {
    algorithm: 'HS256',
    header: { alg: 'HS256', typ: 'JWT' },
  });

  _klingTokenCache = { token, expiresAt: (now + 1800) * 1000 };
  return token;
}

const klingProvider: VideoProvider = {
  name: 'Kling',
  isAvailable() {
    return !!process.env.KLING_ACCESS_KEY && !!process.env.KLING_SECRET_KEY;
  },
  async generateVideo(opts) {
    const token = getKlingJwt();
    const maxWait = opts.maxWaitMs || 240000;
    const pollInterval = 4000;

    // Create image-to-video task
    const createRes = await fetch(`${KLING_API_BASE}/videos/image2video`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        model_name: 'kling-v2-1',       // Kling 2.1 — good quality, reasonable cost
        image: opts.imageUrl,
        prompt: opts.prompt,
        negative_prompt: 'blurry, distorted faces, glitch, static, watermark',
        mode: 'std',                     // standard mode (cheaper, faster)
        duration: '5',                   // 5 seconds per clip
        aspect_ratio: opts.aspectRatio === '16:9' ? '16:9' : '16:9',
      }),
    });

    if (!createRes.ok) {
      const errText = await createRes.text().catch(() => 'unknown');
      throw new Error(`Kling creation failed (${createRes.status}): ${errText}`);
    }

    const createData = await createRes.json();
    const taskId = createData?.data?.task_id;
    if (!taskId) {
      console.error('[Kling] No task_id in response:', JSON.stringify(createData));
      throw new Error('Kling returned no task_id');
    }
    console.log(`[Kling] Created task ${taskId}`);

    // Poll for completion
    const startTime = Date.now();
    while (Date.now() - startTime < maxWait) {
      await new Promise((r) => setTimeout(r, pollInterval));
      
      // Refresh JWT if needed (long polls)
      const freshToken = getKlingJwt();
      const statusRes = await fetch(`${KLING_API_BASE}/videos/image2video/${taskId}`, {
        headers: { Authorization: `Bearer ${freshToken}` },
      });

      if (!statusRes.ok) {
        const errText = await statusRes.text().catch(() => 'unknown');
        throw new Error(`Kling status check failed (${statusRes.status}): ${errText}`);
      }

      const statusData = await statusRes.json();
      const taskStatus = statusData?.data?.task_status;
      const elapsed = Date.now() - startTime;
      opts.onProgress?.('Kling', taskStatus || 'unknown', elapsed);

      if (taskStatus === 'succeed') {
        const videos = statusData?.data?.task_result?.videos;
        const videoUrl = videos?.[0]?.url;
        if (!videoUrl) throw new Error('Kling succeeded but no video URL in result');
        console.log(`[Kling] Done in ${Math.round(elapsed / 1000)}s`);
        return videoUrl;
      }
      if (taskStatus === 'failed') {
        const reason = statusData?.data?.task_status_msg || 'unknown';
        throw new Error(`Kling failed: ${reason}`);
      }
    }
    throw new Error(`Kling timed out after ${Math.round(maxWait / 1000)}s`);
  },
};

// ─── Provider Registry & Fallback Chain ─────────────────────────────

/** All registered providers in priority order: Luma → Higgsfield → Kling */
const ALL_PROVIDERS: VideoProvider[] = [lumaProvider, higgsFieldProvider, klingProvider];

/** Get list of currently available providers (have API keys configured) */
export function getAvailableProviders(): VideoProvider[] {
  return ALL_PROVIDERS.filter((p) => p.isAvailable());
}

/**
 * Generate a motion video using the fallback chain.
 * Tries each available provider in order. If all fail, throws the last error.
 * Returns { videoUrl, provider } so callers can log which provider succeeded.
 */
export async function generateMotionVideoWithFallback(opts: VideoGenerationOptions): Promise<{
  videoUrl: string;
  provider: string;
}> {
  const available = getAvailableProviders();
  if (available.length === 0) {
    throw new Error('No video generation providers configured (need LUMA_API_KEY, SEGMIND_API_KEY, or KLING_ACCESS_KEY+KLING_SECRET_KEY)');
  }

  const errors: string[] = [];

  for (const provider of available) {
    try {
      console.log(`[VideoProvider] Trying ${provider.name}...`);
      const videoUrl = await provider.generateVideo(opts);
      console.log(`[VideoProvider] ${provider.name} succeeded`);
      return { videoUrl, provider: provider.name };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[VideoProvider] ${provider.name} failed: ${msg}`);
      errors.push(`${provider.name}: ${msg}`);
      // Continue to next provider
    }
  }

  throw new Error(`All video providers failed:\n${errors.join('\n')}`);
}

// Re-export for backward compatibility
export { lumaProvider, higgsFieldProvider, klingProvider };
