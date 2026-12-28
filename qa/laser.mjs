import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { launch } from './base.mjs'
import { cast } from '../src/encounters.js'
const bank = fs.readFileSync('classic/src/legacy/sfx-extra.js', 'utf8')
const clips = JSON.parse(bank.slice(bank.indexOf('{'), bank.lastIndexOf('}') + 1))
for (const file of ['build/site/index.html', 'release/Stellar-Assault-3D.html']) {
  const html = fs.readFileSync(file, 'utf8')
  for (const key of ['b_charge', 'laser_fire', 'pickup_real'])
    assert.ok(html.includes('"extra-' + key + '":"data:audio/mpeg;base64,' + clips[key] + '"'))
}
for (let stage = 0; stage < 5; stage++) {
  const events = [],
    g = {
      stage,
      beams: [],
      opts: { difficulty: 1 },
      traces: [[]],
      uidFor: (b) => b,
      event: (k, o) => events.push([k, o]),
    }
  const a = { x: 0, y: 0, z: 32, id: 1, typeId: 11 },
    p = { x: 0, y: 0, slot: 0 }
  cast(g, a, p)
  assert.equal(events.length, 1)
  assert.equal(events[0][1].laserCharge, stage !== 2)
  assert.deepEqual(g.beams.filter((x) => x.type === 5 && !x.minor).length, [2, 2, 0, 4, 1][stage])
  cast(g, a, p, true)
  assert.equal(g.beams.at(-1).minor, true)
  assert.equal(events.length, 1)
}
const { b, p } = await launch()
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  const rows = await p.evaluate(async () => {
    qa.freeze = true
    const c = new OfflineAudioContext(2, 44100 * 6, 44100)
    await qa.samples(c)
    const rows = []
    const create = c.createBufferSource.bind(c)
    c.createBufferSource = () => {
      const s = create(),
        start = s.start.bind(s)
      s.start = (...args) => {
        rows.push([args[0], s.playbackRate.value, s.buffer.length])
        start(...args)
      }
      return s
    }
    for (const [t, k, data] of [
      [0, 'warning', { laserCharge: true }],
      [0.02, 'warning', { laserCharge: true }],
      [1.27, 'ray', {}],
      [1.27, 'ray', {}],
      [1.4, 'ray', {}],
      [3, 'ray', { minor: true }],
      [3.6, 'pickup', { kind: 'power' }],
      [4, 'warning', { laserCharge: false }],
    ]) {
      qa.synth(c, k, { ...data, id: 2, x: 0, z: 0 }, 2, t)
    }
    await c.startRendering()
    return rows
  })
  console.log(rows)
  assert.equal(rows.length, 7)
  assert.equal(rows[0][1], 1)
  for (const i of [1, 2, 3]) assert.ok(Math.abs(rows[i][1] - 0.95) < 0.00001)
  assert.equal(rows[1][2], rows[2][2])
  assert.equal(rows[1][2], rows[3][2])
  assert.ok(Math.abs(rows[4][1] - 1.06) < 0.00001)
  assert.deepEqual(
    rows.map((r) => r[0]),
    [0, 1.27, 1.4, 3, 3.6, 4, 4.22],
  )
  console.log('PASS reference MP3 data, all 5 casts, shared ray, classic pickup, simultaneous and staggered rays')
} finally {
  await b.close()
}
