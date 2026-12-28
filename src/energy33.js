// Bake once per audio context. A centred pressure front survives mono fold-down;
// independent plasma noise supplies the stereo width behind the transient.
const { exp, min, sin, PI, tanh } = Math
const tau = 2 * PI
const gaps = [0.046, 0.094, 0.126]
function snap(t, duration) {
  return t <= 0 ? 0 : min(1, 1250 * t) * exp(-t / duration)
}
function pressure(t, hz, fall) {
  if (t <= 0) return 0
  const p = tau * (hz * t + fall * (1 - exp(-45 * t)))
  return sin(p) + 0.29 * sin(2 * p) + 0.16 * sin(3 * p)
}
function render(ctx, charge) {
  const sr = ctx.sampleRate,
    duration = charge ? 0.71 : 0.82
  const buf = ctx.createBuffer(2, Math.ceil(sr * duration), sr)
  let seed = charge ? 38101 : 4503
  const pole = (hz) => 1 - exp((-tau * hz) / sr)
  const low = pole(165),
    body = pole(710),
    top = pole(5800),
    dc = pole(32)
  for (let side = 0; side < 2; side++) {
    const dst = buf.getChannelData(side)
    let rumble = 0,
      mid = 0,
      fizz = 0,
      offset = 0
    for (let i = 0; i < dst.length; i++) {
      const t = i / sr
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const n = seed / 2147483648 - 1
      rumble += low * (n - rumble)
      mid += body * (n - mid)
      fizz += top * (n - fizz)
      const arc = fizz - mid,
        air = mid - rumble
      let sample
      if (charge) {
        // Short circuit interruptions accelerate into a second magnetic latch.
        let gate = 1,
          staticEdge = 0
        for (const cut of gaps) {
          const d = t - cut
          if (d > 0 && d < 0.011) gate = 1 - 0.92 * min(1, d * 850, (0.011 - d) * 570)
          staticEdge += snap(d - 0.009 - side * 0.0017, 0.007)
        }
        const rise = min(1, t / 0.162)
        const phase = tau * (82 * t + 450 * t * t)
        const current = tanh(1.9 * sin(phase + 0.31 * sin(phase * 3.02) + 0.47 * air))
        const lock = t - 0.163
        sample =
          (0.56 * pressure(t, 84, 3.6) + 0.74 * arc) * snap(t, 0.028) +
          (t < 0.19 ? gate * (0.2 * current + 0.39 * air + 0.23 * arc) * rise * min(1, (0.19 - t) * 36) : 0) +
          0.69 * arc * staticEdge +
          (0.72 * pressure(lock, 71, 2.7) + 1.3 * rumble) * snap(lock, 0.084) +
          (0.96 * arc + 0.52 * air) * snap(lock, 0.017) +
          (0.62 * air + 0.12 * arc) * snap(lock - side * 0.012, 0.126)
      } else {
        // Compressed core, detonation, then two short reflections peeling away.
        const core = t - 0.022
        sample =
          (0.57 * arc + 0.55 * air) * snap(t, 0.014) +
          0.4 * pressure(t, 115, 4.4) * snap(t, 0.019) +
          (0.74 * pressure(core, 57, 3.3) + 1.52 * rumble) * snap(core, 0.109) +
          (1.2 * arc + 1.6 * air) * snap(core, 0.043) +
          (1.24 * air + 0.23 * arc) * snap(core - 0.021 - side * 0.004, 0.12) +
          (0.58 * arc + 0.73 * air) * snap(t - 0.088 - side * 0.014, 0.021) +
          (0.31 * arc + 0.58 * air) * snap(t - 0.146 + side * 0.023, 0.029) +
          0.72 * rumble * snap(t - 0.075, 0.18)
      }
      offset += dc * (sample - offset)
      dst[i] = tanh(1.39 * (sample - offset)) * min(1, (dst.length - 1 - i) / (0.038 * sr))
    }
  }
  return buf
}
export function energyBank33(ctx, bank) {
  bank.induction = render(ctx, true)
  bank.collapse = render(ctx, false)
}
