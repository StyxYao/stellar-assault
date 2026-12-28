// A short deterministic turbulence loop. Overlap its ends before filtering
// to avoid periodically resetting the filter poles or clicking on a wrap.
function makeWind(ctx, out) {
  const rate = ctx.sampleRate,
    n = Math.round(rate * 2.36),
    fade = Math.round(rate * 0.09)
  const buffer = ctx.createBuffer(2, n, rate)
  let seed = 334291
  for (let ch = 0; ch < 2; ch++) {
    const a = buffer.getChannelData(ch)
    for (let j = 0; j < n + fade; j++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const v = seed / 2147483648 - 1
      if (j < n) a[j] = v
      else {
        const k = j - n,
          theta = ((k / fade) * Math.PI) / 2
        a[k] = v * Math.cos(theta) + a[k] * Math.sin(theta)
      }
    }
  }
  const src = ctx.createBufferSource(),
    low = ctx.createBiquadFilter(),
    high = ctx.createBiquadFilter()
  const pan = ctx.createStereoPanner(),
    gain = ctx.createGain()
  src.buffer = buffer
  src.loop = true
  high.type = 'highpass'
  high.frequency.value = 90
  high.Q.value = -3
  low.type = 'lowpass'
  low.frequency.value = 300
  low.Q.value = -3
  gain.gain.value = 0
  src.connect(high).connect(low).connect(pan).connect(gain).connect(out)
  src.start()
  return { src, low, pan, gain }
}
export function airflow33(ctx, desk, pilot, route, volume, t) {
  const gas =
    route?.active && pilot && volume
      ? Math.min(
          1,
          0.71 * route.sprint +
            0.46 * Math.abs(route.yaw) +
            0.29 * Math.abs(route.rise) +
            0.18 * route.split +
            (pilot.dash > 0.85 ? 0.44 : 0),
        )
      : 0
  if (!gas && !desk.wind33) return
  const { src, low, pan, gain } = (desk.wind33 ??= makeWind(ctx, desk.dry))
  const stereo = gas ? Math.max(-0.62, Math.min(0.62, route.yaw * 1.6 + 0.012 * pilot.vx)) : 0
  const soft = pilot?.perfect > 0 ? 0.32 : 1
  src.playbackRate.setTargetAtTime(0.73 + gas * 0.49, t, 0.21)
  low.frequency.setTargetAtTime(320 + gas * 970, t, 0.125)
  pan.pan.setTargetAtTime(stereo, t, 0.14)
  // A fixed low-pass band passes less sampled white noise at higher rates.
  const balance = Math.min(1.5, Math.sqrt(ctx.sampleRate / 32000))
  gain.gain.setTargetAtTime(gas * volume * 0.071 * balance * soft, t, gas ? 0.097 : 0.032)
}
