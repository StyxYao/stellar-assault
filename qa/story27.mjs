import { detourLines431 } from '../src/detour431.js'
import { lines43 } from '../src/splice43.js'
import { radio41, witnessCuts41 } from '../src/witness41.js'
import { furyOrder } from '../src/fury29.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { archivePage, fileEvidence } from '../src/blackbox.js'
import { portals36 } from '../src/transit36.js'
import { outcome } from '../src/rescue22.js'
import { beats } from '../src/signal28.js'
import { MINI_WARN_LEAD } from '../src/miniboss.js'
import { sectors, titles } from '../src/sim.js'
import {
  endingLines,
  callDuration,
  debriefDelay,
  exchange,
  radioTimes,
  reelFor,
  riftLines,
  mergeLines,
  cue,
  branchKey,
} from '../src/story.js'
const rows = readFileSync('voice/lines.jsonl', 'utf8')
  .trim()
  .split('\n')
  .map((s) => JSON.parse(s))
const takes = new Map(rows.map((t) => [t.id, t]))
assert.equal(takes.size, 151 + lines43.length + detourLines431.length)
assert.equal(rows.length, takes.size)
detourLines431.forEach(([at, len, dir, who, line], i) => {
  const id = 'D431-' + i
  check(id, [who, line])
  assert.equal(takes.get(id).start_s, at)
  assert.ok(Math.abs(takes.get(id).end_s - at - len) < 0.001)
})
lines43.forEach((r, i) => check('G43-' + i, r.slice(3)))
radio41.forEach((rows, s) =>
  rows.forEach((line, i) => {
    const id = 'S' + s + i
    check(id, line)
    const row = takes.get(id)
    assert.deepEqual([row.start_s, row.end_s], witnessCuts41(s).slice(i, i + 2))
  }),
)
assert.ok(witnessCuts41(1)[1] > 3.17)
for (const row of rows) {
  assert.ok(row.target_s > 0 && row.target_s <= row.max_s, row.id)
  assert.ok(row.onset_s + row.max_s <= row.end_s, row.id)
  if (/^C(01F?|09E[0-3])A$/.test(row.id)) assert.ok(row.onset_s + row.max_s <= 4.2, row.id)
}
function check(id, line) {
  const row = takes.get(id)
  assert.deepEqual([row.speaker, row.text], line, id)
}
for (let i = 0; i < 10; i++) {
  for (const option of i === 9 ? [0, 1, 2, 3] : i % 2 ? [true, false] : [true]) {
    const reel = reelFor(i, option, i === 9 ? endingLines[option][1] : null)
    const id = 'C0' + i + (i === 9 ? 'E' + option : option ? '' : 'F')
    check(id + 'A', reel.slice(1, 3))
    check(id + 'B', reel.slice(3, 5))
  }
}
for (let stage = 0; stage < 5; stage++) {
  for (let cycle = 0; cycle < 3; cycle++) {
    const order = furyOrder(stage, cycle).split('　')
    if (order.length === 1) order.unshift('陆遥')
    check('T' + stage + (cycle ? 'V' + cycle : ''), order)
  }
  for (const done of [false, true]) {
    const g = {
      stage,
      opts: {},
      task: { done, failed: !done },
      rescued: done,
      lift: done,
      route: [],
      spawnTime: 360,
      phase: 'clear',
    }
    const store = {}
    assert.ok(!archivePage(store, stage, sectors).includes(titles[stage]))
    fileEvidence(store, g)
    assert.ok(archivePage(store, stage, sectors).includes(titles[stage]))
    for (const i of [0, 3, 1, 4, 2]) {
      const key = branchKey(g, cue(g, i))
      const id = 'R' + key
      assert.ok(Math.abs(takes.get(id + 'A').start_s - radioTimes(g)[i]) < 0.001)
      const [call, reply] = exchange(g, i)
      check(id + 'A', call)
      check(id + 'B', reply)
      // R9 is the opening distress call, before the first pursuer reaches the ship.
      if (stage === 3 && !done && i !== 0) assert.ok(![call, reply].some(([by]) => by.includes('舰长')))
    }
  }
}
riftLines.forEach((line, i) => check('W' + i, line))
mergeLines.forEach((line, i) => check('M' + i, line))
// Every ending brings the whole convoy back. The optional records determine
// how people are reunited after landing, never who passes through the gate.
assert.equal(new Set(outcome).size, 4)
assert.equal(beats.length, 6)
endingLines.forEach(([, text], k) => {
  assert.match(text, /一千二百/)
  assert.match(outcome[k], /穿出星门.*一千二百.*归航/)
  const a = takes.get('C09E' + k + 'A'),
    b = takes.get('C09E' + k + 'B')
  assert.ok(a.end_s <= 4.2 && a.end_s < beats[0])
  assert.ok(b.start_s >= 8 && b.start_s > beats.at(-1))
})
assert.match(riftLines.flat().join(''), /投影.*时空晶体/)
for (const [stage, [inTime, outTime]] of portals36.entries()) {
  const times = radioTimes({ stage, spawnTime: 360 })
  assert.ok(times[3] > inTime + 4 && times[3] + 2 * callDuration < outTime - 10)
  assert.ok(times[1] + 2 * callDuration < (stage === 4 ? 180 : 198) - MINI_WARN_LEAD)
  const after = takes.get('D' + stage + '0')
  assert.equal(after.start_s, debriefDelay(0))
  assert.ok(after.start_s > 0.72)
}
console.log(
  'PASS',
  takes.size,
  'takes, branch scripts, 5 portal radio windows, knock timing, all 4 fleet returns and postflight evidence',
)
