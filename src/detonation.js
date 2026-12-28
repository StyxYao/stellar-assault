// Original stereo effect for VECTOR, baked once per AudioContext. Keep the pressure
// front in phase for mono speakers. Only the debris and late field spread outwards.
const cache = new WeakMap()

export function prepareDetonation(ctx) {
  if (cache.has(ctx)) return cache.get(ctx)
  // No designed content above ~6 kHz. Browser resampling keeps the prewarm small.
  const sr = Math.min(24000, ctx.sampleRate)
  const clip = ctx.createBuffer(2, Math.ceil(sr * 1.86), sr)
  const l = clip.getChannelData(0),
    r = clip.getChannelData(1)
  let seed = 606927
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 2147483648 - 1
  const a = (hz) => 1 - Math.exp((-2 * Math.PI * hz) / sr)
  const sub = a(36),
    bass = a(138),
    body = a(550),
    grit = a(2060),
    air = a(5800)
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    b3 = 0,
    b4 = 0,
    phase = 0
  // Short vacuum draw, hull rupture, then a pitched, nonlinear pressure drop.
  // The harmonics make the onset legible when the speaker rolls off below 180 Hz.
  for (let i = 0; i < sr * 0.96; i++) {
    const t = i / sr - 0.052,
      n = rand()
    b0 += sub * (n - b0)
    b1 += bass * (n - b1)
    b2 += body * (n - b2)
    b3 += grit * (n - b3)
    b4 += air * (n - b4)
    if (t < 0) {
      l[i] = r[i] = ((b3 - b2) * 0.68 + (b4 - b3) * 0.17) * Math.exp(t * 49) * Math.min(1, i / (sr * 0.009))
      continue
    }
    phase += ((2 * Math.PI) / sr) * (38 + 65 * Math.exp(-t * 15) + 147 * Math.exp(-t * 165))
    const ram = 0.62 * Math.sin(phase) + 0.23 * Math.sin(phase * 2.13) + 0.15 * Math.sin(phase * 3.09 + 0.8)
    const thump = Math.tanh(ram * 1.38) * Math.exp(-t * 8.4)
    const rupture = ((b4 - b3) * 0.84 + (b3 - b1) * 2.8) * Math.exp(-t * 51)
    const roll = ((b2 - b1) * 2.55 + (b1 - b0) * 7.5) * Math.exp(-t * 6.6)
    l[i] = r[i] = (thump + rupture + roll) * Math.min(1, t * 980)
  }
  // Laterally separated jets, irregular secondary ruptures and a dark diffuse tail.
  for (let side = 0; side < 2; side++) {
    const d = side ? r : l
    b0 = b1 = b2 = b3 = b4 = 0
    for (let i = Math.floor(sr * 0.071); i < d.length; i++) {
      const t = i / sr - 0.071,
        n = rand()
      b0 += sub * (n - b0)
      b1 += bass * (n - b1)
      b2 += body * (n - b2)
      b3 += grit * (n - b3)
      b4 += air * (n - b4)
      const tumble = 0.86 + 0.16 * Math.sin(t * 27 + side) + 0.17 * Math.sin(t * 51)
      const diffuse = ((b1 - b0) * 5.25 + (b2 - b1) * 1.28) * Math.exp(-t * 2.96) * tumble
      const tear = ((b3 - b2) * 0.62 + (b4 - b3) * 0.16) * Math.exp(-t * 6.2)
      d[i] += (diffuse + tear) * Math.min(1, t * 24)
    }
    for (let j = 0; j < 13; j++) {
      const gap = 0.018 + j * 0.049 + rand() * 0.016
      const offset = Math.round(sr * (0.071 + gap)),
        decay = 39 + rand() * 16
      const freq = 840 + rand() * 540,
        level = 0.17 * Math.exp(-gap * 3.2)
      const end = Math.min(offset + Math.round(sr * 0.16), d.length)
      let h = 0
      for (let i = offset; i < end; i++) {
        const t = (i - offset) / sr
        h += grit * (rand() - h)
        d[i] +=
          level * (h * 2 + 0.43 * Math.sin(6.283185 * t * freq)) * Math.min(1, t * 490) * Math.exp(-t * decay)
      }
    }
    // High-pass the rumble to preserve headroom. Taper both ends to zero.
    const low = a(29)
    // Distant reflections lose treble: keep attack grit, then turn to rolling thunder.
    let dc = 0,
      wall = 0,
      sky = 0
    const decay = Math.exp(-6.7 / sr)
    let slope = 1
    for (let i = 0; i < d.length; i++) {
      dc += low * (d[i] - dc)
      if (i > sr * 0.071) slope *= decay
      const mix = 0.066 + 0.82 * slope
      wall += mix * (Math.tanh((d[i] - dc) * 1.47) - wall)
      sky += (0.19 + 0.78 * mix) * (wall - sky)
      d[i] = sky * Math.min(1, (d.length - i - 1) / (0.13 * sr))
    }
  }
  const voice = { clip, last: -Infinity }
  cache.set(ctx, voice)
  return voice
}

export function detonate(ctx, obj, volume, at, destination) {
  const voice = prepareDetonation(ctx)
  const gap = at - voice.last
  // Events from both seats can land on the same sample. Sum energy only once.
  if (gap < 0.056) return
  voice.last = at
  const source = ctx.createBufferSource(),
    level = ctx.createGain(),
    pan = ctx.createStereoPanner()
  source.buffer = voice.clip
  source.playbackRate.value = 1 - 0.016 * ((obj.manual || 0) % 3)
  pan.pan.value = Math.max(-0.24, Math.min(0.24, (obj.x || 0) * 0.032))
  level.gain.value = volume * 0.35 * (0.34 + 0.66 * Math.min(1, gap / 0.47))
  source.connect(level).connect(pan).connect(destination)
  source.start(at)
}
