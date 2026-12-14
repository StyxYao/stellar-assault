import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 450))
})
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  const snap = async (name) => p.screenshot({ path: 'qa/' + name + '.jpg', quality: 94 })
  await p.evaluate(async () => {
    await document.fonts.ready
    qa.store.shake = false
  })
  await snap('menu4')
  await p.click('[data-do=school]')
  await p.click('[data-do=train]')
  await p.keyboard.down('KeyD')
  await p.waitForFunction(() => qa.game.lesson.step === 1)
  await p.keyboard.up('KeyD')
  await snap('training')
  await p.evaluate(() => {
    qa.freeze = true
    qa.act('home')
    qa.act('practice')
  })
  let prev = 0
  for (const t of [0.85, 2.2, 4.9, 6.6, 8.5, 10.3, 13.6, 16]) {
    console.log(
      t,
      await p.evaluate(
        async (d, t) => {
          const g = qa.game
          const frame = () => {
            qa.render({
              game: g,
              state: 'play',
              stage: g.stage,
              settings: qa.store,
              t: g.warp + g.timer,
              dt: 1 / 30,
            })
            qa.hud(g, 'play', 1 / 30, t)
          }
          frame()
          await document.querySelector('#sky').decode()
          for (let j = 0; j < Math.round(60 * d); j++) {
            g.step(1 / 60, [{ tx: 2 + Math.sin(t), ty: 1 }])
            if (j % 5 === 0) frame()
          }
          frame()
          return [g.phase, g.boss.guard, qa.diagnostics().calls]
        },
        t - prev,
        t,
      ),
    )
    await snap('warp' + t)
    prev = t
  }
  await p.evaluate(() => {
    qa.act('home')
    qa.act('start')
  })
  for (let i = 0; i < 5; i++) {
    await p.evaluate(async (i) => {
      const g = qa.game
      g.begin(i)
      g.wave = 2
      g.addWave()
      g.nextWave = Infinity
      const frame = () => {
        qa.render({ game: g, state: 'play', stage: i, settings: qa.store, t: g.timer, dt: 1 / 30 })
        qa.hud(g, 'play', 1 / 30, g.timer)
      }
      frame()
      await document.querySelector('#sky').decode()
      for (let j = 0; j < 96; j++) {
        g.step(1 / 60, [{ x: j < 12 ? 1 : 0 }])
        if (j % 4 === 0) frame()
      }
      frame()
    }, i)
    await snap('map' + i)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
