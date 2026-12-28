import { crystal34 } from '../src/crystal34.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Flight } from '../src/sim.js'
import { strikeBank } from '../src/strike27.js'
import { iris27 } from '../src/iris27.js'
for (let stage = 0; stage < 5; stage++) {
  const hits = []
  const g = new Flight({ stage, cinema: true }, (k, o) => {
    if (k === 'impact') hits.push(o)
  })
  g.spawnBoss()
  g.entry = 0
  const a = g.boss
  a.z = 36
  assert.ok(a.r > 2.6)
  for (let i = 0; i < 42; i++) {
    g.timer = i / 120
    g.hit(a, 1, { x: 2.45, y: 0, z: 36, weapon: 0 })
  }
  assert.equal(a.max - a.hp, 42)
  assert.equal(hits.length, 6)
  assert.ok(hits.every((o) => o.x === 2.45 && o.big))
  g.shift25 = 1
  g.hit(a, 50000)
  assert.equal(a.max - a.hp, 42)
}
const world = new T.Scene(),
  bank = strikeBank(world)
bank.impact({ x: 2.45, y: 1, z: 36 }, 1.828)
bank.tick(0, false)
const mesh = world.children[0],
  m = new T.Matrix4()
mesh.getMatrixAt(0, m)
assert.ok(mesh.visible)
assert.ok(Math.abs(m.elements[12] - 2.45 * 1.828) < 1e-5)
bank.tick(0.18, false)
assert.ok(mesh.visible)
bank.tick(0.07, false)
assert.ok(!mesh.visible)
bank.impact({ x: 0, y: 0, z: 32, ion: true }, 1)
bank.tick(0.01, true)
assert.ok(!mesh.visible)
globalThis.ASSETS = {
  corona29: 'data:application/octet-stream;base64,' + readFileSync('art/corona29.bin').toString('base64'),
}
const iris = iris27()
assert.equal(iris.geometry.attributes.position.count, 532 * 3)
// Rays through the old bored pivot must hit metal across the whole opening.
const blade = new T.Mesh(iris.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
for (const dx of [-.2, 0, .2]) for (const dy of [-.2, 0, .2]) {
  const ray = new T.Raycaster(new T.Vector3(2.88 + dx, dy, 2), new T.Vector3(0, 0, -1))
  assert.ok(ray.intersectObject(blade).length > 0)
}
// The crystal must remain closed. Every edge is used twice in opposite directions.
const pos = crystal34().geometry.attributes.position
const edges = new Set()
for (let i = 0; i < pos.count; i++) {
  const a = new T.Vector3().fromBufferAttribute(pos, i).toArray()
  const b = new T.Vector3().fromBufferAttribute(pos, i % 3 === 2 ? i - 2 : i + 1).toArray()
  const key = a + '>' + b
  assert.ok(!edges.has(key))
  edges.add(key)
}
for (const key of edges) assert.ok(edges.has(key.split('>').reverse().join('>')))
for (const quality of [2, 0, 1])
  for (const dark of [0, 0.5, 1])
    for (const exposed of [0, 1]) {
      iris.userData.update(4, dark, 0.5, 0.31, { quality }, exposed, 4)
      assert.equal(iris.count, quality ? 42 : 18)
      const sum = new T.Vector3()
      for (let j = 0; j < iris.count; j++) {
        iris.getMatrixAt(j, m)
        assert.ok(m.determinant() > 0)
        sum.add(new T.Vector3().setFromMatrixPosition(m))
      }
      assert.ok(Math.hypot(sum.x, sum.y) < 1e-4)
    }
console.log(
  'PASS boss armour hit sampling, transformation gate, pooled corona, nested crystal geometry and centre',
)
