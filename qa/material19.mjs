import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'

// Use the shipped archive even when running under Node. No browser or build.
const assets = ['armor18', 'vector18', 'foundry', 'station17']
globalThis.ASSETS = Object.fromEntries(
  assets.map((name) => [
    name,
    'data:application/octet-stream;base64,' + readFileSync('art/' + name + '.bin').toString('base64'),
  ]),
)
const { panels, wear, normalMap } = await import('../src/lighting.js')
const { jet, drone, miniBoss, flagship, core, relay, emitter17 } = await import('../src/models.js')
const { articulate } = await import('../src/foundry.js')

for (const tex of [panels, wear, normalMap]) {
  assert.equal(tex.image.data.length, 512 * 512 * 4)
  assert.equal(tex.wrapS, T.RepeatWrapping)
  assert.equal(tex.wrapT, T.RepeatWrapping)
  assert.ok(tex.generateMipmaps)
  assert.equal(tex.minFilter, T.LinearMipmapLinearFilter)
}
// A regular staggered lattice has six resin borders around each of 56 centres.
// Test the in-game decoded data, not just the offline masters.
function sample(tex, x, y, channel = 0) {
  const wrap = (u) => (Math.floor(u * 512) + 512) % 512
  return tex.image.data[4 * (wrap(y) * 512 + wrap(x)) + channel]
}
for (let i = 0; i < 7; i++)
  for (let j = 0; j < 8; j++) {
    const x = (i + 0.5 * (j % 2)) / 7,
      y = j / 8
    assert.ok(sample(panels, x, y) > 145)
    for (const sign of [-1, 1])
      for (const [dx, dy] of [
        [1 / 14, 0],
        [1 / 28, 1 / 16],
        [1 / 28, -1 / 16],
      ]) {
        const u = x + sign * dx,
          v = y + sign * dy
        assert.ok(sample(panels, u, v) < 130)
        assert.ok(sample(wear, u, v, 1) > 202)
      }
  }
const normals = normalMap.image.data
let tilt = 0
for (let p = 0; p < normals.length; p += 4) {
  const x = normals[p] - 127.5,
    y = normals[p + 1] - 127.5,
    z = normals[p + 2] - 127.5
  assert.ok(Math.abs(Math.hypot(x, y, z) - 127.5) < 0.55)
  if (Math.abs(x) + Math.abs(y) > 15) tilt++
}
assert.ok(tilt > 15000)

function verify(mesh) {
  let count = 0
  mesh.traverse(({ geometry, material }) => {
    if (!material?.isMeshStandardMaterial || material.isMeshPhysicalMaterial) return
    assert.ok(material.map === panels && material.roughnessMap === wear && material.normalMap === normalMap)
    const { uv, position } = geometry.attributes
    assert.equal(uv.count, position.count)
    assert.ok(uv.array.every(Number.isFinite))
    count++
  })
  assert.ok(count > 0)
}
const triangles = []
for (let i = 0; i < 9; i++) {
  const m = jet(i)
  verify(m)
  assert.equal(m.children.filter((o) => o.name === 'foil').length, 2)
  if (i) {
    const close = m.getObjectByName('nozzles').levels[0].object
    assert.deepEqual(
      close.children.map((o) => o.position.toArray()),
      [
        [-0.65, 0, 1.46],
        [0.65, 0, 1.46],
      ],
    )
    close.visible = false
  }
  let calls = 0,
    tris = 0
  m.traverseVisible(({ geometry: g }) => {
    if (!g) return
    calls++
    tris += (g.index ?? g.attributes.position).count / 3
  })
  assert.equal(calls, i ? 9 : 7)
  assert.ok(tris < 17000)
  triangles.push(tris)
}
const enemyKinds = [0, 1, 1, 2, 2, 3, 1, 3, 2, 0, 2, 3, 2, 1, 2]
for (const [index, kind] of enemyKinds.entries()) {
  const m = drone(kind, index)
  verify(m)
  assert.equal(m.children.length, 2)
}
for (let i = 9; i <= 14; i++) verify(miniBoss(i))
for (let i = 0; i < 5; i++) {
  const m = flagship(i)
  articulate(m, i)
  verify(m)
  verify(core(i))
}
verify(relay())
verify(emitter17())
console.log(
  'PASS Carbon19 on nine jets, 15 raiders, six sentinels, five flagships, cores and emplacements. Flight triangles:',
  triangles.join(', '),
)
