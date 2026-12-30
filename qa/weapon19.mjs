import assert from 'node:assert/strict'
import { Flight, wingCount } from '../src/sim.js'
import { forceShieldMax } from '../src/arsenal.js'

const dt = 1 / 60
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' != ' + b)
function setup(code, weapon = 2, level = 5) {
  const events = []
  const g = new Flight({ codes: [code], calm: true }, k => events.push(k))
  g.entry = 0
  g.spawnTime = g.nextWave = Infinity
  const p = g.team[0]
  Object.assign(p, { weapon, level })
  const make = (x, y, z) => {
    const a = g.uidFor({ x, y, z, r: 0.8, hp: 500, max: 500, t: 0, dummy: true })
    g.actors.push(a)
    return a
  }
  const run = (frames, input = {}) => {
    for (let j = 0; j < frames; j++) g.updatePilot(p, input, dt)
  }
  return { g, p, make, run, events }
}

// All eight ranks add a distinct missile to the same row without multiplying damage.
for (let code = 0; code < 9; code++) {
  for (let level = 1; level <= 8; level++) {
    const { g, p, run, make } = setup(code, 3, level)
    const a = make(1, -0.8, 32)
    run(1)
    assert.equal(g.shots.length, 3 + level + wingCount(p))
    assert.equal(new Set(g.shots.map(o => o.x)).size, g.shots.length)
    assert.ok(g.shots.every(o => o.level === level && o.target === a && o.y === p.y && o.row === 0))
    const sum = g.shots.reduce((v, o) => v + o.damage, 0)
    p.fire = 99
    for (let i = 0; i < 38; i++) g.step(dt)
    near(500 - a.hp, sum)
    p.odT = 5
    p.fire = 0
    run(1)
    const phantom = p.type === 2
    assert.equal(g.shots.length, (phantom ? 3 : 11) + level + wingCount(p))
    assert.deepEqual([...new Set(g.shots.map(o => o.row))], phantom ? [0] : [0, 1])
    assert.ok(g.shots.every(o => o.od === !phantom))
  }
}

// With four wingmen and multiple valid locks, only the nearest ship starts the OD chain.
for (const code of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
  const { p, run, make } = setup(code)
  const c = make(4, 0, 24), b = make(0, 0, 22), a = make(1, 0, 18)
  const far = make(2, 0, 72), behind = make(0, 0, -1)
  p.odT = 4
  run(1)
  if (p.type === 2) {
    assert.equal(p.beam.od, false)
    assert.equal(p.odLinks, null)
    assert.equal(p.clones.filter(c => c.od).length, 5)
    continue
  }
  if (p.type === 1) assert.equal(p.lance19.targetId, a.id)
  else {
    assert.equal(p.beam.segments.length, 1 + wingCount(p))
    assert.equal(p.beam.segments.find(s => !s.wing).targetId, a.id)
    assert.equal(p.beam.od, true)
  }
  assert.deepEqual(p.odLinks.map(o => [o.hop, o.fromId, o.toId]), [[2, a.id, b.id], [3, b.id, c.id]])
  assert.ok(a.hp < 500)
  // A wing may hit one of the same targets directly. Only the main ray chains.
  const wingsOn = actor => p.beam?.segments.filter(s => s.wing && s.targetId === actor.id).length || 0
  const main = (500 - a.hp) / (1 + wingsOn(a) * .3)
  near(500 - b.hp, main * (.5 + wingsOn(b) * .3))
  near(500 - c.hp, main * (.25 + wingsOn(c) * .3))
  assert.equal(far.hp, 500)
  assert.equal(behind.hp, 500)
  p.odT = dt
  run(1)
  assert.equal(p.odLinks, null)
}
for (const code of [3, 4, 5]) {
  const { g, p, run, make, events } = setup(code)
  const ratio = forceShieldMax(p) / [60, 36, 69][code - 3]
  assert.ok(ratio > 0.58 && ratio < 0.62)
  Object.assign(p, { x: 3, y: -2, depth: 4, z: 4, charge: 1 })
  const aligned = [make(3, -2, 8), make(3, -2, 62)]
  const misses = [make(3, 2, 40), make(-2, -2, 40), make(3, -2, 4), make(3, -2, 101)]
  g.aegisRelease(p)
  const beam = p.lance19
  assert.deepEqual([beam.x, beam.y, beam.z, beam.tx, beam.ty, beam.tz], [3, -2, 5, 3, -2, 165])
  assert.ok(aligned.every(a => a.hp < 500))
  assert.ok(misses.every(a => a.hp === 500))
  run(26, { x: -1, y: 1 })
  assert.equal(p.lance19.x, 3)
  assert.notEqual(p.x, 3)
  run(1)
  assert.equal(p.lance19, null)
  run(1, { charge: true })
  for (let i=0; i<60 && p.charging; i++) run(1)
  assert.equal(events.filter(k => k === 'lance').length, 2)
  run(1, { charge: true })
  run(1)
  run(1, { charge: true })
  assert.equal(events.filter(k => k === 'lance').length, 2, 'quick double taps cannot bypass cooldown')
  assert.equal(p.chargeQueued, true)
  run(24)
  assert.equal(p.charging, true)
  run(1, { charge: true })
  assert.equal(p.charging, true, 'early release ignored during minimum charge')
  run(21)
  run(1, { charge: true })
  assert.equal(p.charging, false)
  assert.equal(events.filter(k => k === 'lance').length, 3)
  run(1)
  run(1, { charge: true })
  assert.equal(p.chargeQueued, true)
  run(26)
  assert.equal(p.charging, true)
  g.saveRally()
  g.phase = 'lost'
  g.retry()
  assert.equal(g.team[0].charging, false)
  assert.equal(g.team[0].lance19, null)
  assert.equal(g.team[0].chargeQueued, false)
}
for (const weapon of [0, 1, 2, 3]) {
  const { g, p, run, events } = setup(3, weapon)
  run(22, { charge: true })
  assert.ok(p.charging)
  run(1)
  assert.equal(events.filter(k => k === 'lance').length, 1)
  assert.ok(weapon === 2 ? !!p.lance19 : g.shots.some(o => o.weapon === weapon && o.charged))
  run(15)
  run(100, { charge: true })
  assert.equal(events.filter(k => k === 'lance').length, 2, 'holding does not retrigger')
}
for (const code of [6, 7, 8]) {
  const { g, p, run } = setup(code)
  g.useBomb(p)
  const count = p.clones.length
  p.odT = 5
  run(1)
  assert.equal(p.clones.length, count + 5)
  run(260)
  g.gainOd(p, 100)
  run(39)
  assert.ok(p.odT > 0)
  assert.equal(p.clones.length, count, 'OD extension must not perpetuate clones')
  run(180)
  assert.equal(p.clones.length, 0)
}
console.log('PASS 9 ships × 8 missile ranks, 3-hop damage, charge controls, 3D lane, shield and clone expiry')
