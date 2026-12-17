import assert from 'node:assert/strict'
import { archivePage, logCue, fileEvidence } from '../src/blackbox.js'
import {
  radioTick,
  radioTimes,
  spoken,
  miniLine,
  ending,
  endingNames,
  endingLines,
  reels,
} from '../src/story.js'
import { sectors } from '../src/sim.js'
assert.equal(reels.length, 10)
for (let mask = 0; mask < 4; mask++) {
  const store = { transmissions: ['<script>', 'invalid'] }
  const route = ['接回逃生舱', '护送运输舰'].filter((_, i) => mask & (1 << i))
  const g = { opts: {}, spawnTime: 425, rescued: !!(mask & 1), lift: !!(mask & 2), route }
  g.event = (k, o) => {
    assert.equal(k, 'voice')
    assert.ok(logCue(store, g, o.line))
    assert.ok(!logCue(store, g, o.line))
  }
  for (let stage = 0; stage < 5; stage++) {
    g.stage = stage
    g.task = { done: stage === 0 && g.rescued, failed: stage === 3 && !g.lift }
    assert.ok(!archivePage(store, stage, sectors).includes('casefile'))
    g.phase = stage === 4 ? 'won' : 'clear'
    assert.ok(fileEvidence(store, g))
    assert.ok(archivePage(store, stage, sectors).includes('casefile'))
    assert.equal(store.evidence[stage], stage === 4 ? mask : Number(g.task.done))
    g.phase = 'run'
    assert.ok(!fileEvidence(store, g))
    for (const [i, t] of radioTimes(g).entries()) {
      radioTick(g, t - 0.01, t)
      const page = archivePage(store, stage, sectors)
      assert.ok(page.includes(spoken(g, i)[1]))
      assert.ok(!page.includes('<script>'))
    }
    for (let j = 0; j < (stage === 4 ? 3 : 1); j++) {
      assert.ok(logCue(store, g, 'D' + stage + j))
      assert.ok(archivePage(store, stage, sectors).includes(miniLine(stage, j)[1]))
    }
  }
  radioTick(g, 0, 7, true)
  for (let i = 0; i < 3; i++) logCue(store, g, 'M' + i)
  const last = ending(g)
  assert.equal(last.name, endingNames[mask])
  assert.ok(logCue(store, g, last.id))
  const page = archivePage(store, 4, sectors)
  endingLines.forEach(([, text], i) => assert.equal(page.includes(text), i === mask))
  assert.equal(store.transmissions.length, 39)
  assert.ok(page.includes(endingNames[mask]))
  for (const bad of [null, '0', '<script>', 2.2, 4, {}])
    assert.ok(!archivePage({ evidence: [bad] }, 0, sectors).includes('casefile'))
  for (const opts of [{ mode: 1 }, { practice: true }]) assert.equal(logCue({}, { ...g, opts }, 18), false)
}
console.log('PASS archive 4 routes × 39 transmissions, replay isolation and chapter filters')
