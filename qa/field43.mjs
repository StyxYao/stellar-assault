import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { at41, duration41 } from '../src/witness41.js'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || /INVALID_OPERATION|shader error/i.test(m.text()))
    errors.push(m.text().slice(0, 1000))
})
const portrait = process.argv.includes('--portrait'),
  id = portrait ? 'port' : 'land'
try {
  await p.setViewport({ width: portrait ? 390 : 1152, height: portrait ? 844 : 648, deviceScaleFactor: 1 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.freeze = true
    Object.assign(qa.store, { code: 0, quality: 2, sound: 0, music: 0, cinema: false, calm: false })
    qa.act('mode0')
    qa.act('timing28')
  })
  for(const [stage,points] of [[2,[250.4,253.4]],[3,[113.4,116.4,151.6,153.55,155.1,157.6]],[4,[35.22,37.45,39.2,41.22,319.4,322.3]]]){
    for (const age of points) {
      const jpg = await p.evaluate(
        async (stage, at, left, age) => {
          const g = Object.assign(
            qa.game,
            new qa.game.constructor({ stage, codes: [0], cinema: true }, () => {}),
          )
          Object.assign(g, { timer: at, travel: at * 36, witness41: left, entry: 0, nextWave: 999 })
          const sky = document.querySelector('#sky')
          const draw = () =>
            qa.render({ game: g, state: 'play', stage, code: 0, t: at, dt: 1 / 60, settings: qa.store })
          draw()
          await new Promise((r) => requestAnimationFrame(r))
          await sky.decode().catch(() => sky.decode())
          for (let j = 0; j < 5; j++) draw()
          qa.hud(g, 'play', 1 / 60, g.timer)
          const c = document.createElement('canvas'),
            w = (c.width = innerWidth),
            h = (c.height = innerHeight)
          const ctx = c.getContext('2d'),
            k = Math.max(w / sky.naturalWidth, h / sky.naturalHeight) * 1.08
          ctx.drawImage(
            sky,
            (w - k * sky.naturalWidth) / 2,
            (h - k * sky.naturalHeight) / 2,
            k * sky.naturalWidth,
            k * sky.naturalHeight,
          )
          for (const name of ['view', 'hud']) ctx.drawImage(document.getElementById(name), 0, 0, w, h)
          return c.toDataURL('image/jpeg', 0.94).split(',')[1]
        },
        stage,
        age,
        0,
        age,
      )
      writeFileSync('build/field43-' + id + '-' + stage + '-' + age + '.jpg', Buffer.from(jpg, 'base64'))
      assert.deepEqual(errors, [])
    }
    console.log(id, stage, 'OK')
  }
} finally {
  await b.close()
}
