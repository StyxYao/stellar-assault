// Multi-target regression, with the actual simulation resolving each encounter.
// Confirm that fleet order, travel direction, and the other two axes do not
// change the result, and that damage never jumps between two secondary targets.
import { Flight } from '../src/sim.js'
import assert from 'node:assert/strict'
const g = new Flight({ codes: [0], cinema: false, calm: true }, () => {})
let seed = 4019
const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + ' vs ' + y)
let count = 0
function sample(level, offsets, transform = 0) {
  const units = [[0, 0, 0], ...offsets].map(([a, b, c]) => {
    const [x, y, z] = transform === 1 ? [b, c, -a] : transform === 2 ? [-c, a, b] : [a, b, c]
    return g.uidFor({ x, y, z: 20 + z, hp: 2000, max: 2000, dummy: true, r: 0.2, t: 0 })
  })
  g.actors = transform === 2 ? [...units].reverse() : units
  g.railHit40(units[0], { x: 0, y: 0, level, damage: 100, rail29: true })
  const [main, ...other] = units.map((u) => 2000 - u.hp)
  near(main, 100)
  assert.ok(other.every((d) => d >= 0 && d <= 55.000001))
  assert.ok(other.reduce((x, y) => x + y, 0) <= 55.000001)
  count++
  return other
}
for (let l = 1; l <= 8; l++) {
  const r = 1.2 + 0.2 * (l - 1)
  // The edge and targets just beyond it remain safe, even next to a victim.
  const boundary = sample(l, [
    [r - 0.01, 0, 0],
    [r, 0, 0],
    [r + 0.01, 0, 0],
    [0, 0, -r - 0.01],
    [0.8 * r, 0.8 * r, 0],
  ])
  near(boundary[0], 0.55 / r)
  boundary.slice(1).forEach((x) => near(x, 0))
  for (let n = 1; n <= 32; n++) {
    const cloud = Array.from({ length: n }, () => Array.from({ length: 3 }, () => r * (rand() * 2.1 - 1.05)))
    const expected = sample(l, cloud)
    for (const transform of [1, 2]) sample(l, cloud, transform).forEach((d, i) => near(d, expected[i]))
  }
}
console.log(
  'PASS',
  count,
  'rail impacts across 8 ranks, XYZ rotation, permutation, edge, cap, no secondary chains',
)
