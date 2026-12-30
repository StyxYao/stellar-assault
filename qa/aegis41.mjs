import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { AEGIS_PURGE_RADIUS, OD_TIME, forceShieldMax, aegisAction } from '../src/arsenal.js'
const radius = AEGIS_PURGE_RADIUS
assert.equal(radius, 6.5)
let checks = 0
for (const code of [3, 4, 5])
  for (const hz of [30, 60, 120]) {
    const dt = 1 / hz
    for (const type of ['repeat', 'edge', 'hold', 'tap'])
      for (const weapon of [0, 1, 2, 3]) {
        let tick = 0
        const times = []
        const g = new Flight({ codes: [code], cinema: false }, (k) => {
          if (k === 'lance') times.push(tick / hz)
        })
        const p = g.team[0]
        p.weapon = weapon
        for (; tick < 3 * hz; tick++)
          g.updatePilot(
            p,
            {
              charge: type === 'hold' || (type === 'repeat' && tick % 2 === 0),
              chargeEdge: type === 'edge' || (type === 'tap' && !tick),
            },
            dt,
          )
        assert.ok(times.length)
        if (type === 'hold' || type === 'tap') assert.equal(times.length, 1)
        else assert.ok(times.length >= 3 && times.length <= 4)
        assert.ok(times[0] >= 0.35 - 1e-7)
        for (let i = 1; i < times.length; i++) assert.ok(times[i] - times[i - 1] >= 0.8 - 1e-7)
        checks++
      }
    for (const broken of [false, true]) {
      const events = []
      const g = new Flight({ codes: [0, code] }, (k, v) => events.push({ k, v }))
      const p = g.team[1]
      Object.assign(p, {
        x: 2,
        y: 1,
        z: 5,
        od: 71,
        force: broken ? 'broken' : 'attached',
        shield: broken ? 0 : 12,
        forceT: broken ? 5 : 0,
        regen: 1,
      })
      const shot = (dx, dy, dz, hostile = true) => ({
        x: p.x + dx,
        y: p.y + dy,
        z: p.z + dz,
        hostile,
        r: 0.1,
      })
      const keep = [shot(0, 0, radius + 0.001), shot(5, 5, 0), shot(1, 0, 0, false)]
      const beam = { x: 0 }
      g.shots = [shot(0, 0, -2), shot(0, radius, 0), shot(4, 3, 0), ...keep]
      g.beams = [beam]
      assert.equal(g.useBomb(p), true)
      assert.deepEqual(g.shots, keep)
      assert.deepEqual(g.beams, [beam])
      assert.equal(p.shield, broken ? forceShieldMax(p) : 12)
      assert.equal(p.odT, broken ? 0 : OD_TIME)
      assert.equal(p.od, 71)
      assert.equal(p.bombs, 2)
      assert.equal(p.force, 'attached')
      assert.equal(p.forceT, 0)
      assert.equal(g.team[0].odT, 0)
      assert.equal(g.team[0].bombs, 3)
      const burst = events.find((e) => e.k === 'force').v
      assert.deepEqual([burst.repaired, burst.cleared, burst.radius], [broken, 3, radius])
      assert.equal(events.filter((e) => e.k === 'overdrive').length, broken ? 0 : 1)
      if (!broken) {
        assert.equal(aegisAction(p), '自动')
        // Game-time expiry should not zero an earned meter or bank any manual taps.
        for (let i = 0; i < 5 * hz + 2; i++) g.updatePilot(p, { chargeEdge: i < hz * 4 }, dt)
        assert.equal(p.odT, 0)
        assert.ok(events.some((e) => e.k === 'odEnd'))
        assert.equal(p.chargeQueued, false)
        assert.equal(p.od, 71)
        assert.equal(p.charging, false)
      }
      // A held button spends one stock. Mashing it refreshes the interval,
      // but must not trigger two near-simultaneous OD salvos.
      g.updatePilot(p, { bomb: true }, dt)
      const fired = events.filter((e) => e.k === 'lance').length
      for (let i = 0; i < 3; i++) g.updatePilot(p, { bomb: true }, dt)
      assert.equal(p.bombs, 1)
      g.updatePilot(p, {}, dt)
      g.updatePilot(p, { bomb: true }, dt)
      assert.equal(p.bombs, 0)
      assert.equal(events.filter((e) => e.k === 'lance').length, fired)
      g.shots = [shot(0, 0, 1)]
      assert.equal(g.useBomb(p), false)
      assert.equal(g.shots.length, 1)
      checks++
    }
  }
console.log('PASS', checks, 'Aegis charge cadence, OD, purge sphere, team isolation, repair and stock')
