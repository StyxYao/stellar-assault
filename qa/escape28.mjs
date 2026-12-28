import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-650))
})
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  for (const [width, height, quality] of [
    [1440, 810, 2],
    [390, 844, 0],
    [844, 390, 1],
    [820, 1180, 2],
  ]) {
    await p.setViewport({ width, height, hasTouch: width < 1000, isMobile: width < 1000 })
    await p.evaluate(async (quality) => {
      qa.freeze = true
      Object.assign(qa.store, {
        quality,
        calm: !quality,
        shake: false,
        view: 0,
        music: 0,
        sound: 0,
        cinema: true,
      })
      qa.act('practice')
      window.g = qa.game
      await document.querySelector('#sky').decode()
      window.frames = (n) => {
        for (let j = 0; j < n; j++) g.step(1 / 60)
      }
      frames(601)
      g.hit(g.boss, 1e6)
      frames(601)
      for (let i = 0; i < 84; i++)
        qa.render({ game: g, state: 'play', stage: 4, t: g.timer, dt: 0.04, settings: qa.store })
      Object.assign(g.team[0], { grace: 40, fire: 99 })
    }, quality)
    for (const [label, n, kill] of [
      ['sealed', 12, 0],
      ['wind', 105, 0],
      ['crack', 11, 1],
      ['fly', 20, 0],
      ['clear', 1, 4],
      ['end', 64, 0],
    ]) {
      const d = await p.evaluate(
        (n, kill) => {
          const nodes = g.actors.filter((a) => a.echo != null && a.hp > 0)
          for (const a of nodes.slice(0, kill)) g.hit(a, 1e6)
          frames(n)
          for (let j = 0; j < 12; j++) {
            qa.render({ game: g, state: 'play', stage: 4, t: g.timer, dt: 1 / 60, settings: qa.store })
            qa.hud(g, 'play', 1 / 60, g.timer)
          }
          const d = qa.diagnostics()
          return [g.boss.guard, g.allies.length, Math.max(0, ...d.nodes, ...d.alignment.errors), d.jaws28]
        },
        n,
        kill,
      )
      console.log(width, label, d)
      assert.equal(d[0] + d[1], 5)
      assert.ok(d[2] < 0.1)
      assert.equal(d[3], label === 'end' ? 0 : 30)
      await p.screenshot({ path: 'build/' + width + label + '.jpg', quality: 93 })
    }
    await p.evaluate(() => qa.act('home'))
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
