import assert from 'node:assert/strict'
import { Flight, wingCount } from '../src/sim.js'

const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps
function target(g, { big = false, z = 20, hp = 100 } = {}) {
  const a = g.uidFor({
    kind: 0,
    typeId: 0,
    heavy: false,
    big,
    deployed: true,
    x: 0,
    y: 0,
    z,
    t: 0,
    hp,
    max: hp,
    r: 0.79,
    fire: 99,
  })
  g.actors = [a]
  return a
}
function flight(code = 0, notify = () => {}) {
  const g = new Flight({ codes: [code] }, notify)
  g.entry = 0
  g.lesson = null
  g.phase = 'run'
  g.focus = g.slow = 0
  return g
}

// D6: a picked-up weapon survives well past the old 18 second timer.
{
  const g = new Flight({ codes: [0], practice: true, range: true }),
    p = g.team[0]
  g.drop('spread', 0, 0, 1)
  g.step(1 / 60)
  assert.equal(p.weapon, 1, 'weapon pickup mounts immediately')
  for (let i = 0; i < 60 * 22; i++) {
    p.fire = 0
    g.updatePilot(p, {}, 1 / 60)
  }
  assert.equal(p.weapon, 1, 'permanent weapon must not expire back to standard')
  assert.equal(p.ammo, undefined, 'permanent weapons have no ammo clock')
}

// D6: manual switching persists and never auto-downgrades.
{
  const g = flight(),
    p = g.team[0]
  for (const weapon of [1, 3, 2, 0]) {
    p.weapon = weapon
    for (let i = 0; i < 60 * 5; i++) g.updatePilot(p, {}, 1 / 60)
    assert.equal(p.weapon, weapon)
  }
}

// D6: new run and death reset to the standard weapon, while stage clear keeps it.
{
  const g = flight(),
    p = g.team[0]
  assert.equal(p.weapon, 0, 'a fresh Flight starts on standard fire')
  p.weapon = 2
  g.next(0)
  assert.equal(p.weapon, 2, 'stage transition preserves the permanent loadout')
  g.saveRally()
  g.phase = 'lost'
  g.retry()
  assert.equal(g.team[0].weapon, 0, 'death downgrades back to standard fire')
  assert.equal(g.team[0].beam, null, 'death clears any live beam')
}

// D7: laser is a continuous beam without any weapon-2 piercing projectile.
{
  const g = flight(),
    p = g.team[0],
    a = target(g)
  Object.assign(p, { weapon: 2, level: 5, fire: 0 })
  for (let i = 0; i < 90; i++) g.updatePilot(p, {}, 1 / 60)
  assert.equal(g.shots.filter((o) => !o.hostile && o.weapon === 2).length, 0)
  assert.equal(p.beam.segments.length, wingCount(p) + 1)
  assert.ok(a.hp < 100, 'sustained beam damages the target')
  assert.ok(a.hp > 0, 'tick damage stays incremental')
}

// D7: tick cadence is 0.08 / skin.laserRate and boss damage is x0.7.
{
  const one = (big) => {
    const g = flight(),
      p = g.team[0],
      a = target(g, { big })
    p.weapon = 2
    const before = a.hp
    g.updatePilot(p, {}, 1 / 60)
    return before - a.hp
  }
  const normal = one(false),
    boss = one(true)
  assert.ok(normal > 0)
  assert.ok(close(boss / normal, 0.7), 'boss takes ~70% of beam tick damage')

  const cadence = (code, level) => {
    const g = flight(code),
      p = g.team[0],
      a = target(g)
    Object.assign(p, { weapon: 2, level })
    let ticks = 0,
      last = a.hp
    for (let i = 0; i < 60; i++) {
      g.updatePilot(p, {}, 1 / 60)
      if (a.hp < last - 1e-9) ticks++
      last = a.hp
    }
    return ticks
  }
  assert.ok(cadence(3, 1) >= 12, 'AEGIS default laserRate ticks near 12.5 Hz')
  assert.ok(cadence(1, 1) > cadence(3, 1), 'STARFALL skin laserRate accelerates ticks')
}

// D7: the beam uses 3D depth/lock selection, not a 2D screen column.
{
  for (const fixture of [
    { z: -5, big: false },
    { z: 80, big: true },
  ]) {
    const g = flight(),
      p = g.team[0],
      a = target(g, fixture)
    p.weapon = 2
    for (let i = 0; i < 60; i++) g.updatePilot(p, {}, 1 / 60)
    assert.equal(a.hp, a.max, 'targets behind or beyond the 3D lock gate are ignored')
    assert.equal(p.beam.segments[0].target, 0)
  }
}

// D7: switching away, dying and leaving the active phase all stop the beam.
{
  const g = flight(),
    p = g.team[0],
    a = target(g)
  p.weapon = 2
  g.updatePilot(p, {}, 1 / 60)
  assert.ok(p.beam)
  const stopped = a.hp
  p.weapon = 1
  p.fire = 0
  a.hp = a.max
  g.updatePilot(p, {}, 1 / 60)
  assert.equal(p.beam, null)
  assert.equal(a.hp, a.max, 'switching off the laser stops its damage')
  assert.equal(g.shots.filter((o) => !o.hostile && o.weapon === 2).length, 0)

  p.weapon = 2
  a.hp = a.max
  g.updatePilot(p, {}, 1 / 60)
  assert.ok(p.beam)
  assert.ok(a.hp < stopped + 1e-9)
  a.hp = a.max
  p.hp = 0
  g.updatePilot(p, {}, 1 / 60)
  assert.equal(p.beam, null)
  assert.equal(a.hp, a.max, 'death stops the beam before the next tick')
}

// D7 + D4: AEGIS laser is continuous when firing, but the legacy charge
// state holds normal fire until the charged shot is released.
{
  const events = [],
    g = flight(3, (k) => events.push(k)),
    p = g.team[0]
  p.weapon = 2
  g.updatePilot(p, { charge: false }, 1 / 60)
  assert.ok(p.beam, 'AEGIS laser fires continuously when not charging')
  g.updatePilot(p, { charge: true }, 1 / 60)
  assert.ok(p.charging, 'a C press starts the charge')
  assert.equal(p.beam, null, 'charging holds normal fire')
  p.charge = 0.999
  for (let i = 0; i < 40; i++) g.updatePilot(p, { charge: true }, 1 / 60)
  assert.ok(events.includes('lance'), 'the full charge auto-releases')
  assert.equal(p.charge, 0)
  assert.equal(p.charging, false)
  g.updatePilot(p, { charge: false }, 1 / 60)
  assert.ok(p.beam, 'the continuous laser resumes after the charged shot')
}

console.log('PASS permanent weapons, continuous laser beam, tick/boss/depth and reset semantics')
