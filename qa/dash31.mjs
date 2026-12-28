import { Flight, depthAt, rollThreat } from '../src/sim.js'
import { distance } from '../src/encounters.js'
import assert from 'node:assert/strict'
const g = new Flight({ codes: [0], cinema: false })
const pilot = g.team[0]
pilot.grace = 0
let caught = 0,
  safe = 0,
  active = 0
for (const type of [0, 1, 2, 3, 4, 5, 6])
  for (const depth of [0, 4])
    for (const dash of [0.29, 0.67, 1.18, 1.8])
      for (const slow of [0, 0.21])
        for (const time of [0.24, 0.48, 0.76])
          for (const x of [-2, 0, 3]) {
            const b = {
              x,
              y: 0,
              r: 1.04,
              t: time,
              life: 0.32,
              type,
              total: 0.94,
              origin: [4, 1, 32],
              sweep: 5,
              angle: 0.4,
            }
            Object.assign(pilot, { x: 0, y: 0, dash, depth })
            pilot.z = depthAt(pilot)
            g.slow = slow
            g.beams = [b]
            const predicted = rollThreat(g, pilot)
            let first
            for (let f = 0; f <= 1440; f++) {
              const dt = f / 960,
                z = depthAt(pilot, dt),
                t = b.t - (dt - 0.68 * Math.min(dt, slow))
              const remaining = type >= 5 ? t : t - z / 23
              if (remaining <= 0 && remaining > -b.life && distance(b, { x: 0, y: 0, z }, t) < 0) {
                first = dt
                break
              }
            }
            // Already touching the actual volume when the reading begins.
            if (first === 0) continue
            if (first === undefined) {
              safe++
              assert(!predicted, JSON.stringify([b, dash, depth, slow, predicted]))
            } else {
              caught++
              if (first < 0.26) active++
              assert(
                Math.abs(predicted?.contact - first) < 0.004,
                JSON.stringify([b, dash, depth, slow, first, predicted]),
              )
              assert.equal(rollThreat(g, pilot, true), predicted.active)
            }
          }
console.log({ caught, safe, active })
