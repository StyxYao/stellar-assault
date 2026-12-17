import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { ending, spoken } from '../src/story.js'
import { codeFor, rebind } from '../src/pilot.js'
const keys = {}
assert.ok(rebind(keys, 'KeyE', 'KeyR'))
assert.equal(codeFor(keys, 'KeyR'), 'KeyE')
assert.equal(codeFor(keys, 'KeyE'), 'KeyR')
assert.equal(rebind(keys, 'KeyE', 'KeyP'), false)
const events = []
let g = new Flight({ codes: [0] }, (k, o) => events.push(k))
g.addWave()
g.addWave()
const p = g.team[0]
p.coil = 1
g.focus = 0
p.reheat = 2
for (const a of g.actors.slice(0, 5)) g.hit(a, 300)
assert.equal(p.od, 12, 'five-chain feeds the pilot OD gauge')
assert.equal(events.filter((k) => k === 'overdrive').length, 0)
assert.equal(g.surge, undefined, 'the old shared combo surge is gone')
assert.ok(g.focus > 20 && p.reheat < 2)
p.od = 95
g.gainOd(p, 12)
assert.equal(events.filter((k) => k === 'overdrive').length, 1)
assert.equal(p.od, 0)
assert.equal(p.odT, 5)
{
  const h = new Flight({ codes: [0] }),
    q = h.team[0]
  q.od = 95
  h.gainOd(q, 12)
  h.step(1 / 60, [{ x: 1 }])
  assert.ok(q.fire <= 0.083 && q.x > 0, 'OD raises fire rate for its owner')
  for (let i = 0; i < 320; i++) h.step(1 / 60)
  assert.equal(q.odT, 0, 'OD expires after its five second window')
  assert.equal(h.surge, undefined)
}
g.begin(2)
for (let i = 0; i < 3; i++) g.addWave()
assert.ok(g.actors.some((a) => a.scout))
const heavy = g.actors.find((a) => a.heavy)
g.hit(heavy, heavy.max * 0.52)
assert.ok(heavy.cracked && g.freeze > 0)
const t = g.timer,
  x = p.x
g.step(1 / 60, [{ x: 1 }])
assert.ok(g.timer - t < 0.01 && p.x > x)
const seen = new Set()
for (let i = 0; i < 4; i++) {
  g.medals = []
  if (i & 1) g.medals.push({ task: { name: '接回逃生舱', done: true } })
  if (i & 2) g.medals.push({ task: { name: '护送运输舰', done: true } })
  g.begin(1)
  assert.equal(spoken(g, 0)[1].includes('两舱指纹都在'), !!(i & 1))
  g.begin(4)
  assert.equal(g.drops.length, i & 2 ? 1 : 0)
  seen.add(ending(g).id)
}
assert.equal(seen.size, 4)
for (const code of [0, 3, 6]) {
  let received = []
  const a = new Flight({ codes: [code], stage: 0 }, (k, o) => {
    if (k === 'voice') received.push(o.line)
  })
  a.team[0].max = a.team[0].hp = 500
  for (let j = 0; j < 60 * (a.spawnTime + 12); j++) a.step(1 / 60)
  assert.deepEqual(received, [0, 24, 1, 25, 2])
}
console.log('PASS five-chain, burst, sustained response, remap, four endings, support and radio cues')
