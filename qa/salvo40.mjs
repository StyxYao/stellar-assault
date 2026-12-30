import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'

const near = (v, w) => assert.ok(Math.abs(v - w) < 1e-7, v + ' vs ' + w)
function rig(code, weapon, level = 8) {
  const bursts = []
  const g = new Flight({ codes: [code], calm: true, cinema: false }, (k, o) => {
    if (k === 'railBurst40') bursts.push(o)
  })
  g.nextWave = Infinity
  const p = g.team[0]
  Object.assign(p, { level, weapon, grace: 500 })
  return { g, p, bursts }
}

// Compare to measured Alpha 39 rack periods. Cumulative error must stay
// below one simulation step, including the 43 1/3-tick AEGIS interval.
for (const hz of [30, 60, 120])
  for (let code = 0; code < 9; code++) {
    for (const mode of ['normal', 'rapid', 'riposte', 'odT', 'clone']) {
      const { g, p } = rig(code, 3)
      const clone = mode === 'clone',
        aegis = p.type === 1
      if ((clone && p.type !== 2) || (mode === 'odT' && aegis)) continue
      if (clone) g.phantomClones(p, 1)
      else if (mode !== 'normal') p[mode] = 20
      const old = clone ? 39 : mode === 'normal' ? (aegis ? 26 : 24) : mode === 'odT' ? 13 : aegis ? 16 : 15
      const ticks = []
      for (let i = 0; i < 7 * hz; i++) {
        g.updatePilot(p, {}, 1 / hz)
        if (g.shots.some((s) => s.weapon === 3 && !!s.clone === clone)) ticks.push(i)
        g.shots = []
      }
      assert.ok(ticks.length >= 6)
      for (let i = 1; i < ticks.length; i++)
        assert.equal(
          ticks[i] - ticks[0],
          Math.ceil((i * old * hz) / (60 * 0.6) - 1e-8),
          [code, mode, hz, i].join('/'),
        )
    }
  }

// Use one real spawned round and let the normal collision pass retire it.
function impact(code, level, kind = 'body', extras = [{}], direct = {}) {
  const { g, p, bursts } = rig(code, 0, level)
  if (kind === 'clone') {
    g.phantomClones(p, 1)
    p.level = 1
    g.fireClone(p, p.clones[0])
  } else if (kind === 'force') {
    p.charge = 1
    g.aegisRelease(p)
    g.aegisFireNBurst(p)
  } else {
    if (kind === 'od') p.odT = 5
    g.updatePilot(p, {}, 1 / 60)
  }
  const shot = g.shots.find((s) => !!s.wing === (kind === 'wing'))
  assert.ok(shot.rail29 && shot.damage > 0)
  assert.equal(shot.level, level)
  const x = shot.x + shot.vx / 60,
    y = shot.y + shot.vy / 60,
    z = shot.z + shot.vz / 60
  const units = [direct, ...extras].map(({ dx = 0, dy = 0, dz = 0, ...flags }) =>
    g.uidFor({ x: x + dx, y: y + dy, z: z + dz, dummy: true, hp: 500, max: 500, r: 0.2, t: 0, ...flags }),
  )
  if (direct.echo != null) g.boss = { guard: 0 }
  g.actors = units
  g.shots = [shot]
  p.weapon = 1
  p.level = 1
  p.nBurstLeft = 0
  p.fire = 5
  g.step(1 / 60)
  assert.ok(shot.dead && !g.shots.includes(shot))
  assert.equal(bursts.length, 1)
  const radius = 1.2 + 0.2 * (level - 1)
  assert.deepEqual(bursts[0], {
    x,
    y,
    z,
    radius,
    level,
    echo: direct.echo,
    wing: kind === 'wing',
    od: kind === 'od' && code < 6,
  })
  const damage = units.map((a) => (500 - a.hp) / shot.damage)
  near(damage[0], 1)
  return damage.slice(1)
}
for (let code = 0; code < 9; code++)
  for (let level = 1; level <= 8; level++) {
    const radius = 1.2 + 0.2 * (level - 1)
    for (const kind of [
      'body',
      'od',
      ...(code < 3 && level >= 2 ? ['wing'] : code >= 3 && code < 6 ? ['force'] : code >= 6 ? ['clone'] : []),
    ]) {
      const [a, b, c, d] = impact(code, level, kind, [
        { dx: radius * 0.3 },
        { dy: radius * 0.8 },
        { dz: radius + 0.001 },
        { dx: radius * 1.1 },
      ])
      near(a, 0.55 * 0.7)
      near(b, 0.55 * 0.2)
      near(c, 0)
      near(d, 0)
    }
  }
for (const flags of [{ big: true }, { node: true }, { mini: true }]) {
  const [a, b, c] = impact(0, 8, 'body', [
    { dx: 1, ...flags },
    { dx: 1.1, node: true },
    { dx: 1.2, big: true },
  ])
  near(a, 0.55 * (1 - 1 / 2.6))
  near(b, 0)
  near(c, 0)
  const [other, light] = impact(0, 8, 'body', [{ dx: 1, node: true }, { dx: 1 }], flags)
  near(other, 0)
  assert.ok(light > 0)
}
near(impact(0, 8, 'body', [{ node: true }], { node: true, echo: 3 })[0], 0)
near(
  impact(
    3,
    8,
    'body',
    Array.from({ length: 10 }, () => ({ dx: 0.1 })),
  ).reduce((a, b) => a + b, 0),
  0.55,
)
console.log(
  'PASS 9 hulls, 30/60/120 Hz rack timings, rail falloff, Force, OD, wings, clones, major-part exclusion and damage cap',
)
