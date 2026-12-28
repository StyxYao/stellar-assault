import assert from 'node:assert/strict'
import * as T from 'three'
import { solar34 } from '../src/shadow34.js'
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(),
  sun = new T.DirectionalLight()
sun.position.set(-4, 8, 3)
const metal = new T.MeshStandardMaterial(),
  solid = new T.Mesh(new T.BoxGeometry(), metal)
const floor = new T.Mesh(new T.PlaneGeometry(), metal),
  glass = solid.clone()
glass.material = new T.MeshPhysicalMaterial({ transparent: true })
const hidden = solid.clone()
hidden.visible = false
scene.add(sun, solid, floor, glass, hidden)
const original = sun.position.clone(),
  shadowAim = new T.Vector3(2, 4, -6)
let fail = false
const renderer = {
  shadowMap: {},
  capabilities: { maxTextureSize: 2048 },
  render(world, camera) {
    assert.equal(world, scene)
    assert.equal(camera, cam)
    assert.equal(renderer.shadowMap.enabled, sun.castShadow)
    if (!sun.castShadow) return
    assert.ok(
      original.clone().normalize().distanceTo(sun.position.clone().sub(sun.target.position).normalize()) <
        1e-10,
    )
    sun.updateMatrixWorld()
    sun.shadow.updateMatrices(sun)
    if (fail) throw Error('frame')
    assert.ok(shadowAim.distanceTo(sun.target.position) < 0.01)
    assert.ok(sun.shadow.getFrustum().containsPoint(shadowAim))
  },
}
const draw = solar34(renderer)
for (const q of [2, 0, 1, 2, 0]) {
  const d = draw(scene, cam, q, { sun, bay: true, shadowAim })
  assert.equal(d.size, [0, 1024, 2048][q])
  assert.equal(d.casters, +!!q)
  assert.equal(d.receivers, q ? 2 : 0)
  assert.ok(!hidden.castShadow && !glass.castShadow && !floor.castShadow)
  assert.ok(original.equals(sun.position) && sun.target.position.length() === 0)
}
fail = true
assert.throws(() => draw(scene, cam, 2, { sun }), /frame/)
assert.ok(original.equals(sun.position) && sun.target.position.length() === 0)
console.log('Solar depth, frustum, quality, key restoration, translucent exclusion passed')
