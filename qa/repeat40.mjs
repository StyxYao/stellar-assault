// Warmed engine, fresh stage at each sample. RAF timing measures browser
// scheduling and visible work together. It is not a physical-device test.
import { launch } from './base.mjs'
import { peaks39, portals36, portals37 } from '../src/transit36.js'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  results = [],
  errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error' || /INVALID_OPERATION/.test(m.text())) errors.push(m.text().slice(0, 240))
})
try {
  for (const revision of [39, 40])
    for (const [width, height, quality] of [[1920, 1080, 2]]) {
      await p.setViewport({
        width,
        height,
        isMobile: width < 1000,
        hasTouch: width < 1000,
      })
      await p.goto('about:blank')
      await p.goto(
        pathToFileURL('../stellar-assault-3d-alpha' + revision + '/release/Stellar-Assault-3D.html').href +
          '#qa',
      )
      await p.waitForFunction(() => window.qa?.state === 'menu')
      await p.evaluate((quality) => {
        qa.freeze = true
        Object.assign(qa.store, {
          code: 0,
          quality,
          calm: false,
          cinema: false,
          sound: 0,
          music: 0,
          view: 0,
        })
        qa.act('mode0')
        qa.act('timing28')
      }, quality)
      for (let stage = 4; stage < 5; stage++) {
        const times = [peaks39[0][stage], peaks39[1][stage], portals36[stage][0], portals37[stage][1]]
        for (const [id, at] of [324, 324, 324, 324].entries()) {
          const sample = await p.evaluate(
            async (stage, at) => {
              const g = Object.assign(
                qa.game,
                new qa.game.constructor({ stage, codes: [0], cinema: true }, () => {}),
              )
              Object.assign(g, {
                timer: at - 1.5,
                travel: (at - 1.5) * 36,
                entry: 0,
                nextWave: 999,
                wave: 7,
              })
              if (at > 200) g.miniRun.cleared = g.miniRun.schedule.length
              Object.assign(g.team[0], {
                grace: 6,
                weapon: 0,
                weaponLock: true,
                level: 6,
              })
              const stalls = [],
                gaps = [],
                js = []
              let expected = 0,
                calls = 0,
                tris = 0,
                shots = 0,
                prev
              const draw = () =>
                qa.render({
                  game: g,
                  state: 'play',
                  stage,
                  t: g.timer,
                  dt: 1 / 60,
                  settings: qa.store,
                })
              draw()
              await document.querySelector('#sky').decode()
              for (let n = 0; n < 180; n++) {
                const stamp = await new Promise(requestAnimationFrame),
                  start = performance.now()
                if (n === 0 || n === 72) g.addWave()
                expected += ((g.freeze > 0 ? 0.2 : 1) * (g.slow > 0 ? 0.32 : 1)) / 60
                g.step(1 / 60, [{ tx: Math.sin(n * 0.036) * 1.8, ty: 0.6 * Math.cos(n * 0.04) }])
                draw()
                qa.hud(g, 'play', 1 / 60, g.timer)
                if (n >= 30) {
                  if (stamp - prev > 30) stalls.push([n, g.timer, stamp - prev, js.at(-1)])
                  gaps.push(stamp - prev)
                  js.push(performance.now() - start)
                  const d = qa.diagnostics()
                  calls = Math.max(calls, d.calls)
                  tris = Math.max(tris, d.triangles)
                  shots = Math.max(shots, g.shots.length)
                }
                prev = stamp
              }
              const pct = (a, x) => Number(a.sort((a, b) => a - b)[Math.floor(a.length * x)].toFixed(2))
              return {
                phase: g.phase,
                stalls,
                expected,
                elapsed: g.timer - at + 1.5,
                calls,
                tris,
                shots,
                fps: +((gaps.length * 1000) / gaps.reduce((a, b) => a + b, 0)).toFixed(2),
                js95: pct(js, 0.95),
                p95: pct(gaps, 0.95),
                max: pct(gaps, 0.999),
                over50: gaps.filter((v) => v > 50).length,
              }
            },
            stage,
            at,
          )
          assert.equal(sample.phase, 'run')
          assert.ok(
            sample.elapsed > 2.1 && Math.abs(sample.elapsed - sample.expected) < 1e-6,
            JSON.stringify(sample),
          )
          assert.ok(sample.calls > 0 && sample.tris > 0 && sample.shots > 0)
          assert.deepEqual(errors, [])
          results.push({ revision, width, height, quality, stage, id, at, ...sample })
          console.log(width, stage, at, sample.fps, sample.p95, sample.max)
          writeFileSync('docs/qa40/repeat.json', JSON.stringify(results, null, 2))
        }
      }
    }
  console.log('PASS', results.length, 'RAF windows')
} finally {
  await b.close()
}
