// Shared soft ceiling for film and game. Keep unity gain under the knee.
// Half-gain input allows a full-scale score plus transients before clipping.
const curve = Float32Array.from({ length: 4097 }, (_, i) => {
  const x = (i - 2048) / 1024
  return Math.abs(x) <= 0.84 ? x : Math.sign(x) * (0.84 + 0.13 * Math.tanh((Math.abs(x) - 0.84) / 0.13))
})
export function mix42(ctx) {
  const sum = ctx.createGain(),
    ceiling = ctx.createWaveShaper()
  sum.gain.value = 0.5
  ceiling.curve = curve
  sum.connect(ceiling).connect(ctx.destination)
  return sum
}

// A narrow parallel path translates low-frequency movement into audible
// overtones on small speakers. The source retains its own deep stereo image.
const grit = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(((i - 512) * 11) / 512))
export function translate42(ctx, bus, out) {
  const mono = ctx.createGain(),
    low = ctx.createBiquadFilter(),
    shaper = ctx.createWaveShaper(),
    mid = ctx.createBiquadFilter(),
    level = ctx.createGain()
  mono.channelCount = 1
  mono.channelCountMode = 'explicit'
  low.type = 'lowpass'
  low.frequency.value = 122
  shaper.curve = grit
  mid.type = 'bandpass'
  mid.frequency.value = 345
  mid.Q.value = 1.17
  level.gain.value = 0.295
  // Match the Web Audio compressor look-ahead in the dry path.
  const delay = ctx.createDelay()
  delay.delayTime.value = .006
  bus.connect(mono).connect(low).connect(shaper).connect(mid).connect(level).connect(delay).connect(out)
}

// Dip only the competing lower midrange for the contact, leaving bass and
// high-frequency dodge cues intact. A burst of missiles cannot pin it down.
export function carve42(desk, t, db) {
  const a = desk.body42?.gain
  if (!a || ((desk.carveEnd42 ?? -1) > t && db <= desk.carveDb42)) return
  if (a.cancelAndHoldAtTime) a.cancelAndHoldAtTime(t)
  else {
    const v = a.value
    a.cancelScheduledValues(t)
    a.setValueAtTime(v, t)
  }
  a.linearRampToValueAtTime(-db, t + 0.011)
  a.setValueAtTime(-db, t + 0.113)
  a.linearRampToValueAtTime(0, t + 0.56)
  desk.carveEnd42 = t + 0.86
  desk.carveDb42 = db
}
