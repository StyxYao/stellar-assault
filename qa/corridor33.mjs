import assert from 'node:assert/strict'
import { Object3D, Vector3, Group } from 'three'
import { Flight, scaleAt, course, flightPoint } from '../src/sim.js'
import { arc } from '../src/route19.js'
import { bend33, attitude33, orient33, curved33, setRoute33 } from '../src/corridor33.js'
import { moveObstacle } from '../src/matter.js'
const model = new Object3D(),
  terrain = new Object3D(),
  enemy = new Object3D()
const at = (x, y, d) => bend33(new Vector3(x * scaleAt(d), y * scaleAt(d), -d))
const close = (a, b, tol = 1e-7) => assert.ok(a.distanceTo(b) < tol, JSON.stringify({ a, b }))
let checks = 0
for (let stage = 0; stage < 5; stage++) {
  const g = new Flight({ stage, codes: [0], cinema: false })
  g.entry = 0
  for (const calm of [true, false])
    for (let t = 0; t < 360; t += 1.25) {
      g.timer = t
      const r = course(g, calm)
      setRoute33(r)
      for (const d of [0, 4, 9, 38, 92, 165, 220]) {
        arc(terrain, r, -d)
        close(terrain.position, at(0, 0, d))
        const x = 6 * Math.cos(t),
          y = 3 * Math.sin(t)
        const fwd = at(x, y, d + 0.0001)
          .sub(at(x, y, d - 0.0001))
          .normalize()
        attitude33(model, d, x * 0.023, y * 0.023)
        close(model.getWorldDirection(new Vector3()).negate(), fwd, 1e-6)
        if (curved33) {
          enemy.quaternion.identity()
          orient33(enemy, d, x * 0.023, y * 0.023)
          close(enemy.getWorldDirection(new Vector3()).negate(), fwd, 1e-6)
        }
        checks++
      }
    }
  for (const time of [14, 44, 70, 95, 130]) {
    g.timer = time
    setRoute33(course(g))
    const p = g.team[0]
    Object.assign(p, { weapon: 2, level: 3, x: 1, y: -0.25, z: 4 })
    const q = flightPoint(g, p, 44)
    g.actors = [g.uidFor({ ...q, r: 0.45, hp: 500, max: 500, dummy: true, t: 0 })]
    g.laserFire(p, 1 / 60)
    const seg = p.beam.segments.at(-1)
    assert.equal(seg.targetId, g.actors[0].id)
    close(at(seg.tx, seg.ty, seg.tz), at(q.x, q.y, q.z))
    const hazard = new Group()
    for (let i = 0; i < 6; i++) hazard.add(new Object3D())
    const ray = {
      type: 5,
      life: 1,
      sweep: 0,
      origin: [q.x, q.y, q.z],
      x: p.x,
      y: p.y,
      z: p.z,
      t: 0,
      total: 1,
      r: 0.4,
    }
    moveObstacle(ray, hazard)
    close(hazard.children[3].getWorldPosition(new Vector3()), at(q.x, q.y, q.z))
    g.actors = []
  }
  for (const neutral of [
    null,
    course({ ...g, boss: {} }),
    course({ ...g, orbit: true }),
    course({ ...g, lesson: {} }),
  ]) {
    setRoute33(neutral)
    assert.equal(curved33, false)
    close(at(1, 2, 15), new Vector3(scaleAt(15), 2 * scaleAt(15), -15))
  }
}
console.log('Corridor33', checks, 'lane poses, 25 beam/hostile anchors and neutral resets passed')
