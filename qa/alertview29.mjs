import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  for (const code of [0, 3, 6]) {
    await p.evaluate(async (code) => {
      qa.freeze = true
      Object.assign(qa.store, { code, quality: 1, view: 0, sound: 0, music: 0, shake: false })
      qa.act('timing28')
      const g = qa.game
      window.at = (frame) => {
        while (g.lesson.age < frame / 60 - 0.001) g.step(1 / 60)
        qa.render({ game: g, state: 'play', stage: 0, t: g.timer, dt: 1 / 60, settings: qa.store })
        qa.hud(g, 'play', 1 / 60, g.timer)
        return g.team[0].code
      }
      at(60)
      await document.querySelector('#sky').decode()
    }, code)
    for (const frame of [122, 141]) {
      assert.equal(await p.evaluate((n) => at(n), frame), code)
      await p.screenshot({
        path: 'build/alert29-' + code + '-' + frame + '.jpg',
        quality: 95,
        clip: { x: 272, y: 320, width: 540, height: 450 },
      })
    }
    await p.evaluate(() => qa.act('home'))
  }
  assert.deepEqual(errors, [])
  console.log('PASS Chrome three hulls and perfect windows, see build/alert29-*.jpg')
} finally {
  await b.close()
}
