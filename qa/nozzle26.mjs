import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { fitNozzles26 } from '../src/nozzle26.js'
import { exhaust } from '../src/thruster18.js'

globalThis.ASSETS = Object.fromEntries(
  ['armor18', 'vector18', 'station17', 'foundry', 'nozzle26'].map((key) => [
    key,
    'data:application/octet-stream;base64,' + readFileSync('art/' + key + '.bin').toString('base64'),
  ]),
)
const { jet } = await import('../src/models.js')
const materialSet = new Set()
const skinSet = new Set()
let max = 0
for (let i = 0; i < 10; i++) {
  const code = i % 9
  if (i === 9) delete ASSETS.vector18
  const base = jet(code)
  for (const sign of [-1, 1]) base.add(exhaust(0x1188cc, sign, base.name === 'Vector18'))
  const hero = base.clone()
  const tick = fitNozzles26(hero, code)
  const pair = hero.children.filter((c) => c.name === 'engine26')
  assert.equal(pair.length, 2)
  assert.equal(base.getObjectByName('engine26'), undefined)
  const lod = hero.getObjectByName('nozzles')
  if (i !== 0) assert.ok(lod)
  const roots = hero.children.filter((c) => c.name === 'exhaust')
  let last = 0
  for (const q of [1, 2]) {
    tick(0, false, q)
    if (lod) assert.equal(lod.visible, false)
    let tri = 0
    for (const [k, body] of pair.entries()) {
      assert.equal(body.visible, true)
      assert.deepEqual(body.position.toArray(), roots[k].position.toArray())
      assert.equal(body.children.length, 3)
      for (const [j, { geometry: g, material }] of body.children.entries()) {
        materialSet.add(material)
        skinSet.add(g)
        assert.equal(g, pair[1 - k].children[j].geometry)
        const { position, normal, color } = g.attributes
        assert.equal(color.count, position.count)
        assert.equal(normal.count, position.count)
        assert.ok(g.index.array.every((n) => n < position.count))
        const p = new Vector3()
        for (let n = 0; n < position.count; n++) {
          p.fromBufferAttribute(position, n)
          const r = Math.hypot(p.x, p.y)
          assert.ok(r > 0.12 && r < 0.395 && p.z >= -0.38 && p.z < 0.15)
          assert.ok(Math.abs(p.fromBufferAttribute(normal, n).length() - 1) < 0.016)
        }
        tri += g.index.count / 3
      }
    }
    assert.ok(tri > last && tri < 18000)
    last = tri
    max = Math.max(max, tri)
    const [, iris, led] = pair[0].children
    const s = iris.scale.x
    tick(1.7, false, q)
    assert.notEqual(s, iris.scale.x)
    assert.equal(iris.scale.x, led.scale.x)
    tick(7, true, q)
    assert.equal(iris.scale.x, 1)
    assert.equal(Math.abs(iris.rotation.z), 0)
    assert.equal(iris.position.z, 0)
  }
  tick(8, false, 0)
  if (lod) assert.equal(lod.visible, true)
  assert.ok(pair.every((c) => !c.visible))
  tick(10, false, 2)
  assert.ok(pair.every((c) => c.visible && c.children.length === 3))
}
assert.equal(materialSet.size, 4)
assert.equal(skinSet.size, 22)
console.log(
  'PASS 9 engines + fallback, two LOD meshes, axis lock, material sharing and iris stops, max tris',
  max,
)
