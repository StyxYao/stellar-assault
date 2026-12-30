import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const label = process.argv[2] || 'candidate'
const file =
  (label === 'reference' ? '../stellar-assault-3d-alpha43/' : '') + 'release/Stellar-Assault-3D.html'
const scenarios = [
  [0, 0],
  [2, 3],
  [3, 6],
  [1, 4],
  [4, 7],
  [2, 0, 0],
  [3, 8, 1],
  [2, 1, 2, 0],
  [3, 5, 2, 12],
  [1, 0, 2, 54, true],
]
const rows = []
for (const [stage, code, quality = 2, stay = 54, rush = false] of scenarios) {
  const { b, p } = await launch()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180))
  })
  try {
    await p.setViewport({ width: 1920, height: 1080 })
    await p.goto(pathToFileURL(file).href + '#qa')
    await p.waitForFunction(() => window.qa?.state === 'menu')
    const row = await p.evaluate(
      async (stage, code, quality, stay, rush) => {
        Object.assign(qa.store, { code, quality, cinema: false, calm: false, open: 4, music: 0, sound: 0 })
        const raf = () => new Promise((r) => requestAnimationFrame(r))
        await document.fonts.ready
        qa.act('mode0')
        for (let i = 0; i < stage; i++) qa.act('stage')
        let prev = await raf()
        const menu = [],
          first = [],
          link = [0, 0],
          proto = WebGL2RenderingContext.prototype,
          orig = proto.linkProgram
        let playing = 0
        proto.linkProgram = function (...args) {
          link[playing]++
          return orig.apply(this, args)
        }
        for (let i = 0; i < stay; i++) {
          if (rush && i < 10) {
            qa.act('stage')
            qa.act('skin')
            qa.act('skin')
            qa.act('skin')
          }
          const now = await raf()
          menu.push(+(now - prev).toFixed(2))
          prev = now
        }
        const info = qa.diagnostics().launch431
        playing = 1
        qa.act('start')
        for (let i = 0; i < 13; i++) {
          const now = await raf()
          first.push(+(now - prev).toFixed(2))
          prev = now
        }
        return {
          stage: qa.game.stage,
          code: qa.game.team[0].code,
          quality,
          stay,
          rush,
          menu,
          first,
          link,
          info,
          state: qa.state,
        }
      },
      stage,
      code,
      quality,
      stay,
      rush,
    )
    assert.equal(row.stage, stage)
    assert.equal(row.code, code)
    assert.equal(row.state, 'play')
    assert.deepEqual(errors, [])
    rows.push(row)
    console.log(
      label,
      stage,
      quality,
      stay,
      'start',
      row.first[0],
      'peak',
      Math.max(...row.first),
      'menu',
      Math.max(0, ...row.menu),
      'link',
      row.link,
      row.info || '',
    )
    writeFileSync('build/launch431-' + label + '.json', JSON.stringify(rows, null, 2))
  } finally {
    await b.close()
  }
}
