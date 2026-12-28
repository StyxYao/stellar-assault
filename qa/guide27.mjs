import { Flight, rollThreat } from '../src/sim.js'
import { rollSignal } from '../src/guide27.js'
import { guidance } from '../src/ops.js'
import assert from 'node:assert/strict'
const g = new Flight({ codes: [0] })
const p = g.team[0]
for (const slow of [0, 0.2, 1])
  for (const x of [0, 0.65, 1.3])
    for (const z of [2, 4, 6, 12, 24]) {
      g.begin(4)
      g.slow = slow
      g.shots.push({
        hostile: true,
        x,
        y: 0,
        z,
        vx: 0,
        vy: 0,
        vz: -20,
        r: 0.3,
      })
      const valid = rollThreat(g, p, true)
      assert.equal(rollSignal(g, p).state === 'now', valid)
      if (x > 1) assert.equal(valid, false)
      g.updatePilot(p, { roll: true }, 1 / 60)
      assert.equal(p.perfect > 0, valid)
      assert.equal(rollSignal(g, p).state, valid ? 'perfect' : 'rolling')
      p.roll = p.perfect = 0
      assert.equal(rollSignal(g, p).state, 'cool')
    }
for (const x of [3.2, 5]) {
  g.begin(0)
  g.nextWave = Infinity
  g.drop('pod', x, 0, 23)
  for (let i = 0; i < 95; i++) g.step(1 / 60)
  assert.equal(g.task.value, x < 4 ? 1 : 0)
}
g.begin(0)
g.wave = 84
g.addWave()
assert.ok(guidance(g).target.kind === 'pod')
const duo = new Flight({ codes: [0, 3], stage: 1 })
duo.team[1].z = 6
duo.drop('ring', 0, 0, 2)
duo.drop('ring', 0, 0, 28)
assert.equal(guidance(duo, 0).target.z, 2)
assert.equal(guidance(duo, 1).target.z, 28)
console.log('PASS 45 blue gate checks, cooldown, rescue tractor radius, retries, LAN target depth')
