// Compare the brightest inner tracer band to the darkest separation ring.
// Keep the full gameplay post-process enabled, including history and bloom.
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('INVALID_OPERATION')) errors.push(m.text())
})
try {
  for (const [w, h, q] of [
    [1280, 720, 2],
    [844, 390, 1],
    [390, 844, 0],
  ]) {
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 })
    await p.goto('about:blank')
    await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
    await p.waitForFunction(() => window.qa?.state === 'menu')
    const data = await p.evaluate(
      async (w, h, quality) => {
        qa.freeze = true
        Object.assign(qa.store, { code: 0, cinema: false, calm: false, quality, sound: 0, music: 0 })
        qa.act('mode0')
        qa.act('timing28')
        const image = document.createElement('canvas')
        image.width = w
        image.height = h
        const c = image.getContext('2d', { willReadFrequently: true })
        const out = [],
          pics = []
        const sky = document.querySelector('#sky'),
          view = document.querySelector('#view')
        for (let stage = 0; stage < 5; stage++) {
          const g = Object.assign(
            qa.game,
            new qa.game.constructor({ stage, codes: [0], cinema: false }, qa.game.notify),
          )
          Object.assign(g, { entry: 0, travel: 3200, timer: stage === 2 ? 42 : 14, nextWave: 999 })
          g.team[0].fire = 20
          const render = () =>
            qa.render({ game: g, state: 'play', stage, code: 0, t: g.timer, dt: 1 / 60, settings: qa.store })
          render()
          await sky.decode()
          const paint = () => {
            c.drawImage(sky, 0, 0, w, h)
            c.drawImage(view, 0, 0, w, h)
            const pixels = c.getImageData(0, 0, w, h).data
            return (x, y) => {
              const j = 4 * (Math.floor(y) * w + Math.floor(x))
              return 0.2126 * pixels[j] + 0.7152 * pixels[j + 1] + 0.0722 * pixels[j + 2]
            }
          }
          for (let k = 0; k < 2; k++) {
            const z = k ? 18 : 4
            g.shots = []
            for (let j = 0; j < 5; j++) render()
            const base = paint()
            for (let i = 0; i < 15; i++)
              g.shots.push({
                id: i + 1,
                hostile: true,
                kind: i % 8,
                x: ((i % 5) - 2) * 2.32,
                y: (Math.floor(i / 5) - 1) * 2,
                z,
                vx: 0,
                vy: 0,
                vz: -19,
                r: 0.34,
                startZ: 40,
              })
            for (let j = 0; j < 5; j++) render()
            const sample = paint()
            if (!k && w === 1280 && (stage === 2 || stage === 3))
              pics.push([stage, image.toDataURL('image/jpeg', 0.95)])
            for (const shot of g.shots) {
              const [x, y] = qa.project(shot.x, shot.y, z)
              if (x < 15 || y < 15 || x > w - 15 || y > h - 15) continue
              const fov = qa.diagnostics().route
              if (!Number.isFinite(fov.yaw)) throw Error('missing route')
              const [a, b] = qa.project(shot.x + 0.34, shot.y, z)
              const r = Math.hypot(a - x, b - y)
              for (let i = 0; i < 8; i++) {
                const u = Math.cos((i * Math.PI) / 4) * r,
                  v = Math.sin((i * Math.PI) / 4) * r
                let peak = 0,
                  trough = 255
                for (let j = 0; j <= 14; j++) {
                  const t = j / 10,
                    l = sample(x + u * t, y + v * t)
                  if (t <= 0.7) peak = Math.max(peak, l)
                  if (t >= 0.9) trough = Math.min(trough, l)
                }
                out.push([base(x, y), peak - trough, r])
              }
            }
          }
        }
        return { out, pics }
      },
      w,
      h,
      q,
    )
    for (const [stage, url] of data.pics)
      fs.writeFileSync('build/contrast33-' + stage + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
    assert(data.out.length > 600)
    for (const subset of [data.out, data.out.filter((x) => x[0] >= 125)]) {
      if (!subset.length) continue
      const values = subset.map((x) => x[1]).sort((a, b) => a - b)
      console.log(
        w,
        subset === data.out ? 'all' : 'bright',
        values.length,
        'p10 p50 p90',
        ...[0.1, 0.5, 0.9].map((i) => Math.round(values[Math.floor(values.length * i)])),
        'below 50',
        values.filter((x) => x < 50).length,
      )
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
