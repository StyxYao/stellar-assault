import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
// CPU-only geometry verification. Stub the procedural paint canvas.
const ctx = new Proxy({}, { get: () => () => {} })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { miniBoss } = await import('../src/models.js')
const profiles = new Set()
for (let i = 9; i <= 14; i++) {
  const model = miniBoss(i).clone()
  const size = new Box3().setFromObject(model, true).getSize(new Vector3())
  const [, , right, left] = model.children
  assert.equal(right.children[0].geometry, left.children[0].geometry)
  let triangles = 0
  model.traverse((m) => {
    if (m.isMesh) triangles += m.geometry.attributes.position.count / 3
  })
  assert.ok(size.x < 3.5 && size.y < 3.5 && triangles < 4000)
  profiles.add([size.x, size.y].map((v) => v.toFixed(1)).join('/'))
  console.log(
    i,
    triangles,
    size.toArray().map((v) => v.toFixed(2)),
  )
}
assert.equal(profiles.size, 6)
