// Timestamps around native calls separate buffer synthesis from browser unlock.
import { pathToFileURL } from 'node:url'
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const { b, p } = await launch()
try {
  const rows = []
  await p.evaluateOnNewDocument(() => {
    const marks = (window.unlock431 = [])
    const mark = (op, ...info) => marks.push([op, +performance.now().toFixed(2), ...info])
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        mark('create')
        super(...args)
        mark('created', this.sampleRate)
      }
      createBuffer(...args) {
        mark('buffer', ...args)
        return super.createBuffer(...args)
      }
      decodeAudioData(...args) {
        mark('decode', args[0].byteLength)
        return super.decodeAudioData(...args)
      }
    }
  })
  for (const stay of [0, 1400]) {
    await p.goto(pathToFileURL('build/site/index.html').href + '?stay=' + stay + '#qa')
    await p.waitForFunction(() => window.qa?.state === 'menu')
    await new Promise((r) => setTimeout(r, stay))
    const result = await p.evaluate(() => {
      const stamps = [performance.now()]
      for (const id of ['mode0', 'stage', 'stage']) {
        qa.act(id)
        stamps.push(performance.now())
      }
      return { marks: window.unlock431, stamps }
    })
    const { marks, stamps } = result
    assert(marks.length)
    const gaps = marks
      .map(([op, t, ...args], i) => [op, ...args, Math.round((marks[i + 1]?.[1] ?? stamps[1]) - t)])
      .filter((a) => a.at(-1) > 3)
    console.log(
      stay,
      stamps.map((n) => Math.round(n - stamps[0])),
      gaps,
    )
    rows.push({ stay, ...result })
  }
  writeFileSync('build/unlock431-' + (process.argv[2] || 'test') + '.json', JSON.stringify(rows, null, 2))
} finally {
  await b.close()
}
