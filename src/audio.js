// Stereo position and distance attenuation for impacts. All voices use one reusable noise buffer.
import { effects, master } from './score.js'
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
  effects(ctx, k, obj, volume, at)
  if (k === 'explode' || k === 'impact') return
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
    perfect: [0.62, 6200, 490, 0.15],
    boss: [1.7, 90, 1050, 0.3],
    miniWarn: [1.45, 150, 900, 0.32],
    miniDown: [1.1, 1700, 100, 0.42],
    miniRage: [0.86, 300, 1300, 0.26],
    lance: [0.58, 5800, 330, 0.34],
    skill: [0.88, 110, 2970, 0.3],
    bomb: [0.8, 120, 2600, 0.38],
    force: [0.72, 900, 1500, 0.26],
    phase: [0.86, 240, 1800, 0.26],
    pulse: [0.88, 110, 2970, 0.3],
    shieldBreak: [0.68, 800, 120, 0.42],
    shieldRestore: [0.56, 1500, 300, 0.2],
    clone: [0.2, 2600, 500, 0.1],
    cloneDown: [0.3, 900, 180, 0.18],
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
