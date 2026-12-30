// Use the project's pre-rendered plate, rupture, pressure and tide recordings.
// A short pitch envelope follows source motion; early reflections are offset
// in the opposite ear, the existing stereo impulse supplies the diffuse tail.
import { sceneAudio42 } from './sceneAudio42.js'
import { backwards } from './passage36.js'
import { carve42, translate42 } from './mix42.js'
import { prepareDetonation } from './detonation.js'
import { reflect32 } from './plume32.js'
const clipPan = (x) => Math.min(0.83, Math.max(-0.83, x))

export function stopScene42(desk, t) {
  if (!desk.scene42) return
  desk.scene42.gain.setTargetAtTime(0, t, 0.012)
  desk.scene42 = null
}
export function soundstage41(ctx, desk, k, o, v, t) {
  if (!v) return
  const state = (desk.sonic41 ??= { hits: [-1, -1, -1], last: -1, seq: 0 })
  const missile = k === 'salvoImpact'
  const vector = k === 'bomb'
  const repaired = k === 'force' && o.repaired
  const scene = k === 'spectacle41'
  const stage = scene ? Math.max(0, Math.min(4, o.index | 0)) : 0
  const x = clipPan((o.x || 0) * 0.12)
  if (missile) {
    // One rack may converge in a single frame. Retain distinct left/right hits
    // but do not stack a dozen identical impulses on the same hull.
    const slot = x < -0.22 ? 0 : x > 0.22 ? 2 : 1
    if (t - state.hits[slot] < 0.059) return
    state.hits[slot] = t
  } else if (!scene && k !== 'force') {
    if (t - state.last < 0.056 && state.kind === k) return
    state.last = t
    state.kind = k
  }
  const hit = state.seq++ % 3
  const depth = 1 / (1 + Math.min(70, Math.max(0, o.z || 0)) * 0.0105)
  const bus = ctx.createGain()
  bus.gain.value = v * 0.42 * (missile ? depth : 1)
  if (missile) {
    state.rack = 1 + (state.rack || 0) * Math.exp(-Math.max(0, t - (state.rackAt ?? t)) / 0.145)
    state.rackAt = t
    bus.gain.value /= Math.sqrt(state.rack)
  }
  if (scene) {
    if (o.kind === 'charge') stopScene42(desk, t)
    if (!desk.scene42) {
      desk.scene42 = ctx.createGain()
      reflect32(ctx, desk.scene42, desk.dry, [0.29, 0.44, 0.32, 0.24, 0.15][stage])
      translate42(ctx, desk.scene42, desk.trim)
    }
    bus.connect(desk.scene42)
    if (stage === 4 ? o.kind === 'fall' : o.kind === 'burst') carve42(desk, t, 4.2)
  } else {
    reflect32(ctx, bus, desk.dry, missile ? 0.1 : vector ? 0.33 : 0.46)
    if (!missile && k !== 'force') translate42(ctx, bus, desk.trim)
    carve42(desk, t, missile ? 1.4 : vector ? 4.2 : 2.5)
  }
  function layer(name, delay, duration, gain, start, end, from, to, cutoff, rise = 0.002) {
    const clip =
      name === 'wave'
        ? prepareDetonation(ctx).clip
        : name === 'rewind'
          ? backwards(ctx, desk)
          : desk.clips[name]
    if (!clip) return
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      a = ctx.createGain(),
      p = ctx.createStereoPanner()
    const at = t + delay
    const length = Math.min(duration, clip.duration / Math.max(start, end))
    if (!(length > 0.004)) return
    const finish = at + length
    s.buffer = clip
    s.playbackRate.setValueAtTime(start, at)
    s.playbackRate.exponentialRampToValueAtTime(end, at + length * 0.76)
    p.pan.setValueAtTime(clipPan(from), at)
    p.pan.linearRampToValueAtTime(clipPan(to), finish)
    f.type = 'lowpass'
    f.Q.value = -2
    f.frequency.setValueAtTime(cutoff, at)
    f.frequency.exponentialRampToValueAtTime(Math.max(145, cutoff * 0.21), finish)
    a.gain.setValueAtTime(0, at)
    a.gain.linearRampToValueAtTime(gain, at + Math.min(length * 0.38, rise))
    a.gain.setValueAtTime(gain, at + length * 0.48)
    a.gain.linearRampToValueAtTime(0, finish)
    s.connect(f).connect(p).connect(a).connect(bus)
    const offset =
      name === 'draw' || name === 'rewind' ? Math.max(0, clip.duration - (length * (start + end)) / 2) : 0
    s.start(at, offset)
    s.stop(finish + 0.002)
  }
  if (missile) {
    layer('shear' + hit, 0, 0.18, 0.31, 1.7, 1.06, x, x * 0.7, 6200)
    layer('wave', 0, 0.41, 0.32, 1.81 + 0.067 * hit, 1.28, x, 0.5 * x, 2820)
    layer('body2' + hit, 0.062, 0.46, 0.19, 1.12, 0.72, x, -x, 1140)
    return
  }
  if (vector) {
    // Main pressure is carried by detonate(). Add two flanking detonations
    // and a late return from the far wall rather than duplicating its bass.
    for (const side of [-1, 1]) {
      layer('shear' + (side + 1), 0.06 + 0.012 * side, 0.42, 0.27, 1.42, 0.62, 0.1 * side, 0.8 * side, 6500)
      layer('plate1', 0.19 + 0.041 * side, 0.52, 0.26, 0.94, 0.61, 0.79 * side, 0.3 * side, 1930)
    }
    layer('wave', 0.401, 1.98, 0.18, 0.72, 0.45, -0.26, 0.18, 734)
    return
  }
  if (k === 'force') {
    layer('body30', 0, 0.55, 0.38, repaired ? 0.65 : 1.1, repaired ? 1.32 : 1.71, x, 0, 2650)
    layer(repaired ? 'plate2' : 'shear0', 0.045, 0.34, 0.34, 0.91, 1.3, x, -x, 3900)
    layer('depth', 0.063, 0.97, 0.28, 1.3, 0.77, -x, x, 850)
    return
  }
  if (scene) {
    if (stage===1 && o.kind==='burst') layer('tear44',0,2.21,.51,1.02,.78,.21,-.38,5400)
    if (stage===4 && o.kind==='charge') layer('spool44',.84,1.2,.44,1,.89,-.3,.27,6700)
    return sceneAudio42(stage, o.kind, layer)
  }
  const side = x || -0.57
  layer('wave', 0, 1.79, 0.39, 0.78, 0.57, side * 0.6, 0, 3860)
  layer('shear0', 0.026, 0.51, 0.42, 1.17, 0.58, side, -side, 5600)
  layer('body20', 0.171, 0.93, 0.38, 0.82, 0.47, -side, side, 1380)
  layer('wave', 0.482, 2.28, 0.23, 0.68, 0.43, -side * 0.31, 0, 746)
}
