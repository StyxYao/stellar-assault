import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  for (const [w, h] of [
    [1440, 810],
    [390, 844],
    [844, 390],
  ]) {
    await p.goto('about:blank')
    await p.setViewport({ width: w, height: h, isMobile: w < 1000, hasTouch: w < 1000 })
    await p.goto(pathToFileURL('build/Chrome.html').href + '#qa')
    await p.waitForFunction(() => window.qa?.state === 'menu')
    await p.evaluate(async (w) => {
      await document.fonts.ready
      qa.freeze = true
      qa.store.cinema = false
      qa.store.music = qa.store.sound = 0
      if (w === 1440) qa.act('team')
      qa.act('start')
      const g = qa.game
      g.timer = 12
      g.drop('pod', 2.3, 0.8, 29)
      window.frame = () => {
        qa.render({ state: 'play', game: g, t: 12, dt: 1 / 60, settings: qa.store, stage: 0 })
        qa.hud(g, 'play', 1 / 60, 12)
      }
      window.frame()
      await document.querySelector('#sky').decode()
    }, w)
    await p.evaluate(() => window.frame())
    await p.screenshot({ path: 'build/guide' + w + '.jpg', quality: 92 })
  }
  assert.deepEqual(errors, [])
  console.log('PASS Chrome edition, co-op, portrait and landscape rescue instrumentation')
} finally {
  await b.close()
}
