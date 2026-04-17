/**
 * Video Transition Effects for FFmpeg xfade filter
 * Creates cinematic, smooth transitions between scenes for a cohesive film feel
 */

export interface TransitionConfig {
  name: string;
  ffmpegName: string;
  label: string;
  description: string;
}

/**
 * Curated cinematic transitions — soft dissolves and smooth pushes only.
 * Gimmicky wipes (circlecrop, radial, wipeleft) removed for a cohesive film feel.
 * Order is deliberate: alternates between dissolve-family and smooth-push-family
 * so consecutive scenes never use the same transition *type*.
 */
export const CINEMATIC_TRANSITIONS: TransitionConfig[] = [
  { name: 'fade', ffmpegName: 'fade', label: 'Crossfade', description: 'Classic smooth dissolve' },
  { name: 'smoothleft', ffmpegName: 'smoothleft', label: 'Smooth Left', description: 'Smooth horizontal push left' },
  { name: 'dissolve', ffmpegName: 'dissolve', label: 'Dissolve', description: 'Pixel dissolve blend' },
  { name: 'smoothright', ffmpegName: 'smoothright', label: 'Smooth Right', description: 'Smooth horizontal push right' },
  { name: 'fadeblack', ffmpegName: 'fadeblack', label: 'Fade to Black', description: 'Fade through black — scene break' },
  { name: 'smoothup', ffmpegName: 'smoothup', label: 'Smooth Up', description: 'Smooth vertical push up' },
  { name: 'fade', ffmpegName: 'fade', label: 'Crossfade Alt', description: 'Classic smooth dissolve (repeat for weight)' },
  { name: 'smoothdown', ffmpegName: 'smoothdown', label: 'Smooth Down', description: 'Smooth vertical push down' },
];

/**
 * Get a transition for scene index (cycles through available transitions).
 * Uses a deterministic pattern that feels varied but not random.
 */
export function getTransitionForScene(index: number): TransitionConfig {
  return CINEMATIC_TRANSITIONS[index % CINEMATIC_TRANSITIONS.length];
}

/**
 * Build an xfade filter chain for N video streams.
 * 
 * Each scene stream should be labeled [v0], [v1], ..., [v{n-1}].
 * Returns: { filterChain: string, outputLabel: string, totalDuration: number }
 * 
 * The xfade filter overlaps consecutive scenes by `transitionDuration` seconds,
 * creating smooth transitions instead of hard cuts.
 * 
 * @param sceneDurations - Array of durations (seconds) for each scene
 * @param transitionDuration - Duration of each transition (seconds), default 1.0
 * @returns filter chain string and output label
 */
export function buildXfadeChain(
  sceneDurations: number[],
  transitionDuration: number = 1.0
): { filterChain: string; outputLabel: string; totalDuration: number } {
  const n = sceneDurations.length;

  if (n === 0) {
    return { filterChain: '', outputLabel: '', totalDuration: 0 };
  }

  if (n === 1) {
    return {
      filterChain: '',
      outputLabel: '[v0]',
      totalDuration: sceneDurations[0],
    };
  }

  // Ensure transition duration doesn't exceed shortest scene
  const minSceneDuration = Math.min(...sceneDurations);
  const safeTd = Math.min(transitionDuration, minSceneDuration * 0.4); // Max 40% of shortest scene

  const xfadeParts: string[] = [];
  let prevLabel = '[v0]';

  for (let k = 0; k < n - 1; k++) {
    const transition = getTransitionForScene(k);
    // offset_k = sum(d[0..k]) - (k+1)*safeTd
    let offset = 0;
    for (let j = 0; j <= k; j++) {
      offset += sceneDurations[j];
    }
    offset -= (k + 1) * safeTd;
    // Ensure offset is positive
    offset = Math.max(0.5, offset);

    const nextLabel = k < n - 2 ? `[xf${k}]` : '[outv]';
    xfadeParts.push(
      `${prevLabel}[v${k + 1}]xfade=transition=${transition.ffmpegName}:duration=${safeTd.toFixed(2)}:offset=${offset.toFixed(2)}${nextLabel}`
    );
    prevLabel = nextLabel;
  }

  // Total video duration = sum(all durations) - (n-1)*safeTd
  const totalDuration = sceneDurations.reduce((a, b) => a + b, 0) - (n - 1) * safeTd;

  return {
    filterChain: xfadeParts.join('; '),
    outputLabel: '[outv]',
    totalDuration,
  };
}

/**
 * Build audio chain that aligns with xfade video transitions.
 * Uses acrossfade between consecutive audio segments for smooth blending
 * that mirrors the video crossfade overlap.
 * 
 * @param sceneDurations - Per-scene durations
 * @param numScenes - Total number of video scenes (some may not have audio)
 * @param transitionDuration - Same td used for video
 * @param audioInputOffset - The index of the first audio input in the FFmpeg command (e.g. if 5 video inputs come first, offset=5)
 * @returns filter chain string for audio
 */
export function buildAudioChainForXfade(
  sceneDurations: number[],
  numScenes: number,
  transitionDuration: number = 1.0,
  audioInputOffset?: number
): { filterChain: string; hasAudio: boolean } {
  const n = numScenes;
  if (n === 0) return { filterChain: '', hasAudio: false };

  const minSceneDuration = Math.min(...sceneDurations);
  const safeTd = Math.min(transitionDuration, minSceneDuration * 0.4);
  const offset = audioInputOffset ?? n; // default: audio inputs follow N video inputs

  // Longer, softer fades for a cinematic audio blend
  const fadeInDur = Math.min(0.8, safeTd);
  const fadeOutDur = Math.min(1.0, safeTd * 1.2);

  // Prep each audio stream: pad to scene length, gentle fade in/out
  const audioFilters: string[] = [];
  for (let i = 0; i < n; i++) {
    const dur = sceneDurations[i];
    const fadeOutStart = Math.max(dur - fadeOutDur, 0.5);
    audioFilters.push(
      `[${offset + i}:a]apad=whole_dur=${dur},atrim=0:${dur},afade=t=in:st=0:d=${fadeInDur.toFixed(2)},afade=t=out:st=${fadeOutStart.toFixed(2)}:d=${fadeOutDur.toFixed(2)}[a${i}]`
    );
  }

  // For a single scene, no crossfade needed
  if (n === 1) {
    return {
      filterChain: audioFilters[0] + '; [a0]anull[outa]',
      hasAudio: true,
    };
  }

  // Build acrossfade chain between consecutive audio segments
  // acrossfade overlaps audio by safeTd to match the video xfade overlap
  const crossfadeParts: string[] = [];
  let prevLabel = '[a0]';
  for (let k = 0; k < n - 1; k++) {
    const outLabel = k < n - 2 ? `[axf${k}]` : '[outa]';
    // Use equal-power crossfade curve for natural-sounding blend
    crossfadeParts.push(
      `${prevLabel}[a${k + 1}]acrossfade=d=${safeTd.toFixed(2)}:c1=tri:c2=tri${outLabel}`
    );
    prevLabel = outLabel;
  }

  return {
    filterChain: audioFilters.join('; ') + '; ' + crossfadeParts.join('; '),
    hasAudio: true,
  };
}

/**
 * Build a cinematic color-grading / post-processing filter that is appended
 * AFTER the xfade chain output ([outv]).  This ties all scenes together with
 * a unified warm film look, subtle vignette, and gentle contrast boost.
 *
 * Returns the filter string to append (already prefixed with "; ").
 * Apply it only when there are 2+ scenes (otherwise [outv] doesn't exist yet).
 */
export function buildCinematicPostFilter(inputLabel: string = '[outv]', outputLabel: string = '[outv_graded]'): string {
  // Warm cinematic grade: slight highlights lift, shadow warmth, gentle contrast
  // eq: slight contrast and saturation bump
  // colorbalance: warm shadows (more red/yellow), cool highlights (slight blue lift for filmic depth)
  // vignette: subtle edge darkening
  const filters = [
    `${inputLabel}eq=contrast=1.04:saturation=1.08:brightness=0.01[_eq]`,
    `[_eq]colorbalance=rs=0.04:gs=0.02:bs=-0.02:rh=-0.02:gh=0.0:bh=0.03[_cb]`,
    `[_cb]vignette=PI/5${outputLabel}`,
  ];
  return filters.join('; ');
}

/**
 * Video quality tiers available to users.
 * The server validates plan access before honoring the preference.
 */
export const VIDEO_QUALITY_TIERS = [
  {
    id: 'slideshow',
    label: 'Standard',
    icon: '📷',
    description: 'Static images with fade transitions',
    minPlan: 'storyteller',
    badge: null,
  },
  {
    id: 'cinematic',
    label: 'Cinematic',
    icon: '🎬',
    description: 'Ken Burns motion with crossfade transitions',
    minPlan: 'storyteller',
    badge: null,
  },
  {
    id: 'motion',
    label: 'AI Motion',
    icon: '✨',
    description: 'AI-generated motion video per scene (Luma/Kling)',
    minPlan: 'visionary',
    badge: 'PREMIUM',
  },
  {
    id: 'manus_premium',
    label: 'Manus Premium',
    icon: '🏆',
    description: 'Highest-quality cinematic images & video via Manus AI',
    minPlan: 'studio',
    badge: 'ULTRA',
  },
] as const;

export type VideoQualityTier = typeof VIDEO_QUALITY_TIERS[number]['id'];

/**
 * Run an FFmpeg command via the Abacus AI FFmpeg API with polling.
 * Returns the result object with output file URLs.
 */
export async function runFfmpegRequest(
  inputFiles: Record<string, string>,
  outputFiles: Record<string, string>,
  ffmpegCommand: string,
  maxSeconds: number = 600,
  onProgress?: (message: string) => void
): Promise<Record<string, string>> {
  const apiKey = process.env.ABACUSAI_API_KEY;
  if (!apiKey) throw new Error('ABACUSAI_API_KEY not set');

  const createRes = await fetch('https://apps.abacus.ai/api/createRunFfmpegCommandRequest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deployment_token: apiKey,
      input_files: inputFiles,
      output_files: outputFiles,
      ffmpeg_command: ffmpegCommand,
      max_command_run_seconds: maxSeconds,
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => '');
    throw new Error(`FFmpeg create failed (${createRes.status}): ${errText}`);
  }

  const { request_id } = await createRes.json();
  if (!request_id) throw new Error('No FFmpeg request_id returned');

  // Poll for completion
  let attempts = 0;
  const maxAttempts = Math.ceil(maxSeconds / 2) + 30;
  while (attempts < maxAttempts) {
    await new Promise(r => setTimeout(r, 2000));
    attempts++;

    if (onProgress) {
      onProgress(`Processing... (${Math.min(Math.round((attempts / 60) * 100), 95)}%)`);
    }

    const statusRes = await fetch('https://apps.abacus.ai/api/getRunFfmpegCommandStatus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request_id, deployment_token: apiKey }),
    });
    const statusResult = await statusRes.json();
    const status = statusResult?.status ?? 'FAILED';

    if (status === 'SUCCESS') {
      return statusResult?.result?.result ?? {};
    } else if (status === 'FAILED') {
      const errMsg = statusResult?.result?.error ?? 'FFmpeg processing failed';
      throw new Error(errMsg);
    }
  }

  throw new Error('FFmpeg request timed out');
}

/**
 * Maximum number of scenes to process in a single FFmpeg batch.
 * 5 scenes (with Ken Burns + xfade) produces ~2000 char commands, well under the ~3500 char API limit.
 */
export const FFMPEG_BATCH_SIZE = 5;
