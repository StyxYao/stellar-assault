import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Flight, scaleAt, wingCount } from '../src/sim.js'
import { beamStyle } from '../src/ion19.js'
import { spectra } from '../src/spectra.js'

const dt = 1 / 60
for (let i = 0; i < 8; i++)
  for (const wing of [false, true]) {
    const before = (0.16 + i * 0.095 + i * i * 0.004) * (wing ? 0.5 : 1)
    const ratio = beamStyle(i + 1, false, wing).radius / before
    assert.ok(ratio >= 1.5 - 1e-6 && ratio <= 2)
    assert.equal(beamStyle(i + 1, true, wing).radius, 2.08 * (wing ? 0.5 : 1))
  }
function make(code, weapon, level, od) {
  const g = new Flight({ codes: [code] })
  g.entry = 0
  const p = g.team[0]
  Object.assign(p, { weapon, level, odT: od ? 5 : 0 })
  g.updatePilot(p, {}, dt)
  return { g, p }
}
for (const code of [6, 7, 8])
  for (let weapon = 0; weapon < 4; weapon++)
    for (let level = 1; level <= 8; level++) {
      const { g, p } = make(code, weapon, level, true)
      const plain = make(code, weapon, level, false)
      assert.equal(p.clones.length, 5)
      assert.ok(p.clones.every((c) => c.od))
      assert.equal(p.odLinks, null)
      if (weapon === 2) {
        assert.equal(p.beam.od, false)
        assert.equal(p.beam.segments.length, 1 + wingCount(p))
        assert.deepEqual(p.beam, plain.p.beam)
      } else {
        assert.ok(g.shots.length > 0)
        assert.ok(g.shots.every((s) => !s.charged && !s.od && !s.row))
        const shape = ({ weapon, x, y, z, vx, vy, vz, charged, od }) => [
          weapon,
          x,
          y,
          z,
          vx,
          vy,
          vz,
          charged,
          od,
        ]
        assert.deepEqual(g.shots.map(shape), plain.g.shots.map(shape))
        const budget = (g) => g.shots.reduce((v, s) => v + s.damage, 0)
        assert.ok(Math.abs(budget(g) / budget(plain.g) - 1.2) < 1e-6)
      }
    }

globalThis.ASSETS = { dart20: 'data:;base64,' + readFileSync('art/dart20.bin').toString('base64') }
const root = new T.Group(),
  optics = spectra(root),
  bank = root.getObjectByName('phase29')
const draw = (g, calm = false) => optics.draw(g, g.timer, dt, { quality: 1, calm })
const { g, p } = make(0, 2, 1, false)
const target = (x, z) => g.actors.push(g.uidFor({ x, y: 0, z, r: 0.85, hp: 700, max: 700 }))
target(0.61, 25)
p.laserTick = 0
g.updatePilot(p, {}, dt)
draw(g)
assert.equal(bank.count, 1)
const mat = new T.Matrix4()
bank.getMatrixAt(0, mat)
const hit = p.beam.segments.at(-1),
  f = scaleAt(hit.tz)
assert.equal(hit.tz, 25)
assert.notEqual(hit.tx, 0.61)
assert.ok(
  new T.Vector3().setFromMatrixPosition(mat).distanceTo(new T.Vector3(hit.tx * f, hit.ty * f, -hit.tz)) <
    1e-6,
)
g.actors = []
g.updatePilot(p, {}, dt)
draw(g)
assert.equal(bank.count, 0)
const aegis = make(3, 2, 1, false)
target(0, 12)
target(0, 28)
aegis.g.actors = g.actors
aegis.p.charge = 1
aegis.g.aegisRelease(aegis.p)
draw(aegis.g)
assert.equal(bank.count, 2)
for (const calm of [true, false]) {
  const { g, p } = make(7, 0, 1, true)
  g.phantomClones(p, 1)
  draw(g, calm)
  assert.equal(bank.count, 6)
  assert.equal(bank.geometry.attributes.phaseData.getY(0), 2)
  assert.equal(bank.geometry.attributes.phaseData.getY(5), 1)
  for (const c of p.clones) c.age = 0.6
  draw(g, calm)
  assert.equal(bank.count, 0)
  p.odT = dt
  g.updatePilot(p, {}, dt)
  draw(g, calm)
  assert.equal(bank.count, 5)
  assert.equal(bank.geometry.attributes.phaseData.getY(0), 4)
  p.clones[0].hp = 0
  g.updatePilot(p, {}, dt)
  draw(g, calm)
  assert.equal(bank.count, 6)
  assert.equal(bank.geometry.attributes.phaseData.getY(5), 3)
  for (let j = 0; j < 24; j++) draw(g, calm)
  assert.equal(bank.count, 0)
}
console.log(
  'PASS 96 PHANTOM loadouts, all beam tiers, exact impact anchors, piercing contacts and six simultaneous arrivals/exits',
)
