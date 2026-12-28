import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { assemble, incoming, driveFractal, flyEchoes } from '../src/encounters.js'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera, Vector3 } from 'three'
import { rosette, adjust, releaseOrigin, firingPlane } from '../src/rosette.js'
const raw = readFileSync('art/lock28.bin')
assert.equal(raw.length, 1232 * 24)
for (let i = 6; i < raw.length; i += 8) assert.ok(raw.readInt16LE(i) >= 0 && raw.readInt16LE(i) <= 3)
for (let i = 0; i < 5; i++) {
  const events = []
  const g = new Flight({ stage: 4, codes: [0, 3] }, (key, o) => {
    if (key === 'echo') events.push(o.index)
  })
  assemble(g, true)
  const b = g.boss
  b.cycle = i
  b.beam = 0.48
  const a = g.actors[i + 1]
  assert.equal(incoming(g, b), i)
  const camera = new PerspectiveCamera(62, 390 / 844, 0.1, 500)
  camera.position.set(7, 4, 18)
  camera.lookAt(0, 0, -37)
  rosette(camera, g)
  const f = 1 + 0.023 * a.z
  const start = adjust(new Vector3(a.x * f, a.y * f, -a.z), i)
  assert.ok(start.distanceTo(firingPlane(new Vector3(a.x * f, a.y * f, -a.z))) < 1e-6)
  g.hit(a, 1)
  assert.equal(b.beam, 0.48)
  g.hit(a, 1e6)
  assert.equal(b.cycle, i + 1)
  assert.equal(b.beam, 3.65)
  assert.equal(b.guard, 4)
  assert.equal(b.cutEcho28, i)
  assert.equal(g.allies[0].bank, 0)
  assert.ok(start.distanceTo(releaseOrigin(new Vector3(), g.allies[0], camera)) < 1e-6)
  for (let k = 0; k < 40; k++) driveFractal(g, b, 1 / 60)
  assert.equal(events.length, 0)
  const next = incoming(g, b)
  for (let k = 0; k < 185; k++) driveFractal(g, b, 1 / 60)
  assert.deepEqual(events, [next])
  for (const node of g.actors.slice(1)) g.hit(node, 1e6)
  assert.equal(b.guard, 0)
  assert.equal(b.stun, 2.7)
  assert.equal(g.allies.length, 5)
  flyEchoes(g, 1 / 60)
  for (const a of g.allies) assert.ok(Number.isFinite(a.bank))
  const rate = [30, 60, 120, 48, 75][i]
  for (let frame = 1; frame <= 3 * rate; frame++) {
    b.stun = Math.max(0, 2.7 - frame / rate)
    flyEchoes(g, 1 / rate)
  }
  const salvo = g.shots.filter((o) => o.salvo28)
  assert.equal(salvo.length, 5)
  for (const o of salvo) {
    const dt = (b.z - o.z) / o.vz
    assert.ok(Math.hypot(o.x + dt * o.vx - b.x, o.y + dt * o.vy - b.y) < 1e-5)
  }
  b.hp = 2
  g.hit(b, 100, salvo[0])
  assert.equal(b.hp, 1)
}
for (const [beam, index] of [
  [2, 0],
  [0.72, 2],
  [1.55, 0],
]) {
  const g = new Flight({ stage: 4 })
  assemble(g, true)
  g.boss.beam = beam
  g.hit(g.actors[index + 1], 1e6)
  assert.equal(g.boss.beam, beam)
  assert.equal(g.boss.cycle, 0)
}
console.log('Five charge interrupts, same launch points, next casts and last release OK')
