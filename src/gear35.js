// One mechanical stroke, precomputed once per audio context. The first tooth
// releases at the edit marker, then the wheel decelerates into the stop.
const clips = new WeakMap()
export function escapement35(ctx) {
  if (clips.has(ctx)) return clips.get(ctx)
  const rate = ctx.sampleRate
  const clip = ctx.createBuffer(1, Math.ceil(rate * 0.81), rate)
  const wave = clip.getChannelData(0)
  let seed = 3772
  function tooth(at, gain, decay, colour) {
    let low = 0,
      dc = 0
    const damp = Math.exp(-1 / (rate * decay))
    for (let i = Math.round(at * rate); i < wave.length && gain > 0.00001; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      low += (seed / 2147483648 - low) * Math.min(1, colour / rate)
      dc += (low - dc) * (1700 / rate)
      wave[i] += (low - dc) * gain
      gain *= damp
    }
  }
  tooth(0, 0.43, 0.009, 35000)
  tooth(0.014, 0.19, 0.031, 8500)
  for (const [at, level] of [
    [0.029, 0.21],
    [0.047, 0.17],
    [0.071, 0.27],
    [0.102, 0.54],
    [0.128, 0.2],
  ])
    tooth(at, level, 0.009, 22000)
  tooth(0.101, 0.68, 0.061, 4600)
  // Inharmonic steel pawl modes, then the much larger resonant housing.
  for (const [at, hz, gain, decay] of [
    [0, 1723, 0.082, 0.026],
    [0, 853, 0.16, 0.034],
    [0, 328, 0.13, 0.054],
    [0.071, 641, 0.088, 0.031],
    [0.102, 2185, 0.062, 0.042],
    [0.102, 1143, 0.095, 0.067],
    [0.103, 386, 0.115, 0.089],
    [0.106, 192, 0.19, 0.098],
    [0.104, 81, 0.36, 0.122],
    [0.113, 54, 0.22, 0.138],
    [0.127, 525, 0.06, 0.061],
  ]) {
    let a = gain
    const damp = Math.exp(-1 / (rate * decay))
    const step = (Math.PI * 2 * hz) / rate
    for (let i = Math.round(at * rate), j = 0; i < wave.length; i++, j++) {
      wave[i] += Math.sin(step * j) * a * Math.min(1, j / (rate * 0.001))
      a *= damp
    }
  }
  for (let i = 0; i < wave.length; i++)
    wave[i] = Math.tanh(wave[i] * 1.5) * Math.min(1, (wave.length - i) / (rate * 0.012))
  clips.set(ctx, clip)
  return clip
}
