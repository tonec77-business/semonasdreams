/**
 * Video Transition Effects for FFmpeg xfade filter
 * Creates cinematic transitions between scenes instead of abrupt cuts
 */

export interface TransitionConfig {
  name: string;
  ffmpegName: string;
  label: string;
  description: string;
}

/**
 * Available FFmpeg xfade transition types.
 * These are cycled through for variety.
 */
export const CINEMATIC_TRANSITIONS: TransitionConfig[] = [
  { name: 'fade', ffmpegName: 'fade', label: 'Crossfade', description: 'Classic smooth dissolve' },
  { name: 'fadeblack', ffmpegName: 'fadeblack', label: 'Fade to Black', description: 'Fade through black' },
  { name: 'dissolve', ffmpegName: 'dissolve', label: 'Dissolve', description: 'Pixel dissolve blend' },
  { name: 'wipeleft', ffmpegName: 'wipeleft', label: 'Wipe Left', description: 'Horizontal wipe transition' },
  { name: 'smoothleft', ffmpegName: 'smoothleft', label: 'Smooth Left', description: 'Smooth horizontal push' },
  { name: 'circlecrop', ffmpegName: 'circlecrop', label: 'Circle Reveal', description: 'Circle iris reveal' },
  { name: 'radial', ffmpegName: 'radial', label: 'Radial Wipe', description: 'Clock-like radial wipe' },
  { name: 'smoothdown', ffmpegName: 'smoothdown', label: 'Smooth Down', description: 'Smooth vertical push' },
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
 * Uses concat for audio (not crossfade) with slight overlap fades.
 * The total audio is trimmed to match video duration.
 * 
 * @param sceneDurations - Per-scene durations
 * @param numScenes - Total number of video scenes (some may not have audio)
 * @param transitionDuration - Same td used for video
 * @returns filter chain string for audio
 */
export function buildAudioChainForXfade(
  sceneDurations: number[],
  numScenes: number,
  transitionDuration: number = 1.0
): { filterChain: string; hasAudio: boolean } {
  const n = numScenes;
  if (n === 0) return { filterChain: '', hasAudio: false };

  const minSceneDuration = Math.min(...sceneDurations);
  const safeTd = Math.min(transitionDuration, minSceneDuration * 0.4);

  // Build audio filters: pad each to its scene duration with fade in/out
  const audioFilters: string[] = [];
  for (let i = 0; i < n; i++) {
    const dur = sceneDurations[i];
    const fadeOut = Math.max(dur - 0.5, 0.5);
    audioFilters.push(
      `[${n + i}:a]apad=whole_dur=${dur},atrim=0:${dur},afade=t=in:st=0:d=0.3,afade=t=out:st=${fadeOut}:d=0.5[a${i}]`
    );
  }

  const audioConcatInputs = Array.from({ length: n }, (_, i) => `[a${i}]`).join('');
  const audioConcat = `${audioConcatInputs}concat=n=${n}:v=0:a=1[outa]`;

  return {
    filterChain: audioFilters.join('; ') + '; ' + audioConcat,
    hasAudio: true,
  };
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
] as const;

export type VideoQualityTier = typeof VIDEO_QUALITY_TIERS[number]['id'];
