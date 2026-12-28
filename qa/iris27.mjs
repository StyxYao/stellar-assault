import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-510))
})
try {
  await p.setViewport({ width: 1440, height: 810 })
  await p.goto(
    pathToFileURL((process.env.BASE27 || '') + 'release/Stellar-Assault-3D.html').href + '#qa',
  )
  await p.evaluate(async () => {
    qa.freeze = true
    Object.assign(qa.store, {
      cinema: true,
      calm: false,
      shake: false,
      quality: 2,
      music: 0,
      sound: 0,
    })
    qa.act('practice')
    window.g = qa.game
    await document.querySelector('#sky').decode()
    window.render = (t) => {
      qa.render({
        game: g,
        state: 'play',
        stage: 4,
        t,
        dt: 0.016,
        settings: qa.store,
      })
      qa.hud(g, 'play', 0.016, t)
    }
    window.advance = () => {
      for (let j = 0; j < 601; j++) g.step(1 / 60)
    }
  })
  for (const [i, t] of [
    4.5, 7.6, 9.91, -1, 1.61, 3.68, 5.69, 7.4, 9.92, -1, -2, -3, -4, -5, -6,
  ].entries()) {
    const sample = await p.evaluate((t) => {
      if (t > 0) g.warp = t
      else if (t === -1) {
        g.warp = 9.99
        g.step(0.018)
        for (let i = 0; i < 66; i++) g.step(1 / 60)
      } else if (t === -2) {
        for (const a of g.actors.slice(1, 4)) g.hit(a, 1e6)
        for (let i = 0; i < 87; i++) g.step(1 / 60)
      } else if (t <= -4) {
        if (t === -4) g.hit(g.boss, 1e6)
        for (let i = 0; i < (t === -4 ? 25 : 33); i++) g.step(1 / 60)
      } else {
        for (const a of g.actors.slice(1)) g.hit(a, 1e6)
        g.hit(g.boss, g.boss.max * 0.37)
        for (let i = 0; i < 120; i++) g.step(1 / 60)
      }
      for (let k = 0; k < 45; k++) render(t > 0 ? t : g.timer)
      return [
        g.phase,
        g.merging,
        g.boss?.crystal,
        g.boss.guard,
        qa.diagnostics().alignment?.errors?.length,
      ]
    }, t)
    if (t <= -4) assert.equal(sample[0], 'exit')
    if (i === 3) assert.ok(sample[2])
    if (i === 9) assert.equal(sample[3], 5)
    if (i === 11) assert.equal(sample[3], 0)
    console.log(i, sample)
    await p.screenshot({
      path: 'build/' + (process.env.PREFIX || 'iris') + String(i).padStart(2, '0') + '.jpg',
      quality: 92,
    })
    if (i === 3) await p.evaluate(() => g.hit(g.boss, 1e6))
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
