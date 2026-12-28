import assert from 'node:assert/strict'
import { Color, MeshStandardMaterial, Mesh, Group } from 'three'
import { Flight, rollThreat } from '../src/sim.js'
import { rollSignal } from '../src/guide27.js'
import { beginTiming } from '../src/timing28.js'
import { updateAlerts29, glowAlert29, strike29 } from '../src/warning29.js'

const dt = 1 / 60
function craft() {
  const ship = new Group()
  const base = new Color(0x080a19)
  const mat = new MeshStandardMaterial({ emissive: base })
  ship.add(new Mesh(undefined, mat))
  return [ship, base, mat.emissive]
}
let alerts = 0
const tints = new Set()
for (let code = 0; code < 9; code++) {
  for (const hz of [30, 60, 120]) {
    const [ship, base, paint] = craft()
    const g = new Flight({ codes: [code], training: true, practice: true })
    beginTiming(g)
    const p = g.team[0]
    const times = []
    for (let i = 0; i < 30 * hz && g.phase === 'run'; i++) {
      updateAlerts29(g, 'play', null, 2, null, 1 / hz, () => times.push(rollThreat(g, p).contact))
      glowAlert29(ship, p, g, false)
      const cue = rollSignal(g, p)
      assert.equal(!paint.equals(base), !!cue?.warning)
      g.step(1 / hz, [{ roll: cue?.state === 'now' }])
    }
    assert.equal(g.evades, 8)
    assert.equal(times.length, 8)
    for (const t of times) assert(t >= 0.5 - 1 / hz - 1e-6 && t <= 0.500001)
    alerts += times.length
    assert(paint.equals(base))
    if (hz === 60) {
      g.phase = 'run'
      g.shots = []
      g.beams = []
      p.cool = p.perfect = p.roll = 0
      g.shoot({ x: 0, y: 0, z: 10.68 }, 0, 0, 20)
      updateAlerts29(g, 'play', null, 2, null, dt)
      glowAlert29(ship, p, g, true)
      tints.add(paint.getHexString())
    }
  }
}
assert.equal(tints.size, 3)

// Measure the actual first HP loss, not just the predictor's own timestamp.
for (const slow of [0, 0.2, 1])
  for (const speed of [12, 25, 46, 80]) {
    const g = new Flight({ codes: [0], cinema: false })
    const p = g.team[0]
    g.nextWave = Infinity
    p.grace = 0
    p.fire = 10
    g.slow = slow
    let start, lost
    g.shoot({ x: 0, y: 0, z: speed * 0.85 }, 0, 0, speed)
    for (let i = 0; i < 200; i++) {
      updateAlerts29(g, 'play', null, 2, null, dt, () => (start = i))
      g.step(dt)
      if (p.hp < p.max) {
        lost = i + 1
        break
      }
    }
    assert(Math.abs((lost - start) * dt - 0.5) <= dt)
  }

const g = new Flight({ codes: [0] })
const p = g.team[0]
p.grace = 0
// Fast projectiles and slow motion obey real seconds, including first contact.
for (const [speed, slow, z] of [
  [80, 0, 40.68],
  [20, 0.2, 7.96],
  [20, 1, 3.88],
]) {
  g.shots = []
  g.slow = slow
  g.shoot({ x: p.x, y: p.y, z }, p.x, p.y, speed)
  assert(Math.abs(rollThreat(g, p).contact - 0.5) < 1e-6)
  assert(rollSignal(g, p).warning)
}
g.slow = 0
g.shots = []
// An intentional graze can charge OD, but should not ask for a dodge.
g.shoot({ x: 0.72, y: 0, z: 9 }, 0.72, 0, 20)
assert(!rollSignal(g, p).warning)
g.shots = []
// Cross after ignition, between the old start/middle/end samples.
const beam = { type: 5, x: -2, y: 0, r: 0.4, life: 0.8, t: 0.34, sweep: 8, origin: [0, 0, 40] }
g.beams = [beam]
assert(Math.abs(rollThreat(g, p).eta - 0.5) < 1e-6)
assert(!rollThreat(g, p, true))
beam.t = -0.05
assert(rollThreat(g, p, true))
p.y = 1
assert.equal(rollThreat(g, p), undefined)
p.y = 0
beam.t = 0.34
beam.sweep = -8
assert.equal(rollThreat(g, p), undefined)
beam.sweep = 8
for (const key of ['cool', 'cloak', 'odT', 'grace']) {
  p[key] = 1
  assert(!rollSignal(g, p).warning)
  p[key] = 0
}
// Replacing LAN snapshots must not restart a sustained warning.
const duo = new Flight({ codes: [0, 6] })
for (const p of duo.team) {
  p.grace = p.x = p.y = 0
}
duo.shots = []
for (let i = 0; i < 16; i++) duo.shoot({ x: 0, y: 0, z: 10 }, 0, 0, 20)
const play = []
const warn = (_, p) => play.push(p.slot)
for (let i = 0; i < 80; i++) updateAlerts29(JSON.parse(JSON.stringify(duo)), 'play', null, 2, 1, dt, warn)
assert.deepEqual(play, [1])
updateAlerts29(duo, 'pause', null, 2, null, dt, warn)
updateAlerts29(duo, 'play', null, 2, null, dt, warn)
assert.deepEqual(play, [1, 0, 1])
const peaks = []
const env = {
  setValueAtTime() {},
  linearRampToValueAtTime(v) {
    peaks.push(v)
  },
  exponentialRampToValueAtTime() {},
}
const node = () => ({
  connect(next) {
    return next
  },
  gain: env,
  frequency: env,
  pan: {},
  start() {},
  stop() {},
})
const ctx = { currentTime: 5, createGain: node, createStereoPanner: node, createOscillator: node }
strike29(ctx, p, 0, {})
assert.equal(peaks.length, 0)
strike29(ctx, p, 2, {})
assert.equal(peaks.length, 4)
assert(peaks.every((v) => v > 0 && v < 0.2))
console.log(
  'PASS',
  alerts,
  'half-second hull/audio cues, 9 ships/3 rates, sweep, focus, 16-shot salvo, LAN replacement and mute',
)
