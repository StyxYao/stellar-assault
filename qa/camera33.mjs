import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { transit36 } from '../src/transit36.js'
import { chase, resetRig, lensImpulse37 } from '../src/chase.js'
import { course } from '../src/sim.js'

const camera = new PerspectiveCamera()
const v = new Vector3()
const pilot = (x, y, z) => ({ x, y, z, vx: 0, hp: 1, roll: 0 })
const game = { team: [], phase: 'run', stage: 0, timer: 0, opts: {}, spawnTime: 360 }
function shot(view, route, shake = true, calm = false, autoView = true) {
  resetRig()
  chase(camera, game, 1 / 60, { view, shake, calm, autoView }, 0, route)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
for (const coop of [false, true]) {
  let max = 0,
    worst
  for (const aspect of [0.46, 1.33, 1.56, 1.78, 2.25])
    for (let view = 0; view < 4; view++)
      for (let stage = 0; stage < 5; stage++)
        for (let timer = 0; timer < 360; timer += 3) {
          Object.assign(game, { stage, timer })
          camera.aspect = aspect
          const route = course(game)
          const c = Math.cos(route.bank),
            s = Math.sin(route.bank)
          for (const x of [-7.6, 7.6])
            for (const y of [-3.7, 3.7])
              for (const z of [0, 9]) {
                game.team = [pilot(x, y, z)]
                if (coop) game.team.push(pilot(-x, -y, 9 - z))
                shot(view, route)
                const r = z * (0.4 + (0.6 * z) / (52 + z)),
                  f = 1 + 0.023 * z
                v.set((x * c - y * s) * f + route.yaw * r, (x * s + y * c) * f + route.rise * r, -z).project(
                  camera,
                )
                const edge = Math.max(Math.abs(v.x), Math.abs(v.y))
                assert.ok(Number.isFinite(edge))
                if (edge > max) {
                  max = edge
                  worst = { aspect, view, stage, timer, x, y, z, projected: v.toArray() }
                }
              }
        }
  assert.ok(max < 0.9, JSON.stringify({ coop, max, worst }))
}
game.team = [pilot(0, 0, 0)]
camera.aspect = 1.78
const pose = () => [...camera.matrixWorld.elements, camera.fov]
for (let view = 0; view < 4; view++) {
  shot(view, null)
  const base = pose()
  const distance = camera.position.z
  const fov = camera.fov
  for (const timer of [15, 71]) {
    game.timer = timer
    shot(view, course(game, true), false, true)
    assert.deepEqual(pose(), base)
    shot(view, course(game), false, false, false)
    assert.equal(camera.rotation.z, 0)
    assert.ok(timer === 15 ? camera.position.z < distance : camera.position.z > distance)
    assert.ok(camera.fov > fov)
    for (const special of ['boss', 'beyond', 'orbit', 'lesson', 'entry']) {
      game[special] = 1
      shot(view, course(game))
      const actual = pose()
      shot(view, null)
      assert.deepEqual(actual, pose())
      delete game[special]
    }
  }
  resetRig()
  let last
  for (let i = 0; i <= 360 * 30; i++) {
    game.timer = i / 30
    chase(camera, game, 1 / 30, { view, shake: true }, 0, course(game))
    const gate=transit36(game)
    const impulse=lensImpulse37(gate.surge,gate.lag,gate.kick44)
    if (last) {
      assert.ok(last.pos.distanceTo(camera.position) < 0.08)
      assert.ok(last.rotation.angleTo(camera.quaternion) < 0.005)
      // Only the authored gate pulse may exceed normal camera inertia.
      assert.ok(Math.abs(camera.fov - last.fov - (impulse-last.impulse)) < 0.12)
      assert.ok(Math.abs(camera.fov-last.fov) < 1.95)
    }
    last = { pos: camera.position.clone(), rotation: camera.quaternion.clone(), fov: camera.fov, impulse }
  }
}
console.log(
  'PASS routed solo and co-op framing, pursuit and braking, quiet and special modes, six-minute continuity',
)
