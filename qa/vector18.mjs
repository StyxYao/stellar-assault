import * as T from 'three'
import { buildVector } from '../src/vector18.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const uri = 'data:application/octet-stream;base64,' + readFileSync('art/vector18.bin').toString('base64')
const m = buildVector(uri, ...Array.from({ length: 3 }, () => new T.MeshBasicMaterial()))
const foils = m.children.filter((x) => x.name === 'foil')
assert.equal(foils.length, 2)
assert.ok(foils[0].position.x === -foils[1].position.x)
const box = new T.Box3().setFromObject(m, true)
assert.ok(Math.abs(box.max.x + box.min.x) < 0.001 && box.max.x < 2.25 && box.max.x > 2)
assert.ok(box.min.z >= -3 && box.max.z < 1.8)
let tris = 0,
  calls = 0
m.traverse((o) => {
  if (!o.geometry) return
  calls++
  const g = o.geometry
  tris += g.index.count / 3
  for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
})
assert.ok(calls <= 7 && tris < 12500)
assert.throws(() => buildVector(uri.slice(0, -52), {}, {}, {}))
console.log('PASS VECTOR web geometry', calls, tris, box.min.toArray(), box.max.toArray())
const { burn, exhaust } = await import('../src/thruster18.js')
const test = new T.Group()
for (const j of [-1, 1]) test.add(exhaust(0x65deff, j, true))
for (const dash of [0, 1, 0]) {
  for (let i = 0; i < 100; i++) burn(test, { dash }, i / 60, 1 / 60, true)
  const a = test.children[0]
  assert.ok(Math.abs(a.material.uniforms.drive.value - (dash ? 2.7 : 1.28)) < 0.04)
  assert.equal(a.position.z, 1.745)
}
console.log('PASS locked engine roots and boost recovery')
