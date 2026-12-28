import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'

globalThis.ASSETS = Object.fromEntries(
  ['armor18', 'vector18', 'station17', 'foundry'].map((key) => [
    key,
    'data:application/octet-stream;base64,' + readFileSync('art/' + key + '.bin').toString('base64'),
  ]),
)
const { jet } = await import('../src/models.js')
const { Visor } = await import('../src/coating23.js')
const n = new Vector3()
for (let i = 0; i <= 9; i++) {
  if (i === 9) delete ASSETS.vector18
  const m = jet(i % 9)
  assert.equal(m.name === 'Vector18', i === 0)
  const visor = m.children.find((o) => o.material instanceof Visor)
  assert.ok(visor?.material.clone() instanceof Visor)
  for (const { geometry: g } of m.children.slice(0, 2)) {
    const count = g.attributes.position.count
    assert.ok(g.userData.intakeTriangles > 0)
    for (const attr of Object.values(g.attributes)) assert.equal(attr.count, count)
    if (i === 0) assert.ok(g.index && g.attributes.normal.normalized)
    const start = count - 3 * g.userData.intakeTriangles
    for (let k = start; k < count; k++) {
      if (g.index) assert.equal(g.index.getX(g.index.count - count + k), k)
      assert.ok(Math.abs(n.fromBufferAttribute(g.attributes.normal, k).length() - 1) < 0.009)
    }
  }
}
console.log('PASS 9 aircraft plus VECTOR fallback, packed normals, index ranges and visor clones')
