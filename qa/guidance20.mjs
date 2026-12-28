import assert from 'node:assert/strict'
import { Flight, targets } from '../src/sim.js'

const dt = 1 / 60
function rig(codes, weapon = 3, level = 8, od = false) {
  const g = new Flight({ codes, calm: true })
  g.nextWave = g.spawnTime = Infinity
  for (const p of g.team) Object.assign(p, { weapon, level, odT: od ? 5 : 0 })
  function spawn(x, y = 0, z = 43) {
    const a = g.uidFor({ x, y, z, r: 0.79, hp: 5000, max: 5000, dummy: true, t: 0 })
    g.actors.push(a)
    return a
  }
  const frames = n => { for (let j = 0; j < n; j++) g.step(dt) }
  return { g, spawn, p: g.team[0], frames }
}
function cadence(code, od, weapon, rapid = false, clone = false) {
  const { g, p } = rig([code], weapon, 8, od)
  if (rapid) p.rapid = 5
  if (clone) g.phantomClones(p, 1)
  let salvo = null, first = 0
  for (let i = 0; i < 100; i++) {
    g.updatePilot(p, {}, dt)
    const rack = g.shots.filter(o => !!o.clone === clone)
    if (rack.length) {
      if (salvo) return { ticks: i - first, dps: salvo * 60 / (i - first) }
      first = i
      salvo = rack.reduce((n, o) => n + o.damage, 0)
    }
    g.shots = []
  }
  throw Error('No second volley')
}
for (let code = 0; code < 9; code++) {
  const aegis = code >= 3 && code < 6
  const normal = cadence(code, false, 0), missile = cadence(code, false, 3), od = cadence(code, true, 3)
  assert.equal(missile.ticks, aegis ? 26 : 24)
  assert.equal(od.ticks, aegis ? 40 : 13)
  assert.equal(cadence(code, false, 3, true).ticks, aegis ? 16 : 15)
  if (code >= 6) assert.equal(cadence(code, false, 3, false, true).ticks, 39)
  const ratio = missile.dps / normal.dps
  const aux = code < 3 ? 4 * .30 : 0
  const expected = 2.12 * normal.ticks / missile.ticks * (1+aux/11) / (1+aux/(5+code))
  assert.ok(Math.abs(ratio - expected)<1e-6, [code, ratio, expected].join(' '))
  console.log('ship', code, 'ticks', missile.ticks, 'OD ticks', od.ticks, 'missile/gun DPS', ratio.toFixed(3))
  for (const overdrive of [false, true]) {
    for (let level = 1; level <= 8; level++) {
      const { g, spawn, frames } = rig([code], 3, level, overdrive)
      const count = level + (overdrive && code < 6 ? 11 : 3)
      for (let j = 0; j < count; j++) spawn((j - (count - 1) / 2) * 0.95)
      frames(1)
      assert.equal(new Set(g.shots.map(o => o.target?.id)).size, count)
      assert.ok(g.shots.every(o => o.target?.hp > 0))
      for (const p of g.team) p.fire = p.odShotT = 5
      // Isolate this salvo so clone shots or second racks can't hide a miss.
      const rack = g.shots.slice()
      g.team[0].clones = []
      frames(45)
      assert.ok(rack.every(o => o.dead), 'all assigned missiles hit')
    }
    const { g, spawn, frames, p } = rig([code], 1, 8, overdrive)
    const a = spawn(0.75, 0, 46)
    frames(1)
    const fan = g.shots.filter(o => !o.wing)
    assert.ok(fan.length > 1 && fan.every(o => o.weapon === 1 && !o.target))
    const width = () => Math.max(...fan.map(o => o.x)) - Math.min(...fan.map(o => o.x))
    const start = width()
    a.x = -6
    frames(20)
    assert.ok(width() > start + 1, 'pellets keep diverging after a target moves')
    assert.ok(!targets(g, p).includes(a))
  }
}
{
  const { g, spawn, frames } = rig([0, 8], 3, 1)
  for (let j = 0; j < 8; j++) spawn(j * 2 - 7)
  frames(1)
  assert.equal(new Set(g.shots.map(o => o.target.id)).size, 8, 'distinct co-op assignments')
  for (const o of g.shots) o.target.hp = 0
  const next = [spawn(-4), spawn(-1), spawn(2), spawn(5)]
  frames(11)
  for (const a of next) assert.equal(g.shots.filter(o => o.target === a).length, 2)
}
{
  const { g, spawn, frames, p } = rig([8])
  frames(1)
  assert.ok(g.shots.every(o => !o.target))
  spawn(0, 0, -1)
  spawn(0, 0, 64).big = true
  Object.assign(spawn(0), { fractal: true, guard: 2 })
  for (let j = 0; j < 6; j++) spawn(j * 2 - 5)
  frames(9)
  assert.equal(new Set(g.shots.map(o => o.target.id)).size, 6)
  assert.ok(g.shots.every(o => o.target.z > o.z && !o.target.guard && !o.target.big))
  g.phantomClones(p, 1)
  g.shots = []
  g.fireClone(p, p.clones[0])
  assert.equal(new Set(g.shots.map(o => o.target.id)).size, 6)
}
{
  const { g, p, spawn } = rig([0])
  const near = spawn(1.2)
  const offAxis = spawn(1.95)
  const wide = spawn(-7)
  for (const mode of [0, 1, 2]) assert.deepEqual(targets(g, p, mode), [])
  assert.deepEqual(targets(g, p), [near, offAxis, wide])
}
console.log('PASS Alpha 20 rack cadence, split locks, reacquisition, co-op, clones and fan divergence')

// Two staggered flights approach while slipping laterally. Record direct
// hits only; nearby splash must not count as a successful intercept.
let hits = 0
for (let code = 0; code < 9; code++) {
  for (let j = 0; j < 16; j++) {
    const { g, p, frames, spawn } = rig([code])
    const phase = j * Math.PI / 8
    for (let k = -5; k <= 5; k++) spawn(k * 1.45, k % 2 === 0 ? 2 : -2, 41 + Math.abs(k)).r = 0.68
    const direct = new Set()
    const hit = g.hit.bind(g)
    g.hit = (a, d, o) => {
      if (o.damage === d) {
        assert.equal(a, o.target)
        direct.add(a.id)
      }
      hit(a, d, o)
    }
    frames(1)
    p.fire = 10
    for (let t = 1; t < 60; t++) {
      g.actors.forEach((a, k) => {
        a.x = (k - 5) * 1.45 + 0.8 * Math.sin(phase + 3 * t * dt)
        a.y = (k % 2 ? 2 : -2) + 0.8 * Math.sin(phase - 4 * t * dt)
        a.z -= 0.22
      })
      frames(1)
    }
    assert.equal(direct.size, 11)
    hits += direct.size
  }
}
console.log('PASS distinct moving-target hits:', hits, 'in 144 single salvos')
