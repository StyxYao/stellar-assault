import assert from 'node:assert/strict'
import { Flight, approach } from '../src/sim.js'
import { danger, distance, pose, forecast, assemble } from '../src/encounters.js'
const run = (g, n, i = {}) => {
  for (let j = 0; j < n; j++) g.step(1 / 60, [{ ...i }])
}
for (let code = 0; code < 9; code++) {
  const g = new Flight({ codes: [code], training: true, practice: true }),
    p = g.team[0]
  run(g, 240)
  assert.equal(g.lesson.step, 0)
  run(g, 90, { x: 1 })
  const a = g.actors[0]
  run(g, 212, { tx: a.x, ty: a.y })
  assert.equal(g.lesson.step, 2)
  for (const k of ['roll', 'dash', 'focus', 'bomb']) {
    run(g, 1, { [k]: true })
    run(g, k === 'focus' ? 150 : 100)
  }
  assert.equal(g.phase, 'trained')
  assert.equal(p.hp, p.max)
}
console.log('PASS 9 interactive tutorial runs')
for (let type = 0; type < 5; type++) {
  const g = new Flight({ stage: type }),
    p = g.team[0]
  g.traces[0] = Array.from({ length: 7 }, (_, i) => ({ x: i, y: i / 2 }))
  danger(g, type, p)
  assert.equal(g.beams.length, [1, 1, 3, 1, 3][type])
  const b = g.beams[type === 2 ? 1 : 0]
  assert.ok(forecast(b, p))
  assert.ok(distance(b, { x: 7, y: 3 }, 0) > 0)
  if (type === 3) assert.ok(distance(b, { x: b.x, y: b.y }, 0) > 0)
  p.grace = 0
  b.t = 0.01
  run(g, 1)
  assert.equal(p.hp, p.max - 1)
  p.grace = 0
  b.t = 0.2
  run(g, 1, { roll: true })
  assert.equal(g.evades, 1)
  if (type === 4) assert.notEqual(g.beams[0].x, g.beams[2].x)
}
console.log('PASS map hits, safe spaces, near miss timing and trace history')
const g = new Flight({ cinema: true, stage: 4 }),
  p = g.team[0]
run(g, 70, { trim: 1 })
assert.equal(p.z, 6)
run(g, 1, { dash: true })
run(g, 110)
assert.equal(p.z, 6)
assert.equal(approach(p, { x: 0, y: 0, z: 14, vx: 0, vy: 0, vz: -20 }).t, 0.4)
g.spawnBoss()
g.entry = 0
g.boss.z = 34
g.hit(g.boss, 1e6)
assert.equal(g.phase, 'rift')
run(g, 300)
assert.equal(g.phase, 'rift')
run(g, 302)
assert.ok(g.boss.crystal)
assert.equal(g.boss.guard, 0)
g.hit(g.boss, 1e6)
assert.ok(g.merging)
assert.equal(g.phase, 'rift')
run(g, 602)
assert.equal(g.boss.guard, 5)
g.hit(g.boss, 1e5)
assert.equal(g.boss.hp, g.boss.max)
const initial = g.score
g.hit(g.actors[1], 1e5)
assert.equal(g.boss.guard, 4)
g.team[0].spare37 = false; g.team[0].hp = 1
g.team[0].grace = 0
g.hurt(g.team[0])
assert.equal(g.phase, 'lost')
g.retry()
assert.equal(g.score, initial)
assert.equal(g.boss.guard, 5)
for (const a of g.actors.filter((a) => a.node)) g.hit(a, 1e5)
assert.equal(g.boss.guard, 0)
assert.equal(g.allies.length, 5)
assert.equal(new Set(g.allies.map((p) => p.code)).size, 5)
g.team[0].fire = 200
run(g, 150)
assert.ok(g.boss.hp < g.boss.max)
g.boss.hp = 1
run(g, 40)
assert.equal(g.boss.hp, 1)
g.hit(g.boss, 1e5)
run(g, 140)
assert.equal(g.phase, 'won')
assert.equal(g.medals.length, 1)
for (const difficulty of [0, 1, 2]) {
  const a = new Flight({ codes: [0, 1], difficulty, stage: 4 })
  assemble(a, true)
  a.step(1 / 60, [{ bomb: true }, { bomb: true }])
  assert.equal(a.boss.guard, 5)
}
console.log('PASS depth hold, time rupture, shield, no duplicated points on retry and ending')
