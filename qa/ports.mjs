import { Flight, wingCount, wingOffset } from '../src/sim.js'
import assert from 'node:assert/strict'

function fire(type, level, variant, weapon, cast = 0) {
  const g = new Flight({ codes: [type * 3 + variant] }),
    p = g.team[0]
  Object.assign(p, { level, weapon, fire: 0, cast })
  g.entry = 0
  g.lesson = null
  g.phase = 'run'
  g.focus = g.slow = 0
  g.shots = []
  g.updatePilot(p, {}, 1 / 60)
  return { g, p }
}

// Every visible wingman fires in every weapon mode, and main-gun origins stay
// symmetric around the hull centreline. Total projectile weapon damage is unchanged.
// Weapon 2 (laser) is a continuous beam, so it is asserted through beam segments
// and must not leave a legacy piercing projectile behind.
for (const type of [0, 1, 2])
  for (const variant of [0, 2])
    for (const level of [1, 2, 5, 8])
      for (const weapon of [0, 1, 2, 3])
        for (const cast of type === 2 ? [0, 1.5] : [0]) {
          const { g, p } = fire(type, level, variant, weapon, cast),
            wings = wingCount(p)
          if (weapon === 2) {
            assert.equal(g.shots.length, 0, 'laser must not emit weapon-2 projectiles')
            assert.ok(p.beam, 'laser exposes live beam segments')
            assert.equal(p.beam.segments.length, wings + 1, 'one beam per visible port')
            for (let j = 0; j < wings; j++)
              assert.equal(p.beam.segments[j].x - p.x, wingOffset(j), 'wing beam origin')
            const mainXs = p.beam.segments.slice(wings).map((o) => o.x - p.x)
            assert.equal(mainXs.length, 1, 'laser keeps one centre beam')
            assert.ok(Math.abs(mainXs[0]) < 1e-9, 'centre beam is on the hull centreline')
            continue
          }
          const total = g.shots.length,
            main = total - wings
          assert.ok(main >= 1, 'main guns must fire')
          for (let j = 0; j < wings; j++) assert.equal(g.shots[j].x - p.x, wingOffset(j))
          const mainXs = g.shots.slice(wings).map((o) => o.x - p.x)
          assert.ok(Math.abs(mainXs.reduce((a, b) => a + b, 0)) < 1e-9, 'main origins symmetric')
          assert.ok(
            Math.abs(mainXs[0] + mainXs.at(-1)) < 1e-9,
            'outer main origins mirrored',
          )
          const tier = Math.min(3, Math.floor(level / 2)),
            extra =
              type === 0 ? variant : type === 2 && cast > 0 ? [2, 1, 4][variant] : 0,
            base = 2 + tier + extra,
            expected =
              base *
              [1, 1.2, 0.91, 2.12][weapon] *
              (1 + level * 0.1) *
              (type === 0 ? [1, 0.87, 0.76][variant] : 1) *
              (type === 2 && cast ? 1 + p.skin.cloakBuff * 0.7 : 1),
            shots = Math.max(
              weapon === 1 ? base + 4 : weapon === 3 ? Math.ceil(base / 2) : base,
              wings + 1,
            )
          assert.equal(total, shots, 'one port per wingman with a centre gun reserved')
          const damage = g.shots.reduce((a, o) => a + o.damage, 0)
          assert.ok(Math.abs(damage - expected) < 1e-6, 'weapon damage budget preserved')
        }

// VECTOR's four wingmen are all present once the level unlocks them.
for (const [level, count] of [
  [1, 0],
  [2, 2],
  [5, 4],
  [8, 4],
])
  assert.equal(wingCount({ type: 0, level, variant: 0 }), count)
assert.deepEqual([0, 1, 2, 3].map(wingOffset), [1.93, -1.93, 3.09, -3.09])
console.log('PASS wing firing ports, symmetric main guns, damage budget and laser beam ports')
