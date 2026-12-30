// Pre-bake a small bank of inharmonic resonances, soft midrange texture and staggered shards.
// Each take has a different modal spacing and room tail. No per-hit buffer allocations.
import { prepareDetonation } from './detonation.js'
export function foley(ctx, bank) {
  prepareDetonation(ctx)
  bodyClips431(ctx, bank)
}
export function bodyClips431(ctx, bank) {
  let seed = 49
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // Damped plate modes and a diffuse short contact. Fixed pitches, no sweeping transients.
  for (let i = 0; i < 3; i++) {
    const sr = ctx.sampleRate,
      b = ctx.createBuffer(2, Math.ceil(0.26 * sr), sr)
    for (let s = 0; s < 2; s++) {
      const out = b.getChannelData(s)
      let body = 0,
        tick = 0
      const k = (0.97 + 0.037 * i) * (1 + 0.002 * s)
      for (let j = 0; j < out.length; j++) {
        const t = j / sr,
          angle = 2 * Math.PI * k * t
        const n = rnd() * 2 - 1
        body += (n - body) * Math.min(1, 2950 / sr)
        tick += (n - tick) * Math.min(1, 19200 / sr)
        const transient = (tick - body) * Math.exp(-135 * t) * 1.24
        const bass =
          0.43 * Math.sin(114 * angle) * Math.exp(-32 * t) +
          0.23 * Math.sin(223 * angle) * Math.exp(-55 * t)
        const edge =
          0.11 * Math.sin(761 * angle) * Math.exp(-70 * t) +
          0.066 * Math.sin(1528 * angle) * Math.exp(-55 * t)
        const room = body * Math.exp(-23 * t) * 1.38
        out[j] = Math.tanh(bass + transient + edge + room) * Math.min(1, t * 1540)
      }
    }
    bank['plate' + i] = b
    // A fast shear, torn foil and hot fragments. Separate RNG keeps every other sound identical.
    let noise = 2519 + 61 * i
    const dice = () => (noise = Math.imul(noise, 16807) >>> 0) / 2147483648 - 1
    const cut = ctx.createBuffer(2, Math.ceil(0.41 * sr), sr)
    for (let ch = 0; ch < 2; ch++) {
      const a = cut.getChannelData(ch)
      let hiss = 0,
        metal = 0,
        edge = 0
      const r = 1 + 0.041 * (i - 1) + ch * 0.003
      for (let j = 0; j < a.length; j++) {
        const t = j / sr,
          d = dice(),
          p = 2 * Math.PI * t * r
        hiss += (d - hiss) * (1 - Math.exp(-24500 / sr))
        metal += (d - metal) * (1 - Math.exp(-5600 / sr))
        edge += (d - edge) * (1 - Math.exp(-1300 / sr))
        const crack = (hiss - edge) * 1.52 * Math.exp(-71 * t)
        const tear = (metal - edge) * 1.65 * (Math.exp(-12 * t) - Math.exp(-215 * t))
        const steel =
          0.31 * Math.sin(491 * p + 0.86 * Math.sin(p * 211)) * Math.exp(-35 * t) +
          0.17 * Math.sin(1243 * p) * Math.exp(-22 * t) +
          0.12 * Math.sin(2127 * p) * Math.exp(-28 * t)
        const fragments = (hiss - metal) * (0.27 + 0.19 * Math.sin(84 * p)) * Math.exp(-12 * t)
        a[j] = Math.tanh(crack + tear + steel + fragments) * Math.min(t * 3900, 1)
      }
      for (let k = 0; k < 15; k++) {
        const first = Math.floor(sr * (0.009 + 0.21 * dice() ** 2))
        const hz = 1240 + Math.abs(dice()) * 4360
        for (let j = first; j < Math.min(first + sr * 0.09, a.length); j++) {
          const t = (j - first) / sr
          a[j] +=
            (0.088 * Math.sin(hz * 6.283 * t) + 0.21 * dice()) * Math.exp(-85 * t) * Math.min(1, t * 4600)
        }
      }
    }
    bank['shear' + i] = cut
  }
  for (let type = 0; type < 4; type++)
    for (let i = 0; i < 3; i++) {
      const sr = ctx.sampleRate,
        life = [0.225, 0.36, 0.86, 0.67][type],
        buffer = ctx.createBuffer(2, Math.ceil(life * sr), sr)
      const base = [186, 524, 120, 92][type] * (0.87 + 0.19 * rnd())
      for (let side = 0; side < 2; side++) {
        const out = buffer.getChannelData(side)
        let lo = 0,
          mid = 0
        for (let j = 0; j < out.length; j++) {
          const t = j / sr,
            n = rnd() * 2 - 1
          lo += 0.061 * (n - lo)
          mid += 0.41 * (n - mid)
          out[j] = (mid - lo) * 0.74 * Math.exp(-t * 95) + lo * Math.exp(-t * (type === 3 ? 9 : 28)) * 1.65
        }
        for (let k = 0; k < (type > 1 ? 17 : 8); k++) {
          const shard = k > 6,
            start = shard ? Math.floor(sr * (0.02 + 0.26 * rnd())) : 0
          const freq = shard
            ? 690 + 3120 * rnd()
            : base * [1, 1.45, 2.43, 3.94, 5.21, 6.96, 8.57][k] * (1 + side * 0.004)
          const decay = shard ? 51 + 42 * rnd() : [45, 23, 19, 14][type] + k * 4
          let phase = 0
          for (let j = start; j < out.length; j++) {
            const t = (j - start) / sr
            phase +=
              (6.2831853 * freq * (1 + (k < 2 ? (type === 1 ? 0.04 : 1.56) : 0.11) * Math.exp(-t * 94))) /
              sr
            out[j] +=
              Math.sin(phase) *
              Math.min(t * 1400, 1) *
              Math.exp(-t * decay) *
              (shard ? 0.063 : 0.31 / (1 + k * 0.52))
          }
        }
        for (let j = 0; j < out.length; j++)
          out[j] = Math.tanh(out[j] * 1.17) * Math.min(j / (0.00056 * sr), 1)
      }
      bank['body' + type + i] = buffer
    }
}
