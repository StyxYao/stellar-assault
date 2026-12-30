import assert from 'node:assert/strict'
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import { endings } from '../src/story.js'
const out = 'build/cinema40/'
fs.mkdirSync(out, { recursive: true })
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 240))
})
try {
  await p.goto(pathToFileURL(process.env.CINE40 || 'release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.cinema, { timeout: 7000 })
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

  const moments = [
    [0.52, 1.62, 2.45, 8.6],
    [1.7, 4.68, 10.4],
    [8.61, 9.28],
    [4.8, 6.8, 10.35],
    [6.54, 7.8],
    [8.72, 9.64, 10.35],
    [6.02, 6.74, 7.93, 8.9],
    [4.65, 8.64, 10.59],
    [4.6, 6.43, 7.73],
    [4.34, 6.79, 11.2, 12.62, 13.9],
  ]
  let count = 0
  for (const [quality, calm, width, height] of [
    [2, false, 960, 540],
    [0, true, 405, 720],
    [0, false, 720, 405],
  ]) {
    await p.setViewport({ width, height })
    for (const [i, times] of moments.entries()) {
      for (const t of quality ? times : [times[1]]) {
        const { image, words } = await p.evaluate((x) => capture(x), {
          i,
          t,
          success: !!quality,
          finale: endings[quality ? 3 : 0],
          large: false,
          quality,
          calm,
        })
        const label = 'reel-' + i + '-' + t + '-' + width
        assert.ok(image.length > 12000, label)
        if (t > 2.8 && t < 7.8 && i !== 9) assert.ok(words.length, label)
        fs.writeFileSync(out + label + '.jpg', Buffer.from(image, 'base64'))
        assert.deepEqual(errors, [])
        count++
      }
    }
  }
  console.log('cinema40 passed', count)
} finally {
  await b.close()
}
