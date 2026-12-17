import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { encodeProgress, decodeProgress, fileLimit } from '../src/progress.js'
import { ending } from '../src/story.js'
const fresh = { open: 0, medals: {}, record: {} }
for (let code = 0; code < 9; code++) {
  const g = new Flight({ codes: [code, (code + 4) % 9] })
  for (let i = 0; i < 4; i++) {
    const p = g.team[0]
    p.weapon = (code + i) % 4
    p.level = 8
    g.task.done = true
    g.medals.push({ task: { ...g.task }, rank: 'S', score: 16000, time: 499.43 })
    g.next(i)
    const key = '0-2-1-' + i
    const store = {
      open: i + 1,
      medals: { [key]: g.medals.at(-1) },
      record: { '0-2-1': 42000 },
      transmissions: ['0', 'M1', 'bad'],
      evidence: [1, null],
      resume: { stage: g.stage, opts: g.opts, snap: g.checkpoint },
      drillPB: { '2-2-3': 18.5 },
    }
    const text = encodeProgress(store)
    assert.ok(text.length < fileLimit)
    const decoded = decodeProgress(text)
    assert.deepEqual(decoded.transmissions, ['0', 'M1'])
    assert.equal(decoded.drillPB['2-2-3'], 18.5)
    const { stage, opts, snap } = decoded.resume
    const restored = new Flight(opts)
    Object.assign(restored, snap)
    restored.begin(stage, true, true)
    assert.deepEqual(restored.route, g.route)
    for (const k of ['hp', 'level', 'max', 'weapon', 'drive', 'skin', 'shield', 'code', 'cloneHp']) {
      for (let j = 0; j < 2; j++) assert.deepEqual(restored.team[j][k], g.team[j][k], k)
    }
    if (i === 3) assert.equal(ending(restored).name, '体温')
    restored.step(1 / 60)
    const bad = JSON.parse(text)
    bad.data.resume.snap.team[0].max = 1e8
    assert.throws(() => decodeProgress(JSON.stringify(bad)))
  }
}
for (const v of ['x', '{}', '{"format":"unknown"}', 'x'.repeat(fileLimit + 1)])
  assert.throws(() => decodeProgress(v))
for (const v of [
  { open: 5 },
  { medals: { '0-1-2-2': { rank: '<html>' } } },
  { record: { bad: 1 } },
  { record: { '0-1-1': '1' } },
  { resume: {} },
])
  assert.throws(() => encodeProgress({ ...fresh, ...v }))
console.log('PASS 36 two-player chapter transfers, upgrades, route, file limits and malformed progress')
