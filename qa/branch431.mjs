import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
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
    qa.act('stage')
    qa.act('start')
  })
  for (const [width, height, quality, dir] of [
    [960, 540, 2, -1],
    [390, 844, 1, 1],
    [780, 360, 0, -1],
  ]) {
    await p.setViewport({ width, height })
    await p.evaluate(
      ([quality, dir]) => {
        Object.assign(qa.store, { quality, cinema: true, calm: quality === 0 })
        const g = Object.assign(
          qa.game,
          new qa.game.constructor({ stage: 1, codes: [0], cinema: true }, () => {}),
        )
        g.timer = 125.9
        g.travel = g.timer * 35
        g.nextWave = 200
        window.tick431 = () => {
          g.step(1 / 60, [{ x: g.timer >= 126.35 && g.timer < 130.1 ? dir : 0 }])
        }
      },
      [quality, dir],
    )
    for (let n of [3.3, 4.82, 5.55, 6.75, 11.9, 15.6]) {
      const data = await p.evaluate(async (n) => {
        const g = qa.game
        const draw = () =>
          qa.render({
            game: g,
            state: 'play',
            stage: 1,
            code: 0,
            t: 125.9 + n,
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
        qa.hud(g, 'play', 1 / 60, 125.9 + n)
        return [g.timer, g.witness41, g.detour431]
      }, n)
      console.log(width, n, data)
      if (n === 15.6) assert.equal(data[2], dir)
      await p.screenshot({ type: 'jpeg', quality: 91, path: 'build/fork-' + width + '-' + n + '.jpg' })
      assert.deepEqual(errors, [])
    }
    await p.evaluate(() => {
      window.frame431 = 0
    })
  }
} finally {
  await b.close()
}
