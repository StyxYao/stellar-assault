import assert from 'node:assert/strict'
import { driveFractal, gap } from '../src/encounters.js'
// Test the last live frame, immediately inside/outside the real radius,
// and the independent progress of a second pilot when the first leaves.
let runs = 0
for (let shot = 0; shot < 8; shot++)
  for (const side of [-1, 1])
    for (const scale of [1, 0.32]) {
      const dt = scale / 60,
        angle = (shot * Math.PI) / 4
      const live = Math.ceil((0.38 - 1e-8) / dt)
      const team = [0, 1].map((slot) => ({
        hp: 2,
        level: 4,
        od: 0,
        z: 0,
        rapid: 0,
        grace: 0,
        slot,
        clones: [],
        ...gap(angle, side),
      }))
      const receipts = []
      const g = {
        team,
        score: 0,
        timer: 0,
        gainOd(p, n) {
          p.od += n
        },
        event(k, o) {
          receipts.push([k, o.slot, o.side])
        },
      }
      const w = { angle, eta: 8 },
        b = { t: 0, crystal: true, fire: 100, windows: [w] }
      function advance(ticks) {
        for (let i = 0; i < ticks; i++) {
          g.timer += dt
          b.t += dt
          driveFractal(g, b, dt)
        }
      }
      const [a, c] = team
      a.x += 1.121
      c.z = 1.5
      advance(live)
      assert.equal(receipts.length, 0)
      a.x -= 0.002
      c.z = 1.49
      advance(live - 1)
      assert.equal(receipts.length, 0)
      Object.assign(c, gap(angle, -side))
      advance(1)
      assert.deepEqual(receipts, [['resonate', 0, side]])
      assert.equal(a.od, 25)
      assert.equal(a.level, 5)
      assert.equal(side < 0 ? a.rapid : a.grace, side < 0 ? 5 : 1.65)
      assert.equal(w.hold37[1], dt)
      Object.assign(a, gap(angle, -side))
      w.eta = dt / 2
      advance(1)
      assert.equal(b.windows.length, 0)
      assert.deepEqual(receipts, [
        ['resonate', 0, side],
        ['resonate', 1, -side],
      ])
      assert.equal(g.score, 500)
      assert.equal(c.od, 25)
      assert.equal(a.od, 25)
      runs++
    }
console.log(runs, 'dual grants at the radial / depth boundary, switch, slow and pulse arrival OK')
