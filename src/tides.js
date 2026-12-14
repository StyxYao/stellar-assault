// Correlated sub-bass and independent channels of filtered turbulence.
// The longer swell is reversed for the approach, then released at convergence.
const banks = new WeakMap()
export function atmosphereBank(ctx) {
  if (banks.has(ctx)) return banks.get(ctx)
  const sr = ctx.sampleRate,
    bank = {}
  let seed = 12523
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  function wind(name, seconds, hz, reverse) {
    const b = ctx.createBuffer(2, Math.ceil(sr * seconds), sr),
      left = b.getChannelData(0),
      right = b.getChannelData(1)
    let rumble = 0,
      center = 0,
      sub = 0,
      top = 0,
      highL = 0,
      highR = 0,
      side = 0
    const rate = 44100 / sr
    for (let i = 0; i < left.length; i++) {
      const t = i / sr,
        u = t / seconds
      const edge = Math.min(1, t / 0.085, (seconds - t) / 0.18)
      const amp = reverse ? Math.pow(u, 1.45) : Math.exp(-u * 3.5)
      const env = edge * amp,
        air = (reverse ? 0.31 : 0.64) * (1 - u * 0.48)
      const n = noise()
      top += 0.11 * rate * (n - top)
      center += 0.018 * rate * (n - center)
      rumble += 0.011 * rate * (center - rumble)
      sub += 0.003 * rate * (rumble - sub)
      highL += 0.065 * rate * (noise() - highL)
      highR += 0.065 * rate * (noise() - highR)
      side += 0.007 * rate * (highL - highR - side)
      const throb = Math.sin(t * 6.283185 * hz + 0.54 * Math.sin(8 * t))
      const body = (rumble - sub) * 3.45 + throb * 0.184 + Math.sin(t * hz * 12.71) * 0.054
      const common = body + (top - center) * 0.13
      left[i] = env * Math.tanh(common + air * (highL * 0.31 + side))
      right[i] = env * Math.tanh(common + air * (highR * 0.31 - side))
    }
    bank[name] = b
  }
  wind('tide', 3.36, 46, false)
  wind('draw', 4.15, 39, true)
  wind('depth', 4.12, 51, false)
  banks.set(ctx, bank)
  return bank
}
