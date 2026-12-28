import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, Object3D } from 'three'
import { chase, resetRig } from '../src/chase.js'
import { course } from '../src/sim.js'
import { faceRoute35, setRoute33 } from '../src/corridor33.js'
const camera = new PerspectiveCamera(55, 16 / 9),
  ship = new Object3D()
const p = { x: 0, y: 0, z: 0, vx: 0, hp: 1, roll: 0 }
const g = { team: [p], phase: 'run', opts: {}, spawnTime: 360 }
const forward = new Vector3(),
  axis = new Vector3()
let moves = 0
for (let stage = 0; stage < 5; stage++) {
  g.stage = stage
  const angles = new Set()
  resetRig()
  for (let i = 0; i < 10800; i++) {
    g.timer = i / 30
    const r = course(g)
    chase(camera, g, 1 / 30, { view: 0, shake: true }, 0, r)
    setRoute33(r)
    faceRoute35(ship, i * 0.03)
    forward.set(0, 0, -1).applyQuaternion(ship.quaternion)
    axis.set(r.yaw, r.rise, -1).normalize()
    assert.ok(forward.distanceTo(axis) < 1e-6)
    if (camera.position.y < -2.3) {
      const dx = camera.position.x - camera.position.z * Math.sin(-r.yaw * 0.43)
      angles.add(dx < -2 ? 'L' : dx > 2 ? 'R' : 'K')
      moves++
    }
    if (g.timer > 179 && g.timer < 225) assert.ok(camera.position.y > 6)
  }
  assert.deepEqual(angles, new Set(['L', 'R', 'K']))
  for (const prefs of [{ calm: true }, { autoView: false }]) {
    resetRig()
    for (let t = 0; t < 360; t++) {
      g.timer = t
      chase(camera, g, 1 / 30, { view: 0, ...prefs }, 0, course(g))
      assert.ok(camera.position.y > 4)
    }
  }
}
console.log('PASS 54,000 camera poses, all shoulders, keel, manual, reduced motion, route axes', moves)

resetRig()
g.stage = 0
for (let i = 0; i <= 1800; i++) {
  g.timer = 97 + i / 60
  chase(camera, g, 1 / 60, { view: i === 0 ? 0 : 1 }, 0, course(g))
  if (i === 0) assert.ok(camera.position.y < 0)
  if (i === 120) assert.ok(camera.position.y > 4)
}
assert.ok(camera.position.y < 5.6) // rejoined the next departure and shoulder shot
