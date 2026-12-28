import assert from 'node:assert/strict'
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import { endings, reelFor } from '../src/story.js'
const out = 'build/cine/'
fs.mkdirSync(out, { recursive: true })
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 240))
})
try {
  await p.goto(
    pathToFileURL((process.env.CINE_ROOT || '.') + '/release/Stellar-Assault-3D.html').href + '#qa',
  )
  await p.waitForFunction(() => window.qa?.state === 'menu', { timeout: 7000 })
  await p.evaluate(async () => {
    await document.fonts.ready
    qa.freeze = true
    const calls = []
    const ctx = document.querySelector('#hud').getContext('2d')
    const text = ctx.fillText.bind(ctx)
    ctx.fillText = (str, x, y, ...args) => {
      calls.push([str, x, y, ctx.globalAlpha])
      return text(str, x, y, ...args)
    }
    window.capture = ({ i, t, success, finale, large, quality, calm }) => {
      Object.assign(qa.store, { large, quality, calm })
      calls.length = 0
      qa.cinema({ i, t, success, finale, codes: [i % 9, 4] }, qa.store)
      const comp = document.createElement('canvas')
      comp.width = innerWidth
      comp.height = innerHeight
      const c = comp.getContext('2d')
      for (const id of ['#view', '#hud'])
        c.drawImage(document.querySelector(id), 0, 0, innerWidth, innerHeight)
      return {
        words: calls
          .filter(
            ([str, x, y, opacity]) =>
              opacity > 0.7 &&
              y > innerHeight * 0.8 &&
              y < innerHeight &&
              Math.abs(x - innerWidth * 0.5) < 1,
          )
          .map(([str]) => str)
          .join(''),
        image: comp.toDataURL('image/jpeg', 0.91).split(',')[1],
      }
    }
  })
  for (const [width, height, quality] of [
    [960, 540, 2],
    [390, 844, 1],
    [568, 320, 0],
  ]) {
    await p.setViewport({ width, height })
    let j = 0
    for (let i = 0; i < 10; i++) {
      const states =
        i === 9 && width === 960
          ? [3.3, 5.95, 9.18, 11.12]
          : width === 960
            ? [1.65, 5.95, 9.18, 11.12]
            : [5.95, 9.18]
      for (const t of states) {
        const success = width === 960 ? t < 8 : width === 390
        const finale = i === 9 ? endings[width === 960 ? j % 4 : width === 390 ? 3 : 1] : null
        const { image, words } = await p.evaluate((x) => capture(x), {
          i,
          t,
          success,
          finale,
          quality,
          large: width !== 960,
          calm: width === 568,
        })
        fs.writeFileSync(
          out + width + '-' + String(j++).padStart(2, '0') + '.jpg',
          Buffer.from(image, 'base64'),
        )
        if (i === 9 && t >= 4.2 && t < 8) {
          assert.equal(words, '', 'Leave room for the knocks')
        } else if (t > 2.6) {
          const transcript = reelFor(i, success, finale)
          assert.ok(
            words.includes(transcript[t < 7.2 ? 2 : 4]),
            JSON.stringify({ i, t, width, words, transcript }),
          )
        }
        assert.deepEqual(errors, [])
      }
    }
    console.log('PASS', width, j, 'shots')
  }
} finally {
  await b.close()
}
