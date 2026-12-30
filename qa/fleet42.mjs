// Exercise the rendered instance matrices and the actual Ark model, including
// wing tips and emissive parts. Each pair is checked by the 15 OBB axes.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chase, resetRig } from '../src/chase.js'
import { Sphere, Frustum, PerspectiveCamera, Box3, Group, Matrix4, Vector3 } from 'three'
import { OBB } from 'three/addons/math/OBB.js'
import { reprise43 } from '../src/reprise43.js'
import { theatre37 } from '../src/theatre37.js'
import { course, Flight } from '../src/sim.js'
import { setRoute33 } from '../src/corridor33.js'
import { transit36, incident37, portals36, portals37 } from '../src/transit36.js'

globalThis.ASSETS = {
  ark26: 'data:application/octet-stream;base64,' + fs.readFileSync('art/ark26.bin').toString('base64'),
}
const scene = new Group(),
  draw = theatre37(scene)
const root = scene.children[0]
const setup = new Flight({ stage: 3, codes: [0], cinema: false })
Object.assign(setup, { timer: 85, phase: 'run', entry: 0, spawnTime: 360 })
draw(transit36(setup), setup, false, 2)
const groups = new Map()
for (const mesh of root.children) {
  if (!mesh.name.startsWith('fleet41/')) continue
  const id = mesh.name.split('/')[1]
  if (!groups.has(id)) groups.set(id, { id, mesh, bounds: new Box3() })
  mesh.geometry.computeBoundingBox()
  groups.get(id).bounds.union(mesh.geometry.boundingBox)
}
assert.equal(groups.size, 8)
const mat = new Matrix4(),
  scl = new Vector3()
const slots = Array.from({ length: 180 }, () => ({ obb: new OBB() }))
let checks = 0,
  hits = 0,
  windows = 0,
  frames = 0,
  offscreen = 0,
  impacts = 0,
  leftBehind = 0,
  ends = 0
const view = new Frustum(),
  projection = new Matrix4(),
  sphere = new Sphere()
// Include off-axis players on 21:9 monitors, tablets and tall phones.
const sweep = process.argv.includes('--sweep')
const views = sweep
  ? [21 / 9, 4 / 3, 390 / 844, 844 / 390, 16 / 9].flatMap((aspect) =>
      [-7.6, 7.6].flatMap((x) => [-3.7, 3.7].map((y) => [aspect, 2, x, y])))
  : [[16 / 9, 2], [390 / 844, 2], [16 / 9, 1], [390 / 844, 1]]
const rate = process.argv.includes('--dense') ? 60 : 12
const point = new Vector3(),
  camera = new PerspectiveCamera(54, 1, 0.12, 440)
const missed = []
const failures = new Map()
for (let stage = 0; stage < 5; stage++) {
  const g = new Flight({ stage, codes: [0], cinema: false })
  Object.assign(g, { entry: 0, phase: 'run', spawnTime: 360 })
  const dt = stage * 0.61
  for (const [start, end] of [
    [26 + dt, 43 + dt],
    [143 + dt, 160 + dt],
    [334 + dt, 351 + dt],
    portals36[stage],
    portals37[stage],
  ]) {
    windows++
    for (const [aspect, quality, x, y] of views) {
      if (sweep) Object.assign(g.team[0], { x, y })
      camera.aspect = aspect
      resetRig()
      for (let tick = 0; tick <= (end - start) * rate; tick++) {
        g.timer = start + tick / rate
        const j = transit36(g),
          cue = incident37(j, g)
        if (!cue?.fade) continue
        const route = course(g)
        setRoute33(route)
        chase(camera, g, 1 / rate, { view: 0, shake: false }, 0, route)
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        view.setFromProjectionMatrix(
          projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        )
        draw(j, g, false, quality, aspect)
        assert.ok(root.visible)
        for (const mesh of root.children) assert.ok(mesh.count <= mesh.instanceMatrix.count)
        const u = (reprise43(g)?.local ?? cue.t) % 11.8
        let n = 0
        for (const { id, mesh, bounds } of groups.values()) {
          for (let i = 0; i < mesh.count; i++) {
            mesh.getMatrixAt(i, mat)
            scl.setFromMatrixScale(mat)
            // Exclude the victim's own post-impact debris and fragments.
            // At collector gates, high detail draws 32 wing assemblies of
            // three panels each. Reduced detail draws 18 single panels.
            const collector = j.active && cue.index % 5 === 0
            if (id === 'panel' && (!collector || i >= (quality === 2 ? 96 : 18))) continue
            const env =
              ['panel', 'shard', 'rock'].includes(id) ||
              (id === 'escort' && cue.index === 9 && j.active && i < 24)
            const a = slots[n++]
            a.id = id
            a.env = env
            const ob = a.obb
            bounds.getCenter(ob.center).applyMatrix4(mat)
            bounds.getSize(ob.halfSize).multiply(scl).multiplyScalar(0.5)
            ob.rotation.setFromMatrix4(mat)
            const m = ob.rotation.elements
            for (let k = 0; k < 3; k++) {
              m[k] /= scl.x
              m[k + 3] /= scl.y
              m[k + 6] /= scl.z
            }
            a.radius = ob.halfSize.length()
            if (!env) {
              point.copy(ob.center).project(camera)
              const visible = Math.abs(point.x) < 0.92 && Math.abs(point.y) < 0.92
              if (u > 11.7 || u < 0.09 || cue.fade < 0.002) {
                ends++
                if (view.intersectsSphere(sphere.set(ob.center, a.radius))) leftBehind++
              }
              if (scl.x > 1.3 && !(id === 'ark' && i !== 0) && u >= 6.68 && u < 6.68 + 1 / rate) {
                impacts++
                if (!visible) {
                  offscreen++
                  if (sweep || quality === 2)
                    missed.push([
                      stage,
                      g.timer.toFixed(2),
                      aspect.toFixed(2),
                      point.x.toFixed(2),
                      point.y.toFixed(2),
                    ])
                }
              }
            }
            for (let k = 0; k < n - 1; k++) {
              const b = slots[k]
              if (env && b.env) continue
              checks++
              if (ob.center.distanceToSquared(b.obb.center) > (a.radius + b.radius) ** 2) continue
              if (!ob.intersectsOBB(b.obb)) continue
              hits++
              const label = a.id + ' / ' + b.id
              if (!failures.has(label))
                failures.set(label, [
                  stage,
                  g.timer,
                  aspect,
                  quality,
                  ob.center.toArray(),
                  b.obb.center.toArray(),
                ])
            }
          }
        }
        frames++
      }
    }
  }
}
console.log({ frames, windows, checks, hits, impacts, offscreen, ends, leftBehind }, missed)
if (hits) console.error(failures)
assert.equal(hits, 0)
assert.equal(leftBehind, 0)
assert.equal(offscreen, 0)
assert.equal(windows, 25)
assert.ok(impacts >= 180)
assert.ok(checks > 3000000)
