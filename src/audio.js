// Stereo position and distance attenuation for impacts. All voices use one reusable noise buffer.
import { reflect32 } from './plume32.js'
import { detonate } from './detonation.js'
import { effects, master, missileLaunch } from './score.js'
const buffers = new WeakMap()
function noise(ctx) {
  if (buffers.has(ctx)) return buffers.get(ctx)
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    a = buf.getChannelData(0)
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
  buffers.set(ctx, buf)
  return buf
}
export function synth(ctx, k, obj, volume, at = ctx?.currentTime) {
  if (!volume || !ctx) return
  // A perfect evade emits both events for gameplay, but gets only one voice.
  if (k === 'roll' && obj.perfect > 0) return
  if (k === 'perfect') return swoosh31(ctx, obj.dir, volume, at, master(ctx), noise(ctx))
  // Five Phantom doubles leave as one event. Do not add the generic OD tail.
  if (k === 'odEnd' && obj.type === 2) return
  if (k === 'bomb') {
    effects(ctx, k, obj, volume, at)
    return detonate(ctx, obj, volume, at, master(ctx))
  }
  // One launch per volley. Skip both the generic plate and the synthetic shot.
  if (k === 'shot' && obj.weapon === 3) return missileLaunch(ctx, volume, at)
  effects(ctx, k, obj, volume, at)
  if (k === 'explode' || k === 'impact' || (k==='force' && obj.repaired !== undefined)) return
  const pan = Math.min(0.84, Math.max(-0.84, (obj.x || 0) * 0.103)),
    z = obj.z || 0
  const timbres = {
    crack: [0.28, 3300, 150, 0.145],
    overdrive: [0.52, 156, 4300, 0.21],
    shieldHit: [0.33, 2200, 740, 0.26],
    flank: [1.34, 4300, 112, 0.17],
    slow: [1.34, 3500, 50, 0.31],
    reward: [0.65, 170, 2450, 0.18],
    intercept: [0.4, 1500, 90, 0.42],
    explosion: [0.52, 2400, 125, 0.17],
    cascade: [1.87, 4600, 66, 0.93],
    shot: [0.098, 1550, 350, 0.066],
    dash: [0.82, 150, 2300, 0.24],
    roll: [0.47, 1900, 140, 0.22],
    boss: [1.7, 90, 1050, 0.3],
    miniWarn: [1.45, 150, 900, 0.32],
    miniDown: [1.1, 1700, 100, 0.42],
    miniRage: [0.86, 300, 1300, 0.26],
    lance: [0.58, 5800, 330, 0.34],
    skill: [0.88, 110, 2970, 0.3],
    force: [0.72, 900, 1500, 0.26],
    phase: [0.86, 240, 1800, 0.26],
    pulse: [0.88, 110, 2970, 0.3],
    shieldBreak: [0.68, 800, 120, 0.42],
    shieldRestore: [0.56, 1500, 300, 0.2],
    clone: [0.2, 2600, 500, 0.1],
    odEnd: [0.4, 320, 80, 0.16],
    break: [1.02, 6500, 89, 0.53],
  }
  if (k === 'explode' && !obj.big && obj.silentTail) return
  const sample = timbres[k === 'explode' ? (obj.big ? 'cascade' : 'explosion') : k]
  if (!sample) return
  const [duration, high, low, level] = sample
  const src = ctx.createBufferSource(),
    env = ctx.createGain(),
    filter = ctx.createBiquadFilter(),
    stereo = ctx.createStereoPanner()
  src.buffer = noise(ctx)
  filter.type = k === 'roll' || k === 'dash' ? 'bandpass' : 'lowpass'
  filter.frequency.setValueAtTime(high, at)
  filter.frequency.exponentialRampToValueAtTime(low, at + duration)
  stereo.pan.setValueAtTime(pan, at)
  if (k === 'roll') stereo.pan.linearRampToValueAtTime(obj.dir * 0.82, at + duration)
  env.gain.setValueAtTime(0.0001, at)
  env.gain.exponentialRampToValueAtTime(
    (0.5 * volume * level) / (1 + z * 0.014),
    at + duration * (k === 'dash' ? 0.36 : 0.034),
  )
  env.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  src.connect(filter)
  filter.connect(env)
  env.connect(stereo)
  stereo.connect(master(ctx))
  src.start(at, Math.random() * 0.07)
  src.stop(at + duration)
}

// Run the leading edge and the lower wake through one fast stereo pass.
export function swoosh31(ctx, dir, volume, at, out, buffer) {
  if (!volume) return
  const pan = ctx.createStereoPanner()
  const side = dir < 0 ? -1 : 1
  pan.pan.setValueAtTime(-0.67 * side, at)
  pan.pan.linearRampToValueAtTime(0.78 * side, at + 0.043)
  pan.pan.linearRampToValueAtTime(0.22 * side, at + 0.37)
  reflect32(ctx, pan, out, 0.49)
  // Split air and recoil first. Let the wake cross the listener before the
  // high, rising overtone signals that counterfire is charged.
  for (const [delay, from, to, peak, attack, glide, tail] of [
    [0, 5180, 710, .08, .001, .025, .049],
    [.009, 186, 49, .16, .009, .078, .195],
    [.11, 940, 3280, .079, .003, .036, .074],
    [.122, 1220, 1730, .068, .023, .071, .38],
    [.133, 2480, 3470, .036, .016, .061, .23],
  ]) {
    const osc = ctx.createOscillator(), gain = ctx.createGain()
    const t = at + delay
    osc.frequency.setValueAtTime(from, t)
    osc.frequency.exponentialRampToValueAtTime(to, t + glide)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(peak * Math.min(1.3, volume * .5), t + attack)
    gain.gain.exponentialRampToValueAtTime(.000001 * volume, t + tail)
    osc.connect(gain).connect(pan)
    osc.start(t)
    osc.stop(t + tail)
  }
  const src = ctx.createBufferSource()
  src.buffer = buffer
  for (const [start, mid, end, q, rise, level, body, tail] of [
    [6200, 1780, 740, 1.72, 0.003, 0.45, 0.058, 0.269],
    [1450, 640, 210, 1.36, 0.018, 0.58, 0.101, 0.405],
    // Pressure behind the pass, followed by the upper edge of the slipstream.
    [410, 230, 96, 1.73, 0.032, 0.56, 0.15, 0.484],
    [2800, 1910, 660, 2.6, 0.05, 0.105, 0.19, 0.54],
  ]) {
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = q
    band.frequency.setValueAtTime(Math.min(ctx.sampleRate * 0.45, start), at)
    band.frequency.exponentialRampToValueAtTime(mid, at + 0.055)
    band.frequency.exponentialRampToValueAtTime(end, at + tail)
    const env = ctx.createGain()
    const peak = level * Math.min(1.3, volume * 0.5)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(peak, at + rise)
    env.gain.exponentialRampToValueAtTime(peak * 0.35, at + body)
    env.gain.exponentialRampToValueAtTime(peak * 0.00001, at + tail)
    env.gain.linearRampToValueAtTime(0, at + tail + 0.002)
    src.connect(band).connect(env).connect(pan)
  }
  src.start(at, Math.random() * 0.07)
  src.stop(at + 0.545)
}
