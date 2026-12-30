import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || /INVALID_OPERATION|shader error/i.test(m.text()))
    errors.push(m.text().slice(0, 110))
})
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.freeze = true
    Object.assign(qa.store, { code: 0, open: 4, quality: 2, sound: 0, music: 0, cinema: false, calm: false })
    qa.act('mode0')
    for (let i = 0; i < 4; i++) qa.act('stage')
    qa.act('start')
  })
  for (const [width, height, quality] of [
    [960, 540, 2],
    [390, 844, 1],
    [780, 360, 0],
  ]) {
    await p.setViewport({ width, height })
    await p.evaluate(
      ([quality]) => {
        Object.assign(qa.store, { quality, cinema: true, calm: quality === 0 })
        const g = Object.assign(
          qa.game,
          new qa.game.constructor({ stage: 4, codes: [0], cinema: true }, () => {}),
        )
        g.timer = 249.9
        g.travel = g.timer * 35
        g.nextWave = 310
        g.miniRun.cleared = g.miniRun.schedule.length
        window.tick431 = () => {
          g.step(1 / 60, [{ x: 0 }])
        }
      },
      [quality],
    )
    for (let n of [1.9, 2.6, 3.4, 5.25, 6.7, 7.4, 9.9]) {
      const data = await p.evaluate(async (n) => {
        const g = qa.game
        const draw = () =>
          qa.render({
            game: g,
            state: 'play',
            stage: 4,
            code: 0,
            t: 249.9 + n,
            dt: 1 / 60,
            settings: qa.store,
          })
        for (let j = window.frame431 || 0; j < Math.round(n * 60); j++) tick431()
        window.frame431 = Math.round(n * 60)
        draw()
        await new Promise((r) => requestAnimationFrame(r))
        await document
          .querySelector('#sky')
          .decode()
          .catch(() => {})
        for (let k = 0; k < 18; k++) draw()
        document.querySelector('#ui').classList.toggle('letterbox', !!g.witness41)
        qa.hud(g, 'play', 1 / 60, 249.9 + n)
        return [g.timer, g.witness41, g.detour431]
      }, n)
      console.log(width, n, data)
      assert.equal(data[1] > 0, n < 9.7)
      await p.screenshot({ type: 'jpeg', quality: 91, path: 'build/tag-' + width + '-' + n + '.jpg' })
      assert.deepEqual(errors, [])
    }
    await p.evaluate(() => {
      window.frame431 = 0
    })
  }
} finally {
  await b.close()
}
