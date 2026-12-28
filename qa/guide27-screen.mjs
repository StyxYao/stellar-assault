import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200))
})
try {
  for (const [width, height] of [
    [1440, 810],
    [844, 390],
    [390, 844],
  ]) {
    await p.goto('about:blank')
    await p.setViewport({
      width,
      height,
      isMobile: width < 900,
      hasTouch: width < 900,
    })
    await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
    await p.waitForFunction(() => window.qa?.state === 'menu')
    await p.evaluate(() => {
      qa.store.cinema = false
      qa.act('mode0')
      qa.act('start')
    })
    await p.waitForFunction(() => qa.game?.timer > 0.08)
    for (const [stage, scene] of [
      [0, 'rescue'],
      [1, 'gate'],
      [2, 'mark'],
      [3, 'convoy'],
      [4, 'approach'],
      [4, 'now'],
      [4, 'cool'],
      [4, 'perfect'],
    ]) {
      const labels = await p.evaluate(
        ({ stage, scene }) => {
          qa.freeze = true
          const g = qa.game
          g.begin(stage)
          g.timer = 17
          g.travel = 549
          g.combo = 8
          const ship = g.team[0]
          if (stage === 0) {
            g.drop('pod', 3.7, 1.1, 56)
            ship.odT = 4.6
          }
          if (stage === 1) {
            g.drop('ring', -2.9, 0, 20)
            g.drop('ring', 3, -1, 43)
          }
          if (stage === 2 || stage === 3) {
            g.wave = stage === 2 ? 1 : 3
            g.addWave()
            for (const a of g.actors) {
              a.z = 36
              a.t = 2
            }
          }
          if (stage === 4) {
            g.shots.push(
              g.uidFor({
                hostile: true,
                x: 0,
                y: 0,
                z: scene === 'approach' ? 10 : 4,
                vx: 0,
                vy: 0,
                vz: -20,
                r: 0.32,
                kind: 0,
              }),
            )
            if (scene === 'perfect') g.step(1 / 60, [{ roll: true }])
            if (scene === 'cool') ship.cool = 1.3
          }
          const ctx = document.querySelector('#hud').getContext('2d')
          const draw = ctx.fillText,
            labels = []
          ctx.fillText = function (text, ...args) {
            labels.push(String(text))
            return draw.call(this, text, ...args)
          }
          qa.render({
            game: g,
            state: 'play',
            stage,
            t: g.timer,
            dt: 1 / 60,
            settings: qa.store,
          })
          qa.hud(g, 'play', 1 / 60, g.timer)
          if (navigator.maxTouchPoints && stage === 4) {
            const signal = document.querySelector('[data-do="roll"]')?.dataset.evasion
            if (signal !== (scene === 'approach' ? 'track' : scene))
              throw Error(scene + ' button mismatch ' + signal)
          }
          ctx.fillText = draw
          return labels.join(' ')
        },
        { stage, scene },
      )
      assert.match(labels, /支线/)
      if (scene === 'now') assert.ok(labels.includes('翻滚'))
      if (scene === 'perfect') assert.ok(labels.includes('完美规避'))
      if (scene === 'cool') assert.ok(labels.includes('移开'))
      await p.screenshot({
        path: 'build/pilot-' + scene + '-' + width + '.jpg',
        quality: 91,
      })
    }
    console.log('PASS objective and roll HUD', width)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
