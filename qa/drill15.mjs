import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { drillStage, miniHp } from '../src/miniboss.js'

for (const drill of [-1, '0', 7, undefined, 0.5, null]) {
  assert.equal(drillStage(drill), -1)
  assert.equal(new Flight({ practice: true, drill }).drill, -1)
}
for (const opts of [{}, { practice: 1 }, { practice: true, range: true }, { practice: true, training: true }])
  assert.equal(new Flight({ ...opts, drill: 0 }).drill, -1)

for (let drill = 0; drill < 7; drill++) {
  const events = []
  const g = new Flight({ practice: true, drill, mode: drill % 2 }, (k) => events.push(k))
  assert.equal(g.stage, Math.min(drill, 4))
  assert.ok(g.task.disabled && !g.convoy)
  assert.equal(g.team[0].level, 5)
  const ref = new Flight({ stage: g.stage })
  const entry = ref.miniRun.schedule[Math.max(0, drill - 4)]
  for (let i = 0; i < 150; i++) g.step(1 / 60)
  assert.deepEqual(
    g.actors.map((a) => a.miniType),
    entry.types,
  )
  for (const a of g.actors) assert.equal(a.max, miniHp(ref, entry))
  assert.ok(events.indexOf('miniWarn') < events.indexOf('mini'))
  for (let i = 0; i < 60 * 65 && g.phase === 'run'; i++) {
    const a = g.actors.find((a) => a.hp > 0)
    g.step(1 / 60, [{ tx: a?.x, ty: a?.y, roll: true, bomb: i > 0 && i % 500 === 0 }])
  }
  assert.equal(g.phase, 'drilled')
  assert.equal(events.filter((k) => k === 'drilled').length, 1)
  assert.ok(!g.boss && !g.wave)
  console.log('drill', drill, g.timer.toFixed(1))
}
const g = new Flight({ practice: true, drill: 6 })
g.team[0].grace = 0
g.team[0].hp = 1
g.hurt(g.team[0])
assert.equal(g.phase, 'lost')
g.retry()
for (let i = 0; i < 150; i++) g.step(1 / 60)
for (const a of g.actors) g.hit(a, a.max)
for (let i = 0; i < 89; i++) g.step(1 / 60)
assert.equal(g.phase, 'run')
g.step(1 / 60)
assert.equal(g.phase, 'drilled')
