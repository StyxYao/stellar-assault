import assert from 'node:assert/strict'
import { guidance, pickupRadius } from '../src/ops.js'
import { Flight } from '../src/sim.js'
import { MINI_WARN_LEAD, driveMini, spawnMiniGroup } from '../src/miniboss.js'

const dt = 1 / 60
function flight(stage = 0, code = 0, notify) {
  const g = new Flight({ codes: [code], stage }, notify)
  g.entry = 0
  g.nextWave = Infinity
  return g
}
{
  const g = flight()
  const at = g.miniRun.schedule[0].at
  g.nextWave = g.timer = at - MINI_WARN_LEAD
  const wave = g.wave
  g.step(dt)
  assert.equal(g.wave, wave, 'no fresh formation on a warning')
  g.timer = at
  g.step(dt)
  const mini = g.actors.find((a) => a.mini)
  g.timer += 38
  g.hit(mini, mini.max)
  for (let i = 0; i < 135; i++) g.step(dt)
  assert.equal(g.wave, wave, 'time to collect loot after a duel')
  for (let i = 0; i < 30; i++) g.step(dt)
  assert.equal(g.wave, wave + 1, 'no wave backlog')
  assert.ok(g.nextWave > g.timer)
}
{
  const g = flight(4)
  g.timer = g.spawnTime + 2
  for (let i = 0; i < 3; i++) {
    g.step(dt)
    assert.equal(g.boss, null, 'overdue pairs still get a warning')
    g.timer += MINI_WARN_LEAD + dt
    g.step(dt)
    const pair = g.actors.filter((a) => a.mini && a.hp > 0)
    assert.equal(pair.length, 2)
    for (const a of pair) g.hit(a, a.max)
  }
  g.step(dt)
  assert.ok(g.boss)
}
{
  const g = flight(4)
  for (const entry of g.miniRun.schedule) {
    for (const a of spawnMiniGroup(g, entry)) {
      for (let i = 1; i < 126; i++) {
        a.t = i * dt
        const { x, y, z } = a
        driveMini(g, a, dt)
        if (i === 1 || i >= 102)
          assert.ok(Math.hypot(a.x - x, a.y - y, a.z - z) < 0.13, 'continuous mini handoff')
      }
    }
  }
}
{
  const g = flight()
  const a = spawnMiniGroup(g, g.miniRun.schedule[0])[0]
  Object.assign(a, { hp: 1, fire: 0, t: 4, z: 38 })
  g.step(dt, [{ bomb: true }])
  assert.equal(g.shots.filter((o) => o.hostile).length, 0, 'no death-frame attack')
  assert.equal(a.t, 4)
}
{
  const g = flight(0, 8)
  const p = g.team[0]
  g.phantomClones(p, 2)
  g.phantomClones(p, 2)
  p.clones[1].hp = 0
  g.updateClones(p, dt)
  g.phantomClones(p, 2)
  assert.equal(new Set(p.clones.map((c) => c.slot)).size, 4)
  g.actors.push(g.uidFor({ x: 7, y: 0, z: 20, hp: 1000 }))
  for (let i = 0; i < 125; i++) g.updateClones(p, dt)
  assert.equal(new Set(p.clones.map((c) => c.x)).size, 4)
}
{
  let locks = 0
  const g = flight(0, 0, (k) => {
    if (k === 'lock') locks++
  })
  const p = g.team[0]
  p.weapon = 2
  for (let i = 0; i < 60; i++) {
    g.actors = [g.uidFor({ x: 0, y: 0, z: 20, hp: 100, r: 1 })]
    g.updatePilot(p, {}, dt)
  }
  assert.equal(locks, 3, 'lock feedback tracks seconds under laser fire')
}
{
  const g = flight()
  const p = g.team[0]
  p.grace = 0
  g.boss = { hp: 100, guard: 1, x: 0, y: 0, z: 45 }
  g.actors = [g.uidFor({ node: true, x: 3.65, y: 1.65, z: 32, r: 1, t: 0, hp: 1, side: 1, fire: 1 })]
  g.shots = [
    { x: 3.65, y: 1.65, z: 32, vx: 0, vy: 0, vz: 0, r: 0.4, damage: 5 },
    { hostile: true, x: 0, y: 0, z: 0.4, vx: 0, vy: 0, vz: -20, r: 0.4 },
  ]
  g.step(dt)
  assert.equal(g.boss.guard, 0)
  assert.equal(g.damage, 0, 'guard break clears even same-frame hits')
}
{
  const g = flight()
  g.team[0].hp = 3
  g.medals = [{ task: { done: true, name: '接回逃生舱' } }]
  g.begin(1)
  assert.equal(g.team[0].hp, 4)
  g.retry()
  g.retry()
  assert.equal(g.team[0].hp, 4)
  g.begin(1, true, true)
  assert.equal(g.team[0].hp, 4)
}
console.log(
  'PASS encounter pacing, continuous approach, immediate kills, clone slots, lock cooldown, guard break',
)

for (const stage of [0, 1]) {
  const g = flight(stage),
    kind = stage === 0 ? 'pod' : 'ring'
  g.drop(kind, 0, 0, 52)
  g.drop(kind, 0, 0, 16)
  const p = g.team[0]
  p.x = pickupRadius(kind)
  assert.equal(guidance(g).target.z, 16)
  assert.equal(guidance(g).pilots[0].aligned, false)
  p.x -= 0.01
  assert.ok(guidance(g).pilots[0].aligned)
  g.task.done = true
  assert.equal(guidance(g), undefined)
}
