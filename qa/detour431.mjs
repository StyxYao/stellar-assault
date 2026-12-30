import assert from 'node:assert/strict'
import { Flight, course } from '../src/sim.js'
import { detourRadio431, lock431, detouring431 } from '../src/detour431.js'
import { launchQueue431 } from '../src/launch431.js'
let cases = 0
for (const hz of [30, 60, 120])
  for (const duo of [false, true])
    for (const skip of [true, false])
      for (const dir of [-1, 1]) {
        const dt = 1 / hz,
          events = [],
          signals = []
        const g = new Flight({ stage: 1, codes: duo ? [0, 4] : [0], cinema: true }, (k, o) => {
          if (k === 'relay431') signals.push(o.index)
          if (k === 'fold43') events.push(o.kind)
        })
        g.timer = 126 - dt * 0.5
        g.nextWave = 126.1
        g.step(dt)
        assert.ok(g.witness41 > 0)
        if (skip) g.skipBeat()
        else for (let n = 0; n < 10 * hz && g.witness41; n++) g.step(dt)
        assert.equal(g.witness41, 0)
        assert.ok(detouring431(g))
        let path, answer
        for (let n = 0; g.timer < 137.1; n++) {
          assert(n < 12 * hz)
          const x = g.timer < 128 || g.timer > lock431 ? -dir : dir
          g.step(dt, [{ x }, { x: -x }])
          if (g.timer < lock431 + 0.4) {
            assert(!g.actors.length)
            assert(g.team.every((p) => p.grace > 0.94))
          }
          if (g.timer > lock431 + 0.1) assert.equal(g.detour431, dir)
          if (!answer && g.timer > 130.6) answer = detourRadio431(g)[1][1]
          if (!path && g.timer > 131.6) path = course(g).rise - course({ ...g, detour431: null }).rise
        }
        assert.equal(Math.sign(path), dir)
        assert.match(answer, dir < 0 ? /晶谷/ : /高线/)
        assert.equal(events.filter((e) => e === 'seal').length, 1)
        assert.deepEqual(signals, dir < 0 ? [-1] : [0, 1, 2, 3, 4, 5])
        assert(!detouring431(g))
        assert.deepEqual(course(g), course({ ...g, detour431: null }))
        assert(g.nextWave > 130.7)
        cases++
      }
for (const opts of [
  { cinema: false },
  { practice: true },
  { range: true },
  { mode: 1 },
  { training: true },
]) {
  const g = new Flight({ stage: 1, cinema: true, ...opts }, () => {})
  g.timer = 125.999
  g.step(1 / 60)
  assert(!detouring431(g) && !g.witness41)
}
const sent = []
const queue = launchQueue431(async (node) => {
  sent.push(node)
  if (node === 'failure') throw Error('driver')
})
const advance = (id, frames, dt = 1 / 60) => {
  for (let j = 0; j < frames; j++) queue.tick(id, dt, () => [() => id, () => id])
}
advance('a', 8)
advance('b', 8)
advance('a', 70, 1 / 30)
assert(!sent.length)
advance('c', 10)
queue.reset()
advance('d', 16)
advance('d', 100)
assert.deepEqual(sent, ['c', 'd', 'd'])
queue.invalidate()
advance('d', 11)
assert.equal(sent.length, 5)
advance('failure', 14)
await Promise.resolve()
assert.equal(queue.info().failed, 2)
console.log('PASS', cases, 'branches, five exclusions, cancellation, slow frames and driver fallback')
