import assert from 'node:assert/strict'
import { Flight, targets } from '../src/sim.js'
import { cast, tell, arrayName } from '../src/encounters.js'

const dt = 1 / 60
function create(mode = 0, codes = [0], stage = 0) {
  const events = []
  const g = new Flight({ mode, codes, stage, cinema: true }, (k, o) => events.push([k, o]))
  g.spawnBoss()
  const p = g.team[0],
    b = g.boss
  assert.equal(g.actors.length, 1)
  while (g.entry > 0) g.step(dt)
  assert.equal(b.t, 0)
  p.fire = 20
  for (let i = 0; i < 130; i++) g.step(dt)
  return { g, p, b, events, guns: g.actors.filter((a) => a.arrayGun) }
}

for (const mode of [0, 1]) {
  const { g, p, b, events, guns } = create(mode)
  assert.deepEqual(
    guns.map((a) => a.side),
    [-1, 1],
  )
  assert.equal(events.filter(([k]) => k === 'arrayOpen').length, 1)
  assert.equal(b.arrayMask, 3)
  assert.ok(!b.guard)
  cast(g, b, p)
  assert.deepEqual(
    g.beams.map((o) => o.source),
    guns.map((a) => a.id),
  )
  const [left, right] = guns
  p.x = left.x
  p.y = left.y
  assert.equal(targets(g, p, 3)[0], left)
  // Kill one gun during the crossing telegraph. Its paired shot survives.
  g.hit(left, left.hp)
  assert.equal(b.arrayMask, 2)
  assert.equal(arrayName(b.arrayMask), '右阵列扫射')
  assert.equal(g.beams.length, 1)
  assert.equal(g.beams[0].source, right.id)
  g.step(dt)
  assert.deepEqual(g.beams[0].origin, [right.x, right.y, right.z])
  g.beams = []
  cast(g, b, p)
  assert.equal(g.beams.length, 1)
  assert.match(events.at(-1)[1].text, /右阵列/)
  g.hit(b, b.max * 0.3)
  assert.equal(b.guard, 1)
  assert.equal(g.actors.length, 2)
  g.hit(right, right.hp)
  assert.equal(b.guard, 0)
  assert.equal(b.stun, 2.7)
  assert.equal(b.arrayMask, 0)
  assert.equal(tell({ ...b, beam: 0.2, special: 2 }), 0)
  assert.ok(tell({ ...b, beam: 0.2, special: 3 }) > 0)
  assert.equal(events.filter(([k]) => k === 'arrayCut').length, 2)
  cast(g, b, p)
  assert.equal(g.beams.length, 0)
  assert.equal(events.at(-1)[0], 'break')
}
{
  // Standard rounds alone can short both guns before the shield threshold.
  const { g, p, b, guns } = create()
  p.level = 8
  p.fire = 0
  for (const gun of guns) {
    for (let i = 0; i < 210 && gun.hp > 0; i++) g.step(dt, [{ tx: gun.x, ty: gun.y }])
    assert.ok(gun.hp <= 0, 'destroyable with normal automatic fire')
  }
  assert.ok(b.stun > 0 && b.hp > b.max * 0.72)
  g.hit(b, b.max * 0.3)
  assert.equal(b.guard, 0)
  assert.ok(b.hp < b.max * 0.72)
  assert.equal(g.actors.filter((a) => a.arrayGun && a.hp > 0).length, 0)
  g.phase = 'lost'
  g.retry()
  g.spawnBoss()
  assert.equal(g.boss.arrayMask, undefined)
}
{
  const { g, guns } = create(1, [0, 0])
  for (const p of g.team) g.useBomb(p)
  assert.ok(guns.every((a) => a.hp > 0 && a.hp < a.max))
}
{
  const { g, b, guns } = create(0, [0], 1)
  assert.equal(guns.length, 0)
  g.hit(b, b.max * 0.3)
  assert.equal(b.guard, 2)
  assert.equal(b.arrayMask, undefined)
}
console.log(
  'PASS station arrays, laser interruption, early shield bypass, standard fire, retry, co-op and isolation',
)
