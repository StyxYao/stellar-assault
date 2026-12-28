import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import {
  AEGIS_CHARGE_BASE_DAMAGE,
  aegisChargeSeconds,
  aegisPower,
  forceShieldMax,
} from '../src/arsenal.js'

const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps
function flight(codes = [0]) {
  const g = new Flight({ codes }),
    p = g.team[0]
  g.entry = 0
  g.lesson = null
  g.phase = 'run'
  g.focus = g.slow = 0
  g.nextWave = g.spawnTime = Infinity
  return { g, p }
}
function target(g, { x = 0, y = 0, z = 20, hp = 500, big = false } = {}) {
  const a = g.uidFor({
    kind: 0,
    typeId: 0,
    heavy: false,
    big,
    deployed: true,
    x,
    y,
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

// D2: OD is per pilot, fills from the five-chain, and grants invulnerability.
{
  const { g, p } = flight()
  assert.equal(p.od, 0)
  assert.equal(p.odT, 0)
  p.od = 95
  g.addWave()
  for (const a of g.actors.slice(0, 5)) g.hit(a, 300)
  assert.equal(p.odT, 5, 'a full OD gauge enters five seconds of overdrive')
  assert.equal(p.od, 0)
  p.grace = 0
  const hp = p.hp
  g.hurt(p)
  assert.equal(p.hp, hp, 'OD skips damage')
  for (let i = 0; i < 310; i++) g.updatePilot(p, {}, 1 / 60)
  assert.equal(p.odT, 0, 'OD expires on its own')
}
// D2: per player, and further charge only extends an active OD.
{
  const g = new Flight({ codes: [0, 3] }),
    p0 = g.team[0],
    p1 = g.team[1]
  g.entry = 0
  g.lesson = null
  g.phase = 'run'
  g.nextWave = g.spawnTime = Infinity
  p0.od = 95
  g.addWave()
  for (const a of g.actors.slice(0, 5)) g.hit(a, 300)
  assert.equal(p0.odT, 5)
  assert.equal(p1.od, 12, 'the second pilot keeps their own OD gauge')
  assert.equal(p1.odT, 0)
  const h = flight()
  h.p.odT = 2
  h.g.gainOd(h.p, 50)
  assert.ok(close(h.p.odT, 3), 'charging while active extends OD by 2% per point')
}
// D2: OD damage x1.2 and VECTOR's special main-gun shapes keep the budget.
{
  const { g, p } = flight()
  target(g)
  Object.assign(p, { level: 1, weapon: 0, fire: 0 })
  g.updatePilot(p, {}, 1 / 60)
  const normal = g.shots.reduce((s, o) => s + o.damage, 0)
  assert.equal(g.shots.length, 2)
  g.shots = []
  p.fire = 0
  p.odT = 5
  g.updatePilot(p, {}, 1 / 60)
  assert.equal(g.shots.length, 17, 'OD standard shape is 3x5 plus two side shots')
  const over = g.shots.reduce((s, o) => s + o.damage, 0)
  assert.ok(close(over, normal * 1.2), 'OD adds exactly x1.2 to the volley budget')
}
for (const [weapon, count] of [
  [0, 21],
  [1, 22],
  [3, 20],
]) {
  const { g, p } = flight()
  target(g)
  Object.assign(p, { level: 5, weapon, fire: 0, odT: 5 })
  g.updatePilot(p, {}, 1 / 60)
  assert.equal(g.shots.length, count, 'VECTOR OD shape ' + weapon)
}
// D2: VECTOR OD laser chains to a nearby actor that is outside the normal lock.
{
  const { g, p } = flight(),
    a = target(g),
    b = g.uidFor({
      kind: 0,
      typeId: 0,
      heavy: false,
      big: false,
      deployed: true,
      x: 5,
      y: 0,
      z: 20,
      t: 0,
      hp: 500,
      max: 500,
      r: 0.79,
      fire: 99,
    })
  g.actors.push(b)
  Object.assign(p, { level: 5, weapon: 2, fire: 0, laserTick: 0 })
  g.updatePilot(p, {}, 1 / 60)
  assert.ok(a.hp < a.max)
  assert.equal(b.hp, b.max, 'without OD only straight beam intersections count')
  a.hp = a.max
  b.hp = b.max
  p.laserTick = 0
  p.odT = 5
  g.updatePilot(p, {}, 1 / 60)
  assert.ok(a.hp < a.max)
  assert.ok(b.hp < b.max, 'OD laser refracts to the nearby actor')
  assert.ok(p.odLinks?.length, 'chain links are exposed for the spectrum renderer')
}
// D2/D5: PHANTOM's body keeps normal fire during OD; clones own the extra shots.
{
  const { g, p } = flight([6])
  target(g)
  Object.assign(p, { level: 1, weapon: 0, fire: 0, od: 99 })
  g.gainOd(p, 12)
  g.updatePilot(p, {}, 1 / 60)
  assert.equal(
    g.shots.filter((o) => !o.hostile).length,
    2,
    'PHANTOM body must not switch to the VECTOR OD barrage',
  )
  assert.equal(p.clones.filter((c) => c.od).length, 5)
}
// D2: AEGIS OD auto-charges while normal fire is held.
{
  const a = flight([3])
  target(a.g)
  Object.assign(a.p, { level: 5, weapon: 2, fire: 0, od: 99 })
  a.g.gainOd(a.p, 12)
  const before = a.g.actors[0].hp
  for (let i = 0; i < 10; i++) a.g.updatePilot(a.p, {}, 1 / 60)
  assert.equal(a.p.beam, null, 'OD holds the normal laser')
  assert.ok(a.g.actors[0].hp < before, 'OD auto charged cannon still damages')
  const b = flight([3])
  target(b.g)
  Object.assign(b.p, { level: 5, weapon: 0, fire: 0, od: 99 })
  b.g.gainOd(b.p, 12)
  b.g.updatePilot(b.p, {}, 1 / 60)
  assert.ok(b.g.shots.length > 0, 'OD auto charged cannon fires standard bursts')
}
// D3: VECTOR bomb stock, clearing, damage and grace.
{
  const { g, p } = flight(),
    a = target(g)
  a.hp = 500
  g.addWave()
  g.actors.push(a)
  g.shots.push(
    { hostile: true, x: p.x, y: p.y, z: 5, vx: 0, vy: 0, vz: -20, r: 0.32 },
    { hostile: true, x: p.x, y: p.y, z: 5, vx: 0, vy: 0, vz: -20, r: 0.32 },
  )
  g.beams.push({ type: 5, x: 0, y: 0, t: 1, life: 0.5, r: 0.5, angle: 0, total: 1, origin: [0, 0, 10], source: 0 })
  assert.equal(p.bombs, 3)
  assert.ok(g.useBomb(p))
  assert.equal(p.bombs, 2)
  assert.equal(g.shots.length, 0, 'bomb clears hostile fire')
  assert.equal(g.beams.length, 0, 'bomb clears enemy beams')
  assert.ok(a.hp < 500, 'bomb damages actors ahead')
  assert.ok(p.grace >= 0.8, 'bomb grants a short grace window')
  p.bombs = 0
  assert.equal(g.useBomb(p), false)
  p.bombs = 5
  const g2 = flight(),
    p2 = g2.p
  p2.bombs = 3
  g2.g.drop('flux', p2.x, p2.y, 1)
  g2.g.step(1 / 60, [{}])
  assert.equal(p2.bombs, 4, 'flux pickups refill the VECTOR bomb stock')
  p2.bombs = 5
  g2.g.drop('flux', p2.x, p2.y, 1)
  g2.g.step(1 / 60, [{}])
  assert.equal(p2.bombs, 5, 'VECTOR bomb cap is five')
}
// Force shield size, -8 per hit, 1.2s regen delay, 8.4/s regen and break.
{
  for (const [code, max] of [
    [3, 36],
    [4, 22],
    [5, 41],
  ]) {
    const { p } = flight([code])
    assert.equal(p.shield, max)
    assert.equal(forceShieldMax(p), max)
  }
  const { g, p } = flight([3])
  p.grace = 0
  g.hurt(p)
  assert.equal(p.shield, 28)
  assert.equal(p.regen, 1.2)
  assert.equal(p.force, 'attached')
  for (let i = 0; i < 70; i++) g.updatePilot(p, {}, 1 / 60)
  assert.equal(p.shield, 28, 'the shield does not regen inside the 1.2s delay')
  for (let i = 0; i < 60; i++) g.updatePilot(p, {}, 1 / 60)
  assert.equal(p.shield, 36, 'the shield regens after the delay')
  p.grace = 0
  p.shield = 8
  g.hurt(p)
  assert.equal(p.shield, 0)
  assert.equal(p.force, 'broken')
  assert.equal(p.forceT, 7.5)
  p.bombs = 3
  assert.ok(g.useBomb(p))
  assert.equal(p.force, 'attached')
  assert.equal(p.shield, 36)
  assert.equal(p.bombs, 2, 'restoring a broken Force consumes a bomb')
  p.grace = 0
  p.shield = 8
  g.hurt(p)
  for (let i = 0; i < 460; i++) g.updatePilot(p, {}, 1 / 60)
  assert.equal(p.force, 'attached', 'a broken Force returns after 7.5s')
  assert.ok(p.shield >= 18 && p.shield <= 20)
}
// D4: Force launch/recall state machine and lane/detached hits.
{
  const { g, p } = flight([3]),
    a = target(g)
  a.hp = 500
  g.shots.push(
    { hostile: true, x: p.x, y: p.y, z: 20, vx: 0, vy: 0, vz: -20, r: 0.32 },
    { hostile: true, x: p.x + 5, y: p.y, z: 20, vx: 0, vy: 0, vz: -20, r: 0.32 },
  )
  p.bombs = 3
  assert.ok(g.useBomb(p))
  assert.equal(p.force, 'detached')
  assert.equal(p.bombs, 2)
  assert.equal(a.hp, 340, 'the launch lane hits the target for Force damage')
  assert.equal(g.shots.length, 1, 'the launch lane clears bullets only inside its width')
  assert.ok(g.useBomb(p))
  assert.equal(p.force, 'returning')
  assert.equal(p.bombs, 2, 'recalling a Force costs no bomb')
  const b = target(g, { x: 2, y: 1, z: 20, hp: 500 })
  Object.assign(p, { force: 'detached', forceX: 2, forceY: 1, forceZ: 20, forceHits: [] })
  g.aegisForceCollide(p)
  assert.equal(b.hp, 340)
  g.aegisForceCollide(p)
  assert.equal(b.hp, 340, 'a detached Force damages each actor only once')
}
// D4: charged cannon follows the current weapon and keeps the 1.8x base.
{
  const base = AEGIS_CHARGE_BASE_DAMAGE
  assert.ok(close(base, 0.5625 * 1.8))
  const normal = flight([3])
  Object.assign(normal.p, { level: 5, weapon: 0, charge: 1, charging: true })
  const total =
    normal.g.aegisNormalDps(normal.p) *
    aegisChargeSeconds(normal.p) *
    1.35 *
    base *
    (normal.p.skin.chargeDamageMult || 1)
  normal.g.aegisRelease(normal.p)
  assert.equal(normal.p.nBurstLeft, 3)
  assert.equal(normal.p.nBurstCount, [2, 3, 4, 5][aegisPower(normal.p) - 1] * 2)
  assert.ok(close(normal.p.nBurstDamage * 3, total))
  const spread = flight([3])
  Object.assign(spread.p, { level: 5, weapon: 1, charge: 1, charging: true })
  spread.g.aegisRelease(spread.p)
  assert.equal(spread.g.shots.length, (3 + aegisPower(spread.p) * 2) * 2)
  const swarm = flight([3])
  Object.assign(swarm.p, { level: 5, weapon: 3, charge: 1, charging: true })
  swarm.g.aegisRelease(swarm.p)
  assert.equal(swarm.g.shots.length, 10)
  const beam = flight([3])
  const a = target(beam.g, { hp: 500 })
  Object.assign(beam.p, { level: 5, weapon: 2, charge: 1, charging: true })
  const beamTotal =
    beam.g.aegisNormalDps(beam.p) *
    aegisChargeSeconds(beam.p) *
    1.35 *
    base *
    (beam.p.skin.chargeDamageMult || 1)
  beam.g.aegisRelease(beam.p)
  assert.ok(close(a.hp, 500 - beamTotal))
}
// D5: phase charges, cloak lengths and clone spawn counts.
for (const [code, duration, spawned, cap] of [
  [6, 3, 1, 2],
  [7, 4, 1, 1],
  [8, 3, 2, 4],
]) {
  const { g, p } = flight([code])
  p.bombs = 3
  g.phase = 'run'
  assert.ok(g.useBomb(p))
  assert.equal(p.bombs, 2)
  assert.ok(close(p.cloak, duration))
  assert.ok(p.grace >= duration + 0.2)
  assert.equal(p.clones.length, spawned)
  assert.equal(p.cloneHp, 3)
  for (let i = 0; i < 4; i++) g.useBomb(p)
  assert.equal(p.clones.filter((c) => !c.od).length, cap, 'clone cap ' + code)
}
// D5: clone HP grows 3 -> 6 through flux pickups and updates live clones.
{
  const { g, p } = flight([6])
  p.bombs = 3
  g.phantomClones(p, 1)
  const c = p.clones[0]
  for (let i = 0; i < 3; i++) {
    g.drop('flux', p.x, p.y, 1)
    g.step(1 / 60, [{}])
  }
  assert.equal(p.cloneHp, 6)
  assert.equal(c.maxHp, 6)
  assert.equal(c.hp, 6)
  g.drop('flux', p.x, p.y, 1)
  g.step(1 / 60, [{}])
  assert.equal(p.cloneHp, 6, 'clone HP caps at six')
}
// D5: autonomous clone fire deals 70% of the pilot volley budget.
{
  const { g, p } = flight([6])
  target(g)
  Object.assign(p, { level: 5, weapon: 0, fire: 0, odT: 0, cloak: 0 })
  g.phantomClones(p, 1)
  const c = p.clones[0]
  c.spawn = 0
  c.fire = 0
  g.shots = []
  g.updateClones(p, 1 / 60)
  const total = g.shots.filter((o) => o.clone === c.id).reduce((s, o) => s + o.damage, 0)
  assert.ok(close(total, 4 * 1.5 * 0.7), 'clone volley is 70% of the pilot normal volley')
}
// D5: clone hit takes one HP and gets one second of invulnerability.
{
  const { g, p } = flight([6])
  g.phantomClones(p, 1)
  const c = p.clones[0]
  c.spawn = 0
  c.fire = 999
  g.shots.push({ hostile: true, x: c.x, y: c.y, z: c.z, vx: 0, vy: 0, vz: 0, r: 0.5 })
  g.step(1 / 60, [{}])
  assert.equal(c.hp, 2)
  assert.ok(c.invuln > 0.9)
}
// Active clones last 8s and OD adds five invincible random-weapon clones.
{
  const life = flight([6])
  life.g.phantomClones(life.p, 1)
  const c = life.p.clones[0]
  c.spawn = 0
  c.fire = 999
  for (let i = 0; i < 8 * 60 - 1; i++) life.g.updateClones(life.p, 1 / 60)
  assert.equal(life.p.clones.length, 1)
  life.g.updateClones(life.p, 1 / 60)
  assert.equal(life.p.clones.length, 0)
  const { g, p } = flight([6])
  p.od = 99
  g.gainOd(p, 12)
  g.updateClones(p, 1 / 60)
  const od = p.clones.filter((o) => o.od)
  assert.equal(od.length, 5)
  assert.ok(od.every((o) => o.hp > 100000))
  p.odT = 0
  g.updateClones(p, 1 / 60)
  assert.equal(p.clones.filter((o) => o.od).length, 0)
}
console.log('PASS OD, VECTOR bombs, AEGIS Force/charge and PHANTOM clones')
