import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { spectra } from '../src/spectra.js'
import { Flight, wingOffset } from '../src/sim.js'
import { beamStyle } from '../src/ion19.js'
import { aegisChargeSeconds, cloneCap, forceShieldMax, pilotDamage } from '../src/arsenal.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b)
function flight(code, level, weapon, od = false) {
  const g = new Flight({ codes: [code] })
  g.entry = 0
  const p = g.team[0]
  Object.assign(p, { weapon, level, odT: od ? 4 : 0, x: 1.2, y: -0.7 })
  return { g, p }
}
const dt = 1 / 60
const mainDamage = []
for (let code = 0; code < 9; code++) {
  const vector = code < 3
  for (let level = 1; level <= 8; level++) {
    const wings = !vector || level === 1 ? 0 : level < 5 ? 2 : 4
    const tier = Math.min(3, Math.floor(level / 2))
    for (const weapon of [0, 1, 2, 3]) {
      const { g, p } = flight(code, level, weapon)
      if (weapon === 2) {
        // Five independent lanes at different depths, each with a grazing contact.
        for (let j = 0; j <= wings; j++)
          g.actors.push(
            g.uidFor({
              x: p.x + (j < wings ? wingOffset(j) : 0) + 0.12,
              y: p.y,
              z: 9 + 6 * j,
              r: 0.24,
              hp: 500,
              max: 500,
              dummy: true,
            }),
          )
        g.laserFire(p, dt)
        assert.equal(p.beam.segments.length, 1 + wings)
        const damage = 500 - g.actors.at(-1).hp
        near(damage, (2 + tier) * 0.455 * (1 + level / 10) * ([1, 1.2, 1.4][code] ?? 1))
        p.beam.segments.forEach((s, i) => {
          near(s.tx, s.x)
          near(s.ty, s.y)
          near(s.tz, g.actors[i].z)
          near(500 - g.actors[i].hp, damage * (i < wings ? 0.3 : 1))
        })
        for (const od of [false, true])
          near(beamStyle(level, od, true).radius, 0.5 * beamStyle(level, od, false).radius)
        continue
      }
      g.updatePilot(p, {}, dt)
      const aux = g.shots.filter((s) => s.wing)
      const main = g.shots.filter((s) => !s.wing)
      assert.equal(aux.length, wings)
      const guns = 2 + tier + (vector ? code : 0)
      assert.equal(main.length, weapon === 3 ? 3 + level : guns + (weapon === 1 ? 4 : 0))
      aux.forEach((s, i) => {
        near(s.x, p.x + wingOffset(i))
        assert.equal(s.vx, 0)
        assert.equal(s.vy, 0)
        near(s.damage, 0.3 * main[0].damage)
      })
      if (level === 8 && weapon === 0 && vector) {
        assert.equal(p.max, 5 - code)
        mainDamage.push(main.reduce((sum, s) => sum + s.damage, 0))
      }
    }
  }
}
near(mainDamage[1] / mainDamage[0], 1.44)
near(mainDamage[2] / mainDamage[0], 1.96)

// Check well beyond the old 42-unit convergence plane. Spread still
// fans from the hull, while every auxiliary remains in its own lane.
for (const weapon of [0, 1]) {
  const { g, p } = flight(0, 8, weapon)
  g.updatePilot(p, {}, dt)
  const aux = g.shots.filter((s) => s.wing)
  const launch = aux.map((s) => s.x)
  g.nextWave = g.spawnTime = Infinity
  p.fire = 99
  for (let i = 0; i < 40; i++) g.step(dt)
  aux.forEach((s, i) => {
    assert.ok(s.z > 50)
    near(s.x, launch[i])
  })
}

// A lone auxiliary contact must never receive full damage or seed an OD chain.
for (const od of [false, true]) {
  const { g, p } = flight(0, 8, 2, od)
  for (const offset of [wingOffset(0), 5.6])
    g.actors.push(g.uidFor({ x: p.x + offset, y: p.y, z: 24, r: 0.2, hp: 100, max: 100, dummy: true }))
  g.laserFire(p, dt)
  near(100 - g.actors[0].hp, 5 * 0.455 * 1.8 * 0.3 * (od ? 1.2 : 1))
  assert.equal(g.actors[1].hp, 100)
  assert.ok(!p.odLinks?.length)
}
for (const hz of [30, 60, 120])
  for (const code of [0, 1, 2]) {
    const { g, p } = flight(code, 8, 2)
    const a = g.uidFor({ x: p.x, y: p.y, z: 20, r: 0.24, hp: 10000, max: 10000, dummy: true })
    g.actors.push(a)
    for (let i = 0; i < hz * 4; i++) g.laserFire(p, 1 / hz)
    near(10000 - a.hp, 50 * [1, 1.2, 1.4][code] ** 2 * 5 * 0.455 * 1.8)
  }
const aegis = [3, 4, 5].map((code) => flight(code, 8, 0).p)
assert.deepEqual(aegis.map(forceShieldMax), [36, 22, 41])
for (let i = 0; i < 3; i++) {
  near(aegisChargeSeconds(aegis[i]) / aegisChargeSeconds(aegis[0]), [1, 1.2, 0.7][i])
  const { p } = flight(6 + i, 8, 0)
  p.cloak = 1
  near(pilotDamage(p), [1.5, 2.5, 1.5][i])
  assert.equal(cloneCap(p), [2, 1, 4][i])
}
// Read the actual instance buffers for bolts, beams and missile exhaust.
globalThis.ASSETS = { dart20: 'data:;base64,' + readFileSync('art/dart20.bin').toString('base64') }
const root = new T.Group()
const optics = spectra(root)
const tracers = root.getObjectByName('tracers34').geometry.attributes
let ion
root.traverse((o) => {
  if (o.geometry?.attributes.iA && o.geometry.attributes.iD) ion = o
})
assert.ok(ion)
assert.equal(ion.geometry.attributes.position.count, 4, 'beam uses only the muzzle and hit endpoints')
for (const weapon of [0, 1, 2, 3]) {
  const { g, p } = flight(0, 8, weapon)
  g.updatePilot(p, {}, dt)
  for (const shot of g.shots) shot.z = 16
  optics.draw(g, g.timer, dt, { quality: 0, calm: true })
  if (weapon === 2) {
    const origins = ion.geometry.attributes.iA
    near(origins.getW(0), 0.5 * origins.getW(4))
  } else {
    near(tracers.params.getX(0), 0.5 * tracers.params.getX(4))
    if (weapon !== 3) {
      const span = (i) => tracers.startPos.getZ(i) - tracers.endPos.getZ(i)
      near(span(0), 0.5 * span(4))
    }
  }
}
console.log(
  'PASS 288 loadouts, independent wing damage, OD isolation, beam cadence at 30/60/120 Hz, main rail damage',
  mainDamage,
)
