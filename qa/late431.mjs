// Spawn the real final group. Drive through its scheduled witness boundary,
// finish the duel at different beats, and verify a saved rally re-enters it.
import { Flight } from '../src/sim.js'
import { MINI_WARN_LEAD } from '../src/miniboss.js'
import assert from 'node:assert/strict'
for (const clear of [251, 255, 263]) {
  const events = []
  const g = new Flight({ stage: 4, codes: [0, 4], cinema: true }, (k, o) => {
    if (k === 'spectacle41' && o.kind === 'charge') events.push(Math.round(g.timer))
  })
  g.entry = 0
  g.nextWave = 999
  const run = g.miniRun
  run.cleared = run.schedule.length - 1
  const dt = 1 / 60,
    entry = run.schedule[run.cleared]
  g.timer = entry.at - MINI_WARN_LEAD
  g.step(dt)
  g.timer = entry.at
  g.step(dt)
  assert(g.actors.some((a) => a.hp > 0 && a.mini))
  g.timer = 249.95
  while (g.timer < clear) {
    for (const pilot of g.team) pilot.grace = 5
    g.step(dt)
    assert(!g.witness41)
  }
  assert(g.actors.some((a) => a.hp > 0 && a.mini))
  for (const a of g.actors.filter((a) => a.mini && a.hp > 0)) g.hit(a, a.max * 3)
  assert.equal(run.cleared, run.schedule.length)
  assert.equal(g.delay431, clear < 256 ? 256 : 262)
  g.saveRally()
  const immediate = g.delay431
  g.delay431 = 0
  g.retry()
  assert.equal(g.delay431, immediate)
  while (g.timer < 265) {
    g.step(dt)
    if (g.witness41) {
      assert(g.team.every((p) => p.grace >= 1))
      g.skipBeat()
    }
  }
  assert.deepEqual(events, clear === 263 ? [] : [immediate])
  console.log('PASS real mini group, rally, last kill at', clear, 'witness', events)
}
