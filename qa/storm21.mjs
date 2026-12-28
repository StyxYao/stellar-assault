import assert from 'node:assert/strict'
import * as T from 'three'
import { obstacle, moveObstacle } from '../src/matter.js'
import { danger, distance, pose } from '../src/encounters.js'
import { scaleAt } from '../src/sim.js'

const scene = { uidFor: (b) => b, event() {}, beams: [] }
const blueprint = obstacle(1)
const a = blueprint.clone(),
  b = blueprint.clone()
assert.equal(a.children.length, 2)
assert.equal(a.getObjectByName('geodes').geometry.attributes.position.count, 14 * 24 * 3)
for (const mesh of a.children) {
  const geo = mesh.geometry
  geo.computeBoundingSphere()
  assert.ok(Number.isFinite(geo.boundingSphere.radius))
  assert.equal(mesh.material.transparent, mesh.name === 'discharge')
}
const local = new T.Vector3()
for (const i of [0, 1]) {
  danger(scene, 1, { x: 1.23, y: -0.87 }, i)
  const beam = scene.beams.at(-1)
  let prev = 0
  for (const t of [2.5, 2.14, 1.5, 1, 0.75, 0.14, 0, -0.1]) {
    const current = Object.freeze({ ...beam, t })
    moveObstacle(current, a)
    a.updateMatrixWorld()
    assert.ok(a.discharge.y >= prev)
    prev = a.discharge.y
    const k = scaleAt(pose(current).z)
    for (const y of [-4, -2, 0, 2, 4]) {
      for (const x of [-1, 1]) {
        local.set(x, y, 0).applyMatrix4(a.children[1].matrixWorld).divideScalar(k)
        assert.ok(Math.abs(distance(current, local)) < 1e-6, 'boundary matches hit test')
      }
    }
  }
  assert.equal(prev, 1)
}
moveObstacle({ ...scene.beams[1], t: 1.41 }, b, true)
assert.equal(b.discharge.x, 0)
assert.notEqual(a.discharge, b.discharge)
for (const holder of [a, b, a]) {
  for (const mesh of holder.children) {
    mesh.onBeforeRender(null, null, null, mesh.geometry, mesh.material)
    assert.deepEqual(mesh.material.uniforms.state.value, holder.discharge)
    assert.equal(mesh.material.uniformsNeedUpdate, true)
  }
}
console.log('PASS storm21 • both slopes, 160 collision edges, two draw calls, calm and cloned strikes')
