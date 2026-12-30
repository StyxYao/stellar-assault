import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { portals36, portals37 } from '../src/transit36.js'
const { b, p } = await launch(),
  errors = []
const ref = process.argv.includes('--before')
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.setViewport({ width: 960, height: 540 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.freeze = true
    Object.assign(qa.store, { code: 0, quality: 2, sound: 0, music: 0, cinema: false, calm: false })
    qa.act('mode0')
    qa.act('timing28')
  })
  const rows = []
  for (const [leg, table] of [portals36, portals37].entries())
    for (const [stage, [, exit]] of table.entries()) {
      const { samples, jpg } = await p.evaluate(
        async (stage, exit) => {
          const g = Object.assign(
            qa.game,
            new qa.game.constructor({ stage, codes: [0], cinema: true }, () => {}),
          )
          const sky = document.querySelector('#sky'),
            view = document.querySelector('#view')
          const draw = () =>
            qa.render({ game: g, state: 'play', stage, code: 0, t: g.timer, dt: 1 / 60, settings: qa.store })
          Object.assign(g, { timer: exit - 3, travel: 36 * (exit - 3), entry: 0, nextWave: 999 })
          draw()
          await sky.decode()
          await new Promise(requestAnimationFrame)
          const c = document.createElement('canvas')
          c.width = 480
          c.height = 270
          const ctx = c.getContext('2d', { willReadFrequently: true })
          let jpg
          const data = []
          for (const d of [-0.5, 0.24, 0.8, 1.6, 2.45, 2.65, 3]) {
            g.timer = exit + d
            g.travel = g.timer * 36
            for (let i = 0; i < 5; i++) draw()
            ctx.clearRect(0, 0, 480, 270)
            ctx.drawImage(view, 0, 0, 480, 270)
            const a = ctx.getImageData(0, 0, 480, 270).data
            let sum = 0,
              n = 0
            for (let y = 0; y < 130; y++)
              for (let x = 0; x < 480; x++) {
                sum += 1 - a[(y * 480 + x) * 4 + 3] / 255
                n++
              }
            data.push(+(sum / n).toFixed(4))
            if (d === 1.6) {
              ctx.globalCompositeOperation = 'destination-over'
              ctx.drawImage(sky, 0, 0, 480, 270)
              ctx.globalCompositeOperation = 'source-over'
              jpg = c.toDataURL('image/jpeg', 0.94).split(',')[1]
            }
          }
          return { samples: data, jpg }
        },
        stage,
        exit,
      )
      const label = ref ? 'before' : 'after'
      rows.push({ stage, leg, exit, samples })
      writeFileSync('build/sky41-' + label + '-' + leg + stage + '.jpg', Buffer.from(jpg, 'base64'))
      console.log(stage, leg, samples.join(' '))
    }
  writeFileSync('build/sky41-' + (ref ? 'before' : 'after') + '.json', JSON.stringify(rows, null, 2))
  if (!ref)
    for (const { samples } of rows)
      for (let i = 2; i < 5; i++) assert.ok(samples[i] > 0.4 * samples[6] && samples[i] > 0.05)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
