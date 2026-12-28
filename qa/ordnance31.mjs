import assert from 'node:assert/strict'
import { furyCast, furyOrdnance } from '../src/fury29.js'
import { beamPoint, distance } from '../src/encounters.js'

const tested = new Set()
let contours = 0,
  escaped = 0,
  receded = 0
function check(b, z, calm) {
  let pieces = [],
    path = [],
    stack = 0
  const c = {
    save() {
      stack++
    },
    restore() {
      stack--
    },
    setLineDash() {},
    beginPath() {
      path = []
    },
    closePath() {},
    moveTo(x, y) {
      path.push({ x, y, z })
    },
    lineTo(x, y) {
      path.push({ x, y, z })
    },
    fill() {
      pieces.push(path)
    },
    stroke() {},
    arc(...v) {
      assert(v.every(Number.isFinite))
    },
  }
  furyOrdnance(
    c,
    (x, y, d) => {
      assert.equal(z, d)
      return [x, y]
    },
    z,
    b,
    '#ff4874',
    0.6,
    calm,
  )
  assert.equal(stack, 0)
  if (b.t <= -b.life || (b.type === 6 && distance(b, { x: b.x, y: b.y, z }) >= 0)) {
    assert.equal(pieces.length, 0)
    if (b.t > -b.life) escaped++
    return
  }
  assert.equal(pieces.length, 1)
  const rim = pieces[0]
  assert.equal(rim.length, 22)
  for (const p of rim) {
    let near = distance(b, p, b.t)
    if (b.type === 5) near = Math.min(near, distance(b, p, -b.life))
    assert(Math.abs(near) < 1e-6)
  }
  if (b.type === 5 && b.sweep && b.t < 0) {
    const dir = Math.sign(b.sweep)
    const current = beamPoint(b, z, b.t)
    // The old HUD continued to outline the launch point after it was safe.
    const trailing = Math.min(...rim.map((p) => dir * (p.x - current.x)))
    assert(Math.abs(trailing + b.r) < 1e-6)
    if (dir * (current.x - beamPoint(b, z, 0).x) > b.r) receded++
  }
  contours++
}
for (let stage = 0; stage < 5; stage++)
  for (let cycle = 0; cycle < 6; cycle++)
    for (const echo of [true, false])
      for (const difficulty of [0, 1, 2]) {
        const g = { opts: { difficulty }, event() {}, uidFor: (o) => o, beams: [] }
        furyCast(
          g,
          { x: 4.1, y: -1.6, z: echo ? 23 : 44, id: 17 },
          { x: -1, y: 1.64, slot: 0 },
          stage,
          cycle,
          echo,
        )
        for (const b of g.beams.filter((o) => o.type >= 5)) {
          tested.add(stage)
          for (const eta of [b.total, 0.1, 0, -0.35 * b.life, -0.83 * b.life, -b.life]) {
            b.t = eta
            if (b.type === 5) b.origin[0] -= 0.17
            for (const z of [0, 2, 4, 6, 9]) check(b, z, echo)
          }
        }
      }
assert.equal(tested.size, 5)
assert(escaped > 0 && receded > 0)
console.log('PASS ordnance31', { contours, escaped, receded })
