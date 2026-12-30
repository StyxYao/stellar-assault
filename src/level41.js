// Integrated LUFS of the shipped MP3s (FFmpeg ebur128, 2026-12-29). Use
// a static trim so a quiet verse can breathe instead of riding the fader.
const masters = {
  m: -17.5,
  a: -17.4,
  b: -17.4,
  stage4: -16.5,
  stage5: -16.6,
  encore1: -17.9,
  encore2: -17.8,
  encore3: -17.9,
  dawn44: -17.9,
  encore4: -17.9,
  encore5: -17.9,
  c: -17.4,
  boss2: -15.2,
  boss3: -16,
  boss4: -15.9,
  boss5: -16.8,
  'ending-kaleidoscope': -16.6,
  'menu-m': -17,
  'menu-singularity': -16.6,
  ...Object.fromEntries(
    [-14.6, -14.3, -14.2, -14.2, -14.5, -14.3, -14.8, -13.7, -14.8, -14.5].map((db, i) => ['cue' + i, db]),
  ),
}
// Anchor low to the previous first-stage post-bus level. Previously both
// medium and high saturated HTMLMediaElement.volume at 1. Allow 0.75 dB steps below the native volume cap.
export const BGM_VOLUME_SCALE = 3.75
export function musicGain(name, level = 1) {
  const loudness = masters[name] ?? -17.5
  const fader = [0, 1, 10 ** (0.75 / 20), 10 ** (1.5 / 20)][level] ?? 0
  return Math.min(1, 0.212 * BGM_VOLUME_SCALE * fader * 10 ** ((-17.5 - loudness) / 20))
}
