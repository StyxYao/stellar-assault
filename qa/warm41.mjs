// Fresh browser profile each time. Observe first four seconds plus the dial, echo and exit samples after chapter select.
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import { writeFileSync } from 'node:fs'
const results = []
for (const rev of ['base', 'defer', 'defer', 'base', 'base', 'defer']) {
  const { b, p } = await launch()
  try {
    await p.setViewport({ width: 1920, height: 1080 })
    const path = rev === 'base' ? 'build/first41.html' : 'release/Stellar-Assault-3D.html'
    await p.goto(pathToFileURL(path).href + '#qa')
    await p.waitForFunction(() => window.qa?.state === 'menu')
    const result = await p.evaluate(async () => {
      qa.freeze = true
      Object.assign(qa.store, { quality: 2, code: 0, cinema: false, calm: false, music: 0, sound: 0, open: 4 })
      await document.fonts.ready
      const raf = () => new Promise((resolve) => requestAnimationFrame(resolve))
      for (let i = 0; i < 30; i++) await raf()
      qa.act('mode0')
      for (let i = 0; i < 4; i++) qa.act('stage')
      const start = await raf()
      qa.act('start')
      const g = qa.game
      if (g.stage !== 4) throw Error('Stage ' + g.stage)
      const times = [],
        js = []
      g.nextWave = 999
      g.miniRun.cleared = g.miniRun.schedule.length
      let prev = start
      for (let n = 0; n < 348; n++) {
        if (n === 240) g.timer = 24
        if (n === 294) g.timer = 323.5
        const before = performance.now()
        g.step(1 / 60)
        qa.render({ game: g, state: 'play', stage: 4, code: 0, t: g.timer, dt: 1 / 60, settings: qa.store })
        qa.hud(g, 'play', 1 / 60, g.timer)
        js.push(performance.now() - before)
        const stamp = await raf()
        times.push(stamp - prev)
        prev = stamp
      }
      const round = (n) => Math.round(n * 10) / 10
      const block = (i, n) => {
        const v = times.slice(i, n)
        return {
          peak: round(Math.max(...v)),
          p95: round(v.slice().sort((a, b) => a - b)[Math.floor(0.95 * v.length)]),
          jsPeak: round(Math.max(...js.slice(i, n))),
        }
      }
      return {
        flight: block(1, 179), dial: block(179, 240),
        seek: block(240, 266), firstGhost: block(266, 294),
        gate: block(294, 348),
        first: round(times[0]),
        worst: round(Math.max(...times)),
        firstJS: round(js[0]),
        worstJS: round(Math.max(...js)),
        above50: times.filter((v) => v > 50).length,
        after30: round(Math.max(...times.slice(30))),
        samples: times.map(round),
      }
    })
    results.push({ rev, ...result })
    writeFileSync('docs/qa41/warm41.json', JSON.stringify(results))
    console.log(
      rev,
      result.first,
      result.worst,
      result.firstJS,
      result.dial.peak,
      result.firstGhost.peak,
      result.gate.peak,
    )
  } finally {
    await b.close()
  }
}
