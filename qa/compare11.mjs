import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
try {
  await p.setViewport({ width: 1280, height: 720 })
  for (const v of [12, 13]) {
    const path = (v === 12 ? '../stellar-assault-3d-alpha12/' : '') + 'release/Stellar-Assault-3D.html'
    await p.goto(pathToFileURL(path).href + '#qa')
    await p.evaluate(async () => {
      qa.freeze = true
      await document.fonts.ready
      Object.assign(qa.store, {
        code: 2,
        music: 0,
        sound: 0,
        quality: 2,
        view: 0,
        shake: false,
        cinema: false,
      })
      qa.act('mode1')
      qa.act('start')
    })
    for (let stage = 0; stage < 5; stage++) {
      const result = await p.evaluate(async (stage) => {
        let g = qa.game
        g.begin(stage)
        g.spawnBoss()
        g.entry = 0
        g.event('contact')
        const f = () => qa.render({ state: 'play', game: g, t: 1.6, dt: 1 / 60, settings: qa.store, stage })
        g.boss.t = 3.4
        g.boss.z = 44
        g.boss.x = 0
        g.boss.y = 1
        g.team[0].x = -3
        g.team[0].y = -1
        g.team[0].fire = 0
        f()
        await document.querySelector('#sky').decode()
        for (let i = 0; i < 75; i++) f()
        qa.hud(g, 'play', 1 / 60, 1.6)
        return qa.diagnostics()
      }, stage)
      console.log(v, stage, result.hdr, result.triangles, result.calls)
      await p.screenshot({ path: 'qa/compare-' + v + '-' + stage + '.jpg', quality: 94 })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
