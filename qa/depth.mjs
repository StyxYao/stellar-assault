import { Flight, targets, approach, thrust } from '../src/sim.js'
import assert from 'node:assert/strict'
const tick = (g, n, inputs = []) => {
  for (let i = 0; i < n; i++) g.step(1 / 60, inputs)
}
let g = new Flight({ mode: 0 }),
  p = g.team[0]
g.nextWave = 100
tick(g, 1, [{ dash: true }])
tick(g, 23)
assert.equal(p.z, 9)
assert.ok(g.shots.some((o) => !o.hostile && o.z >= 10))
g.drop('power', 0, 0, 9.3)
tick(g, 1)
assert.equal(p.level, 2)
p.grace = 0
const incoming = (z) => ({ hostile: true, x: 0, y: 0, z, vx: 0, vy: 0, vz: -20, r: 0.38 })
const o = incoming(13)
assert.ok(Math.abs(approach(p, o).t - 0.2) < 0.01)
g.shots.push(o)
tick(g, 1, [{ roll: true }])
assert.equal(g.evades, 1)
assert.equal(p.reheat, 0)
tick(g, 100)
assert.equal(p.z, 0)
assert.equal(p.hp, p.max)
p.grace = 0
g.shots.push(incoming(0.9))
tick(g, 1)
assert.equal(p.hp, p.max - 1)
g.begin(0)
g.spawnBoss()
let b = g.boss
g.hit(b, 1e6)
assert.equal(b.hp, b.max)
b.z = 40
g.hit(b, b.hp * 0.3)
assert.equal(b.guard, 2)
const n = g.actors.filter((a) => a.node)
assert.equal(n.length, 2)
const hp = b.hp
g.hit(b, 100)
assert.equal(hp - b.hp, 24)
p.x = n[0].x
assert.equal(targets(g, p, 3)[0], n[0])
g.beams.push({ axis: 0, x: p.x, t: 0.9, life: 0.48 })
g.shots.push(incoming(6))
for (let a of n) g.hit(a, 100)
assert.equal(b.guard, 0)
assert.equal(b.stun, 2.7)
assert.equal(g.beams.length, 0)
assert.equal(g.shots.length, 0)
const before = b.hp
g.hit(b, 10)
assert.equal(before - b.hp, 14.5)
console.log('PASS thrust, pickups, moving collisions, defenses, timed counters, lock order and stun')
