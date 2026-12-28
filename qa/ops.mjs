import assert from 'node:assert/strict'
import { Flight, approach } from '../src/sim.js'
import { introLength, progress, hunt, finishConvoy } from '../src/ops.js'
const run = (g, n, inputs = []) => {
  for (let i = 0; i < n; i++) g.step(1 / 60, inputs)
}
let g = new Flight({ cinema: true, codes: [0, 3] })
const p = g.team[0]
g.focus = 12
p.hp = 2
for (let i = 0; i < 2; i++) {
  g.drop('pod', p.x, p.y, 1)
  run(g, 1)
}
assert.equal(p.hp, 3)
assert.equal(g.task.done, true)
assert.equal(g.focus, 100)
const score = g.score
progress(g)
assert.equal(score, g.score)
g.retry()
assert.equal(g.task.value, 0)
g.begin(1)
for (let i = 0; i < 3; i++) {
  g.drop('ring', p.x, p.y, 1)
  run(g, 1)
}
assert.ok(g.task.done)
g.begin(2)
for (let j = 0; j < 9; j++) g.addWave()
for (let a of g.actors.filter((x) => x.marked)) g.hit(a, 100)
assert.ok(g.task.done)
g.begin(3)
for (let j = 0; j < 4; j++) hunt(g, { hunter: true, z: g.convoy.z, x: 0, y: 0 })
assert.equal(g.convoy, null)
assert.ok(g.task.failed)
g.begin(3)
finishConvoy(g)
assert.ok(g.task.done)
g.begin(4)
for (let j = 0; j < 2; j++) {
  const p = g.team[0]
  p.cool = 0
  g.shots.push({ hostile: true, x: p.x, y: p.y, z: 3, vx: 0, vy: 0, vz: -20, r: 0.32 })
  run(g, 1, [{ roll: true }])
}
assert.ok(g.task.done)
g.begin(0)
run(g, 60, [{ x: 1 }, { focus: true }])
assert.ok(g.slow > 0 && g.timer < 0.34 && g.team[0].x > 6)
const eta = approach({ x: 0, y: 0, z: 0, dash: 0 }, { x: 0, y: 0, z: 16, vz: -20, vx: 0, vy: 0 }, 1)
assert.ok(Math.abs(eta.t - 1.48) < 0.01)
g.spawnBoss()
const t = g.timer
run(g, Math.round(introLength * 60) - 1)
assert.ok(g.entry > 0)
assert.equal(g.timer, t)
run(g, 1)
assert.equal(g.entry, 0)
assert.equal(g.timer, t)
run(g, 1)
assert.ok(g.timer > t)
g.begin(0)
for (let i = 0; i < 3; i++) g.addWave()
run(g, 40)
assert.ok(g.actors.some((a) => a.flank && a.z > 10))
console.log('PASS objectives, payout, retry, convoy loss, shared focus, timing, entrance and flanking')
let triggers = 0
const duo = new Flight({ codes: [0, 3] }, (k) => {
  if (k === 'slow') triggers++
})
run(duo, 60, [{ focus: true }, { focus: true }])
assert.equal(triggers, 1)
assert.ok(duo.focus > 3 && duo.focus < 4)
console.log('PASS simultaneous input shares one resource')
