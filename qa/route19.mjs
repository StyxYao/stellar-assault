import assert from 'node:assert/strict'
import * as T from 'three'
import { beamStyle, ionBank } from '../src/ion19.js'
import { missileRack } from '../src/missile19.js'
import { burn, exhaust } from '../src/thruster18.js'
import { arc, course } from '../src/route19.js'
import { chase, resetRig } from '../src/chase.js'
const flight = (stage, timer) => ({ opts: {}, stage, timer, spawnTime: 360, phase: 'run', drill: -1 })
const a = new T.Object3D()
for (let stage = 0; stage < 5; stage++) {
  let last = 0,
    fast = 0,
    slow = 0,
    tear = 0,
    chaseTime = 0
  for (let j = 0; j <= 3600; j++) {
    const t = j / 10,
      g = flight(stage, t)
    const plan = course(g)
    const calm = course(g, true)
    assert.equal(plan.active, t < 360)
    const velocity = (plan.distance - last) * 10
    assert.ok(Math.abs(velocity - plan.speed) < 0.46)
    assert.ok(velocity + 35 > 0)
    last = plan.distance
    assert.ok(Math.abs(calm.bank) <= 0.029)
    assert.equal(calm.run, 0)
    if (velocity > 45) fast++
    if (velocity < 0) slow++
    if (plan.split > 0.8) tear++
    if (plan.run > 0.6) chaseTime++
    for (const z of [10, 0, -35, -120]) {
      arc(a, plan, z)
      a.updateMatrix()
      assert.ok(a.matrix.elements.every(Number.isFinite))
      if (z >= 0) assert.equal(a.position.length(), Math.abs(z))
    }
  }
  assert.ok(Math.min(fast, slow, tear, chaseTime) > 100)
  assert.equal(course({ ...flight(stage, 360), boss: {} }).distance, last)
}
for (const skip of [
  { opts: { mode: 1 } },
  { opts: { range: true } },
  { drill: 0 },
  { lesson: {} },
  { entry: 1 },
  { orbit: {} },
]) {
  assert.equal(course({ ...flight(1, 15), ...skip }).active, false)
}
console.log('PASS campaign route speed integral, choreography, quiet mode and isolated modes')
for (const aspect of [1.7778, 1.33, 2.25, 0.46])
  for (const view of [0, 1, 2, 3]) {
    const cam = new T.PerspectiveCamera(50, aspect, 0.1, 900)
    const v = new T.Vector3()
    let n = 0,
      min = 1,
      max = -1,
      mx = 0
    for (const stage of [0, 1, 2, 3, 4])
      for (let timer = 0; timer < 360; timer += 4)
        for (const x of [-7.6, 0, 7.6])
          for (const y of [-3.7, 0, 3.7])
            for (const z of [0, 9]) {
              resetRig()
              const p = { x, y, z, vx: 0, roll: 0 }
              const g = { team: [{ ...p, hp: 1 }], stage, phase: 'run', timer, opts: {}, spawnTime: 360 }
              chase(cam, g, 1 / 60, { view, shake: true }, 0, course(g))
              cam.updateProjectionMatrix()
              cam.updateMatrixWorld()
              v.set(x * (1 + 0.023 * z), y * (1 + 0.023 * z), -z).project(cam)
              if (Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98) n++
              min = Math.min(min, v.y)
              max = Math.max(max, v.y)
              mx = Math.max(mx, Math.abs(v.x))
            }
    assert.equal(n, 0, JSON.stringify({ aspect, view, min, max, mx }))
  }
console.log('PASS 4 camera views × 4 aspect ratios × 5 sectors, boundary positions and full thrust')
const root = new T.Group()
globalThis.ASSETS = { dart20: 'data:;base64,'+(await import('node:fs')).readFileSync('art/dart20.bin').toString('base64') }
const rack = missileRack(root),
  ions = ionBank(root)
const g = {
  timer: 0,
  shots: Array.from({ length: 780 }, (_, i) => ({
    id: i,
    x: (i % 9) - 4,
    y: (i % 7) - 3,
    z: i % 96,
    vx: 0,
    vy: 0,
    vz: 62,
    level: 8,
    od: true,
  })),
}
let trails = 0
for (const shot of g.shots) rack.add(shot, g, () => trails++, 1, true)
rack.finish()
const [body, beam] = root.children
assert.equal(body.count, 780)
assert.equal(trails, 780)
assert.ok(body.instanceMatrix.array.every(Number.isFinite))
rack.finish()
assert.equal(body.visible, false)
const styles = new Set()
for (let l = 1; l <= 8; l++) {
  const x = beamStyle(l)
  styles.add(x.color)
  if (l > 1) {
    assert.ok(x.light > beamStyle(l - 1).light)
    assert.ok(x.radius > beamStyle(l - 1).radius)
  }
}
assert.equal(styles.size, 8)
assert.equal(beamStyle(8, true).radius, 2.08)
assert.ok(beamStyle(8, true).radius > 1.3 * beamStyle(8).radius)
const actors = [
  { id: 1, x: 3, y: 1, z: 42 },
  { id: 2, x: -1, y: 2, z: 43 },
  { id: 3, x: 4, y: -2, z: 47 },
]
const links = [
  { fromId: 1, toId: 2, hop: 2 },
  { fromId: 2, toId: 3, hop: 3 },
]
const p = {
  level: 8,
  weapon: 2,
  beam: { od: true, segments: [{ x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 40, targetId: 1 }] },
  odLinks: links,
}
ions.pilot(p, { actors }, 0, 1, () => {})
ions.finish(0, false)
const { iA, iB } = beam.geometry.attributes
assert.equal(beam.geometry.instanceCount, 3)
for (const k of [0, 1])
  assert.deepEqual([...iB.array.slice(k * 4, k * 4 + 3)], [...iA.array.slice(k * 4 + 4, k * 4 + 7)])
ions.finish(1, false)
assert.equal(beam.visible, false)
const menu = new T.Group()
menu.add(exhaust(0x00ffff, 1, true))
let length = []
for (let i = 0; i < 180; i++) {
  burn(menu, null, i / 60, 1 / 60, false)
  if (i > 30) length.push(menu.children[0].material.uniforms.drive.value)
}
assert.ok(Math.max(...length) - Math.min(...length) > 0.65)
console.log('PASS 780 missiles, 8 beam tiers, exact moving refraction junctions and idle exhaust')
