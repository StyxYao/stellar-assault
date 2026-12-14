import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { gap, aperture, assemble, incoming } from '../src/encounters.js'
for (const code of [0, 3, 6]) {
  for (const fps of [30, 60, 120]) {
    let pickup = 0
    const g = new Flight({ cinema: false, codes: [code], stage: 4 }, (k) => {
      if (k === 'resonate') pickup++
    })
    g.spawnBoss()
    g.boss.z = 36
    g.hit(g.boss, 1e6)
    const b = g.boss,
      p = g.team[0],
      point = gap(aperture(b), 1)
    assert.ok(b.crystal)
    assert.equal(pickup, 0)
    p.energy = 0
    p.fire = 100
    for (let step = 0; step < 5 * fps; step++) g.step(1 / fps, [{ tx: point.x, ty: point.y }])
    assert.equal(pickup, 1)
    assert.equal(g.damage, 0)
    assert(p.riposte > 0)
    g.hit(b, 1e6)
    assert.equal(g.phase, 'run')
    assert.equal(g.boss.guard, 5)
    assert.equal(g.allies.length, 0)
    const shield = g.boss
    for (const i of [2, 0, 4, 3, 1]) {
      const node = g.actors.find((o) => o.echo === i)
      g.hit(node, 1e4)
      g.hit(node, 1e4)
      assert.equal(g.allies.length, 5 - shield.guard)
      if (shield.guard > 0) assert.ok(g.actors.some((o) => o.echo === incoming(g, shield) && o.hp > 0))
    }
    const helper = g.allies[0]
    helper.block = 0
    g.shoot({ x: helper.x, y: helper.y, z: helper.z + 3 }, helper.x, helper.y, 16)
    g.step(1 / fps)
    assert(helper.intercept)
    assert(!g.shots.some((o) => o.hostile))
    p.fire = 300
    for (let j = 0; j < fps * 2; j++) g.step(1 / fps)
    assert(shield.hp < shield.max)
    assert(g.shots.filter((o) => o.timeline).every((o) => o.charged === false))
    g.retry()
    assert.equal(g.allies.length, 0)
    assert.equal(g.boss.guard, 5)
    g.begin(0)
    assert(!g.beyond && !g.merging)
  }
}
console.log('PASS 30/60/120 Hz, charge gates, skip, non-sequential release, parry, assists and reset')
