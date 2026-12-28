import { MINI_WARN_LEAD } from '../src/miniboss.js'
import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { introLength } from '../src/ops.js'

const tick = (g) => g.step(1 / 60, [{ bomb: true, x: 1 }])
const held = (g, key, time) => {
  assert.equal(g[key], time)
  const snapshot = () => JSON.stringify([g.timer, g.time, g.travel, g.drops, g.team, g.boss, g.actors])
  const frozen = snapshot()
  for (let i = 0; i < Math.round(time * 60); i++) tick(g)
  assert.equal(g[key], 0)
  assert.equal(snapshot(), frozen)
}
for (let stage = 0; stage < 5; stage++) {
  const events = []
  const g = new Flight({ cinema: true, stage, codes: [3, 6] }, (k) => events.push(k))
  g.nextWave = Infinity
  g.timer = g.miniRun.schedule[0].at - MINI_WARN_LEAD
  g.step(1 / 60)
  g.timer = g.miniRun.schedule[0].at
  g.step(1 / 60)
  const group = g.actors.filter((a) => a.mini)
  assert.ok(group.length)
  for (const a of group) g.hit(a, a.max * 5)
  assert.ok(g.crossAt25 > g.timer)
  for (let i = 0; i < 180 && !g.cross25; i++) g.step(1 / 60)
  assert.equal(g.crossAt25, 0)
  held(g, 'cross25', 4.5)
  assert.ok(g.team.every((p) => p.grace >= 1))
  g.step(1 / 60)
  assert.equal(g.cross25, 0)
  g.spawnBoss()
  held(g, 'entry', introLength)
  g.skipBeat()
  assert.equal(events.filter((k) => k === 'contact').length, 1)
  const b = g.boss
  Object.assign(b, { z: 36, t: 13, fire: 0.02, beam: 0.01, deployed: true })
  g.beams.push({})
  g.shots.push({ hostile: true })
  g.hit(b, b.max * 0.53)
  assert.equal(g.beams.length + g.shots.length, 0)
  assert.ok(b.fire >= 1 && b.beam >= 1)
  g.hit(b, b.max * 4)
  assert.ok(b.hp > 0)
  held(g, 'shift25', 2.8)
  g.hit(b, 1)
  assert.equal(g.shift25, 0)
  g.retry()
  assert.equal(g.shift25 + g.cross25 + g.crossAt25, 0)
  g.spawnBoss()
  g.skipBeat()
  assert.equal(g.entry, 0)
  assert.equal(events.filter((k) => k === 'contact').length, 2)
  g.opts.cinema = false
  g.begin(stage)
  g.spawnBoss()
  assert.equal(g.entry, 0)
  Object.assign(g.boss, { z: 36, deployed: true })
  g.hit(g.boss, g.boss.max * 0.53)
  assert.equal(g.shift25, 0)
}
console.log('Five stages, two pilots, timed holds, skip, damage, retry and disabled cinematics passed.')
