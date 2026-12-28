import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { rollSignal } from '../src/guide27.js'
import { starFrame } from '../src/star31.js'
for (let code = 0; code < 9; code++)
  for (const dir of [-1, 1])
    for (const hz of [30, 60, 120]) {
      const list = []
      const g = new Flight({ codes: [code], cinema: false }, (k, o) => list.push([k, o.dir, o.perfect]))
      const p = g.team[0]
      p.grace = 0
      g.nextWave = Infinity
      g.shoot({ x: p.x, y: p.y, z: 18 }, 0, 0, 20)
      const states = []
      for (let n = 0; n < hz * 3.5; n++) {
        const s = rollSignal(g, p),
          f = starFrame(s, p, false)
        if (f) {
          const label = f.success ? 'success' : s.state
          if (states.at(-1) !== label) states.push(label)
          assert(f.alpha >= 0 && f.alpha <= 1 && f.size > 0)
          assert(starFrame(s, p, true).size < f.size + 0.1)
        }
        const roll = s?.state === 'now'
        g.step(1 / hz, [{ roll, x: roll ? dir : 0 }])
      }
      assert.deepEqual(states, ['track', 'now', 'success'])
      assert.deepEqual(
        list.filter(([k]) => k === 'perfect' || k === 'roll'),
        [
          ['perfect', dir, 0.52],
          ['roll', dir, 0.52],
        ],
      )
      assert.equal(p.riposte, 0)
    }
console.log('PASS 54 directional star, gate, release and recovery sequences')
