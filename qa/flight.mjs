import { launch } from './base.mjs'
import { steer } from './pilot.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-420))
})
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => !!window.qa)
  const snap = async (n) => p.screenshot({ path: 'qa/' + n + '.jpg', quality: 93 })
  await p.evaluate(async (s) => {
    await document.fonts.ready
    qa.freeze = true
    window.steer = eval('(' + s + ')')
  }, String(steer))
  await p.click('[data-do=orbitInfo]')
  await p.click('[data-do=orbit]')
  let start = 0
  for (let t of [0, 1.5, 3.4, 4.1, 5.6, 8.2, 11, 14, 17]) {
    let r = await p.evaluate(
      (t, start) => {
        const g = qa.game
        for (let j = 0; j < Math.round((t - start) * 60); j++) g.step(1 / 60, [steer(g)])
        qa.render({ game: g, state: 'play', dt: 1 / 30, t, stage: 0, settings: qa.store })
        qa.hud(g, 'play', 0.03, t)
        return [g.phase, g.orbit.collected, qa.diagnostics().calls]
      },
      t,
      start,
    )
    console.log(t, r)
    await snap('orb' + t)
    start = t
    if (r[0] !== 'run') break
  }
  console.log(
    await p.evaluate(
      () =>
        window.speechSynthesis?.getVoices().filter((v) => v.lang.startsWith('zh') && v.localService).length,
    ),
  )
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
