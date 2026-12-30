import { portals36, portals37 } from '../src/transit36.js'
import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { at41, duration41 } from '../src/witness41.js'
import { radioTimes, callDuration } from '../src/story.js'
let n = 0
for (const [stage, at] of at41.entries()) {
  for (const gates of [portals36, portals37]) {
    const [entry, exit] = gates[stage]
    assert(at < entry - 16 || at > exit + 6)
  }
  for (const hz of [30, 60, 120])
    for (const skip of [true, false]) {
      const dt = 1 / hz,
        events = []
      const g = new Flight({ stage, codes: [0, 4], cinema: true }, (k, o) => {
        if (k === 'spectacle41') events.push(o.kind)
      })
      for (const t of radioTimes(g)) assert(at < t || at > t + 2 * callDuration)
      g.timer = at - 0.5 * dt
      g.nextWave = 999
      g.shots.push({})
      g.beams.push({})
      g.team.forEach((p) => (p.grace = 0))
      g.step(dt)
      assert.equal(g.witness41, duration41)
      assert.equal(g.shots.length + g.beams.length, 0)
      const old = JSON.stringify([g.timer, g.travel, g.team, g.actors, g.drops])
      for (let j = 0; j < (skip ? hz : Math.round(duration41 * hz)); j++)
        g.step(dt, [{ fire: true, bomb: true }])
      if (skip) g.skipBeat()
      assert.equal(g.witness41, 0)
      assert.equal(JSON.stringify([g.timer, g.travel, g.team, g.actors, g.drops]), old)
      assert.deepEqual(events, skip ? ['charge'] : ['charge', 'burst', 'fall'])
      g.step(dt)
      assert(g.timer > at + dt && g.team.every((p) => p.grace > 0.9))
      assert.equal(g.witness41, 0)
      n++
    }
  for (const opts of [{ cinema: false }, { practice: true }, { mode: 1 }, { range: true }]) {
    const g = new Flight({ stage, cinema: true, ...opts }, () => {})
    g.timer = at - 0.001
    g.step(0.01)
    assert.equal(g.witness41, 0)
    n++
  }
}
console.log('PASS witness41', n, 'cases')

// A late fight on the approach to the clock has priority over the marker.
// Release once, on a six-second beat. A missed third beat expires silently.
for (const hz of [30, 60, 120])
  for (const clear of [248, 249.5, 251, 255, 259, 261, 265]) {
    const starts = []
    const g = new Flight({ stage: 4, codes: [0, 4], cinema: true }, (name, event) => {
      if (name === 'spectacle41' && event.kind === 'charge') starts.push(Math.round(g.timer))
    })
    g.timer = 249.75
    g.nextWave = 999
    g.miniRun.cleared = g.miniRun.schedule.length
    g.miniRun.lastClear = { at: clear }
    while (g.timer < 264) {
      g.step(1 / hz, [{}, {}])
      if (g.witness41) {
        assert(g.team.every((p) => p.grace >= 1))
        g.skipBeat()
      }
    }
    const expected = [250, 256, 262].find((t) => t - clear >= 1.5)
    assert.deepEqual(starts, expected ? [expected] : [], [hz, clear].join('/'))
    g.begin(1)
    assert.equal(g.delay431, 0)
  }
console.log('PASS 21 late encounter timings, protection, skip, expiry and sector reset')
