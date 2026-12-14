import { Flight } from '../src/sim.js'
import { steer } from './pilot.mjs'
import assert from 'node:assert/strict'
for (const gate of [101, 102])
  for (const code of [0, 4, 8]) {
    const g = new Flight({ orbit: true, practice: true, codes: [code] })
    for (let i = 0; i < 4200 && g.phase === 'run'; i++) g.step(1 / 60, [steer(g, gate)])
    console.log(code, gate, g.phase, g.timer, g.orbit.exit, g.kills, g.score)
    assert.equal(g.phase, 'won')
    assert.equal(g.orbit.exit, g.orbit.gates[gate - 101].name)
    assert.equal(g.orbit.collected, 3)
    g.retry()
    assert.equal(g.phase, 'run')
    assert.equal(g.orbit.collected, 0)
  }
