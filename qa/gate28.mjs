import { Flight } from '../src/sim.js'
import { gap, aperture, assemble, driveFractal } from '../src/encounters.js'
import assert from 'node:assert/strict'
let count = 0,
  margin = Infinity
for (const code of [0, 3, 6])
  for (const hz of [30, 60, 120])
    for (let i = 0; i < 8; i++)
      for (const side of [1, -1]) {
        let ok = 0
        const g = new Flight({ stage: 4, codes: [code] }, (k) => {
          if (k === 'resonate') ok++
        })
        assemble(g, false)
        const b = g.boss,
          p = g.team[0]
        p.level = i+1
        p.weapon = 2
        p.weaponLock = true
        b.volley = i
        b.fire = 1.4
        b.t = i * 2.64
        p.fire = 20
        p.grace = 0
        const point = gap(aperture(b), side)
        let observed = false
        for (let tick = 0; tick < hz * 3.6; tick++) {
          g.step(1 / hz, [{ tx: point.x, ty: point.y }])
          if (!observed && b.windows?.length) {
            assert.equal(g.shots.length, 18)
            observed = true
            for (const o of g.shots)
              for (const depth of [-0.68, 0, 0.68]) {
                const t = (o.z - depth) / -o.vz
                margin = Math.min(
                  margin,
                  Math.hypot(o.x + o.vx * t - point.x, o.y + o.vy * t - point.y) - o.r - 0.35 - 1.12,
                )
              }
          }
        }
        assert.ok(observed)
        assert.equal(g.damage, 0)
        assert.equal(ok, 1)
        assert.equal(p.level, i+1+(i<4 ? 1 : 0))
        assert.equal(p.weapon,2)
        assert.equal(p.weaponLock,true)
        count++
      }
assert.ok(margin > 0)
for (let j = 0; j < 100; j++) {
  const g = new Flight({ stage: 4 })
  assemble(g, true)
  const b = g.boss
  b.t = j * 0.6
  driveFractal(g, b, 1 / 60)
  const start = { x: b.x, y: b.y }
  b.guard = 0
  b.t += 1 / 60
  driveFractal(g, b, 1 / 60)
  assert.ok(Math.hypot(b.x - start.x, b.y - start.y) < 0.02)
}
console.log('PASS apertures', count, 'min clearance', margin, '100 unfreeze positions')
