// Run against the unpacked Play archive. Keep camera and impact time fixed.
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 128))
})
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(pathToFileURL('build/unpack401/Play/00-启动游戏.html').href)
  await p.waitForFunction(
    () => location.pathname.endsWith('/Stellar-Assault-3D.html') && document.querySelector('#view'),
  )
  const url = p.url()
  console.log('PASS Play entry')
  await p.goto('about:blank')
  await p.goto(url + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  const result = await p.evaluate(async () => {
    qa.freeze = true
    Object.assign(qa.store, { code: 0, quality: 2, sound: 0, music: 0, cinema: false, calm: false })
    qa.act('mode0')
    qa.act('timing28')
    const g = qa.game
    Object.assign(g, { stage: 0, timer: 29, travel: 1044, nextWave: 999, entry: 0 })
    const render = () =>
      qa.render({ game: g, state: 'play', code: 0, t: 29, dt: 1 / 60, stage: 0, settings: qa.store })
    render()
    const sky = document.querySelector('#sky'),
      view = document.querySelector('#view')
    await sky.decode()
    const canvas = document.createElement('canvas'),
      W = (canvas.width = innerWidth),
      H = (canvas.height = innerHeight)
    const c = canvas.getContext('2d', { willReadFrequently: true })
    function frame() {
      render()
      const scale = Math.max(W / sky.naturalWidth, H / sky.naturalHeight)
      const m = new DOMMatrix(getComputedStyle(sky).transform)
      c.fillStyle = '#030716'
      c.fillRect(0, 0, W, H)
      c.save()
      c.translate(W / 2, H / 2)
      c.transform(m.a, m.b, m.c, m.d, m.e, m.f)
      c.drawImage(
        sky,
        (-sky.naturalWidth * scale) / 2,
        (-sky.naturalHeight * scale) / 2,
        sky.naturalWidth * scale,
        sky.naturalHeight * scale,
      )
      c.restore()
      c.drawImage(view, 0, 0, W, H)
      // Isolate the strike, away from the player shield and parallax at the edges.
      return c.getImageData(493, 236, 208, 208).data
    }
    const rows = []
    for (const [level, calm] of [
      [0, false],
      [1, false],
      [4, false],
      [8, false],
      [8, true],
    ]) {
      qa.store.calm = calm
      for (let j = 0; j < 24; j++) render()
      const ref = frame()
      if (level) g.event('railBurst40', { x: 0, y: 1, z: 9, radius: 1.2 + 0.2 * (level - 1), level })
      for (let j = 0; j < 4; j++) render()
      const pic = frame()
      let sum = 0,
        count = 0,
        dim = 0
      for (let i = 0; i < pic.length; i += 4) {
        const d = pic[i] + pic[i + 1] + pic[i + 2] - ref[i] - ref[i + 1] - ref[i + 2]
        if (d < -24) dim++
        if (d > 12) {
          sum += d
          count++
        }
      }
      rows.push({ level, calm, sum, count, dim, jpg: canvas.toDataURL('image/jpeg', 0.95).split(',')[1] })
    }
    return rows
  })
  const stats = result.map(({ jpg, ...s }, i) => {
    writeFileSync('build/range40-' + i + '.jpg', Buffer.from(jpg, 'base64'))
    return s
  })
  console.table(stats)
  writeFileSync('docs/qa40/range.json', JSON.stringify(stats, null, 2))
  assert.ok(
    stats[1].count > stats[0].count && stats[2].count > stats[1].count && stats[3].count > stats[2].count,
  )
  assert.ok(stats[3].sum > stats[4].sum)
  // A solid alpha disk would erase the sky around the emitter. Allow small
  // temporal differences in glints and the convoy behind the impact point.
  assert.ok(stats[3].dim < stats[0].dim + 2500)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
