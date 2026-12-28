import assert from 'node:assert/strict'
import { gateStatus } from '../src/cues30.js'
import { gap } from '../src/encounters.js'
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
const points = [gap(0, -1), gap(0, 1)]
const pilots = [0, 1].map((slot) => ({ slot, hp: 1, z: 0, ...points[0] }))
assert.equal(gateStatus(pilots, null, points), 'P1 已入环   /   P2 已入环')
pilots[1].z = 1.5
assert.equal(gateStatus(pilots, 1, points), 'P2 退回零纵深')
assert.equal(gateStatus(pilots, 0, points), 'P1 已入环')
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [320, 568],
    [1280, 720],
  ]) {
    await p.goto('about:blank')
    await p.setViewport({ width, height, hasTouch: true })
    await p.goto(
      pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href +
        '#qa',
    )
    await p.waitForFunction(() => window.qa?.state === 'menu', {
      timeout: 15000,
    })
    for (const crystal of [false, true]) {
      const labels = await p.evaluate(async (crystal) => {
        qa.freeze = true
        Object.assign(qa.store, {
          quality: 1,
          shake: false,
          music: 0,
          sound: 0,
        })
        qa.act('fused28')
        const g = qa.game,
          b = g.boss
        g.team.push({ ...g.team[0], slot: 1 })
        for (const ship of g.team)
          Object.assign(ship, {
            x: crystal ? 5.7 : 0,
            y: 0,
            z: 0,
            grace: 0,
            fire: 10,
          })
        Object.assign(b, { cycle: 1, beam: 0.82 })
        if (crystal) {
          g.actors = [b]
          Object.assign(b, {
            guard: 0,
            crystal: true,
            windows: [{ angle: 0, eta: 0.84 }],
          })
        }
        const labels = [],
          ctx = document.querySelector('#hud').getContext('2d')
        const fill = ctx.fillText
        ctx.fillText = function (...args) {
          labels.push(args[0])
          fill.apply(this, args)
        }
        qa.render({
          game: g,
          state: 'play',
          stage: 4,
          t: g.timer,
          dt: 0.016,
          settings: qa.store,
        })
        qa.hud(g, 'play', 0.016, g.timer)
        ctx.fillText = fill
        return labels
      }, crystal)
      const target = labels.find((t) =>
        String(t).includes(crystal ? 'P1 已入环   /   P2 已入环' : '合奏'),
      )
      console.log(width, target)
      assert(target, labels.join('|'))
      await p.screenshot({
        path: 'build/cues30-' + width + '-' + crystal + '.jpg',
      })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
