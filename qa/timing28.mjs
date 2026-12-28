import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { beginTiming, timingReport } from '../src/timing28.js'
import { rollSignal } from '../src/guide27.js'
for (const code of [0, 3, 6])
  for (const hz of [30, 60, 120])
    for (const style of ['perfect', 'early', 'late', 'miss', 'hold']) {
      const g = new Flight({ codes: [code], training: true, practice: true })
      beginTiming(g)
      const l = g.lesson,
        p = g.team[0]
      for (let i = 0; i < 30 * hz && g.phase === 'run'; i++) {
        const signal = rollSignal(g, p)
        const left = l.contact - l.age
        const tap =
          style === 'hold' ||
          (style === 'perfect' && signal.state === 'now') ||
          (style === 'early' && left < 0.65 && left > 0.54) ||
          (style === 'late' && left < -0.08 && left > -0.14)
        g.step(1 / hz, [{ roll: tap, x: 1, focus: true, bomb: true, dash: true }])
        if (tap && style === 'perfect') {
          assert(Math.abs(l.samples.at(-1).ms - signal.threat.contact * 1000) < 1)
        }
      }
      assert.equal(g.phase, 'trained')
      assert.equal(p.x, 0)
      assert.equal(p.hp, p.max)
      assert.deepEqual(
        l.samples.map((r) => r.state),
        Array(8).fill(style === 'hold' ? 'miss' : style),
        [code, hz, style, JSON.stringify(l.samples)].join(' '),
      )
      assert.equal(g.evades, style === 'perfect' ? 8 : 0)
      assert.ok(timingReport(l).includes('完美规避'))
    }
const report = entries => timingReport({samples:entries.map(([state,ms])=>({state,ms}))})
assert.match(report([['early',360],['early',1000],['early',380]]),/提前约 120 毫秒/)
assert.match(report([['late',-90],['late',-70]]),/迟了约 80 毫秒/)
assert.match(report([['early',340],['late',-90]]),/时早时晚/)
console.log('PASS timing school, 45 sequences / 360 rolls')
