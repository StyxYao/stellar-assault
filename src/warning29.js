// Render-side edge detection keeps LAN replicas and the simulation deterministic.
// No queued timer can play a second alert after the pilot has left a trajectory.
import { reflect32 } from './plume32.js'
import { Color } from 'three'
import { rollSignal, warningColours } from './guide27.js'
import { master, unmask31 } from './score.js'

const channels = new WeakMap()
const guestChannel = {}
const skins = new WeakMap()
const cues = new WeakMap()
const accents = warningColours.map((c) => new Color(c))
const ice = new Color(0x70cfff)

// The short electronic pickup sweeps into the body of a glassy ping.
// The upper partials fade first, leaving one fine line of light under the roll.
export function strike29(ctx, p, volume, out, at) {
  if (!ctx || !volume || (ctx.state === 'suspended' && !ctx.startRendering)) return
  const t = at ?? ctx.currentTime
  const pan = ctx.createStereoPanner()
  pan.pan.value = Math.max(-0.55, Math.min(0.55, (p.x || 0) * 0.06))
  reflect32(ctx, pan, out || master(ctx), 0.48)
  const hz = [2480, 2280, 2660][p.type] ?? 2480
  for (const [ratio, level, hold, decay, end] of [
    [.48, .101, .014, .039, 1.55],
    [1, 0.18, 0.105, 0.47],
    [2.035, 0.041, 0.042, 0.22],
    [3.31, 0.017, 0.014, 0.089],
  ]) {
    if (hz * ratio > ctx.sampleRate * 0.45) continue
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    const peak = level * Math.min(1.3, volume * 0.5)
    osc.frequency.setValueAtTime(hz * ratio, t)
    if (end) osc.frequency.exponentialRampToValueAtTime(hz * end, t + .021)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(peak, t + 0.002)
    env.gain.exponentialRampToValueAtTime(peak * 0.19, t + hold)
    env.gain.exponentialRampToValueAtTime(peak * 0.00005, t + decay)
    osc.connect(env).connect(pan)
    osc.start(t)
    osc.stop(t + decay + 0.003)
  }
}

function incoming(g, p) {
  if (g.orbit || g.entry || g.shift25 || g.cross25 || g.opts?.range) return
  const s = rollSignal(g, p)
  if (!s?.warning) return
  return { contact: s.threat.contact, now: s.state === 'now' }
}

export function updateAlerts29(game, state, ctx, volume, localSlot, dt, play = strike29) {
  if (!game || state !== 'play') {
    if (localSlot === 1 && !game) channels.delete(guestChannel)
    return
  }
  // LAN hydration may replace the pilot objects. Latch by slot, not object.
  const source = localSlot === 1 ? guestChannel : game
  let slots = channels.get(source)
  if (!slots) channels.set(source, (slots = []))
  for (const p of game.team) {
    const cue = localSlot == null || p.slot === localSlot ? incoming(game, p) : undefined
    cues.set(p, { time: game.time, cue })
    const lane = (slots[p.slot] ??= { quiet: 1, lock: 0 })
    lane.lock = Math.max(0, lane.lock - dt)
    if (cue) {
      if (lane.quiet >= 0.1 && !lane.lock) {
        if (volume && ctx?.state === 'running') unmask31(ctx)
        play(ctx, p, volume)
        lane.lock = 0.52
      }
      lane.quiet = 0
    } else lane.quiet += dt
  }
}

// ghostShip gives each pilot private materials. Light the actual armour, not
// a screen rectangle. No material swaps, extra draw calls or shader recompiles.
export function glowAlert29(ship, p, game, calm) {
  const cached = cues.get(p)
  const cue = cached && cached.time === game.time ? cached.cue : incoming(game, p)
  let paint = skins.get(ship)
  if (!paint) {
    if (!cue) return
    const layers = []
    ship.traverse((o) => {
      if (!o.material || o.name==='gyro31') return
      for (const mat of Array.isArray(o.material) ? o.material : [o.material])
        if (mat.isMeshStandardMaterial && mat.emissive) layers.push([mat.emissive, mat.emissive.clone()])
    })
    skins.set(ship, (paint = { layers, active: false }))
  }
  if (!cue) {
    if (paint.active) for (const [colour, base] of paint.layers) colour.copy(base)
    paint.active = false
    return
  }
  paint.active = true
  const impact = Math.max(0, 0.5 - cue.contact)
  const amount = calm ? 0.34 : cue.now ? 0.61 : 0.24 + 0.61 * Math.exp(-impact * 11)
  const tint = cue.now ? ice : accents[p.type]
  for (const [colour, base] of paint.layers) colour.copy(tint).multiplyScalar(amount).add(base)
  return cue
}
