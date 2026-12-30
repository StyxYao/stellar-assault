import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import { writeFileSync } from 'node:fs'
import { at41, duration41 } from '../src/witness41.js'
const rows = []
const rev = process.argv[2] || 'after'
for (let stage of [4, 0, 1, 2, 3]) {
  const { b, p } = await launch()
  try {
    await p.setViewport({ width: 1920, height: 1080 })
    await p.goto(
      pathToFileURL(rev === 'before' ? 'build/before42.html' : rev === 'trial' ? 'build/trial42.html' : 'release/Stellar-Assault-3D.html').href +
        '#qa',
    )
    await p.waitForFunction(() => window.qa?.state === 'menu')
    const row = await p.evaluate(
      async (stage, duration, at) => {
        const raf = () => new Promise((r) => requestAnimationFrame(r))
        qa.freeze = true
        Object.assign(qa.store, {
          quality: 2,
          code: 0,
          cinema: false,
          calm: false,
          music: 0,
          sound: 0,
          open: 4,
        })
        await document.fonts.ready
        qa.act('mode0')
        for (let i = 0; i < stage; i++) qa.act('stage')
        for (let i = 0; i < 30; i++) await raf()
        let prev = await raf()
        qa.act('start')
        const g = qa.game
        if (g.stage !== stage) throw Error('stage')
        g.opts.cinema = true
        g.nextWave = 999
        const times = [],
          js = []
        for (let j = 0; j < 215; j++) {
          const start = performance.now()
          if (j === 34) g.timer = at - 10
          if (j === 130) g.timer = at
          if (j >= 130) g.witness41 = duration - (j - 130) / 12
          else g.timer += 1 / 60
          g.travel = g.timer * 36
          qa.render({ game: g, state: 'play', stage, code: 0, t: g.timer, dt: 1 / 60, settings: qa.store })
          qa.hud(g, 'play', 1 / 60, g.timer)
          js.push(+(performance.now() - start).toFixed(1))
          const now = await raf()
          times.push(+(now - prev).toFixed(1))
          prev = now
        }
        return {
          stage,
          start: times[0],
          enter: times[130],
          peak: Math.max(...times.slice(130)),
          prep: Math.max(...times.slice(36, 130)),
          js: js[130],
          times,
        }
      },
      stage,
      duration41,
      at41[stage],
    )
    rows.push(row)
    console.log(rev, ...Object.values(row).slice(0, -1))
    writeFileSync('docs/qa43/cost-' + rev + '.json', JSON.stringify(rows))
  } finally {
    await b.close()
  }
}
