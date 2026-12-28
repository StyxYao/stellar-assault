import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-400))
})
await p.exposeFunction('save31', (name, url) =>
  fs.writeFileSync('build/flare' + name + '.jpg', Buffer.from(url.split(',')[1], 'base64')),
)
try {
  for (const [width, height] of [
    [1280, 720],
    [844, 390],
    [390, 844],
  ]) {
    await p.goto('about:blank')
    await p.setViewport({
      width,
      height,
      hasTouch: width < 900,
      isMobile: width < 900,
    })
    await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
    await p.waitForFunction(() => window.qa?.state === 'menu')
    await p.evaluate(() => {
      qa.freeze = true
      qa.store.cinema = false
      qa.act('mode0')
      qa.act('timing28')
    })
    for (const code of width === 1280 ? [0, 3, 6, 2, 4, 8, 1, 5, 7] : [width === 390 ? 3 : 6]) {
      const rows = await p.evaluate(
        async (code, width) => {
          const stage = code % 5
          Object.assign(qa.store, {
            code,
            quality: width < 500 ? 0 : 2,
            calm: code === 7,
          })
          const g = Object.assign(
            qa.game,
            new qa.game.constructor({ codes: [code], stage, cinema: false }, qa.game.notify),
          )
          const a = g.team[0]
          Object.assign(a, { grace: 0, fire: 6 })
          Object.assign(g, { nextWave: 999, timer: 71, travel: 2800 })
          const draw = () => {
            qa.render({
              game: g,
              state: 'play',
              t: g.timer,
              dt: 1 / 60,
              settings: qa.store,
              code,
              stage,
            })
            qa.hud(g, 'play', 1 / 60, g.timer)
          }
          draw()
          await document.querySelector('#sky').decode()
          g.shoot({ x: a.x, y: a.y, z: 18 }, 0, 0, 20)
          const c = document.querySelector('#hud').getContext('2d')
          const marks = [],
            result = []
          for (let frame = 0; frame <= 176; frame++) {
            g.step(1 / 60, [{ x: frame === 43 ? -1 : 0, roll: frame === 43 }])
            qa.updateAlerts29(g, 'play', null, 1, null, 1 / 60, () => marks.push(frame))
            if (![14, 22, 32, 41, 43, 47, 52, 67, 95, 176].includes(frame)) continue
            draw()
            const [x, y] = qa.coreProject31(a)
            const [ax, ay] = qa.project(a.x, a.y, a.z)
            if (frame === 22 && qa.store.quality && Math.hypot(ax - x, ay - y) < 0.2)
              throw Error('missing gyro projection')
            const ratio = c.canvas.width / innerWidth
            const px = c.getImageData(x * ratio - 2, y * ratio - 2, 5, 5).data
            result.push([frame, Array.from(px.slice(48, 52)), a.perfect, a.riposte])
            if (code % 3 === 0 || code === 7) {
              const out = document.createElement('canvas')
              out.width = innerWidth
              out.height = innerHeight
              const d = out.getContext('2d')
              for (const k of ['sky', 'view'])
                d.drawImage(document.getElementById(k), 0, 0, innerWidth, innerHeight)
              qa.expose32(d)
              d.drawImage(c.canvas,0,0,innerWidth,innerHeight)
              await window.save31(width + '-' + code + '-' + frame, out.toDataURL('image/jpeg', 0.94))
            }
          }
          return { result, marks, evades: g.evades }
        },
        code,
        width,
      )
      assert.equal(rows.evades, 1)
      assert.equal(rows.marks.length, 1)
      for (const [frame, rgba] of rows.result)
        if ([22, 32, 41, 43].includes(frame)) assert(Math.min(...rgba) > 148, JSON.stringify(rows))
      assert.equal(rows.result.at(-1)[3], 0)
      console.log('PASS', width, code, rows.marks)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
