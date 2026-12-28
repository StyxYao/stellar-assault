import { launch } from '../../qa/base.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
try {
  await p.setOfflineMode(true)
  const width = 390,
    height = 844,
    quality = 0
  for (let fresh = 0; fresh < 5; fresh++) {
    await p.setViewport({ width, height, hasTouch: width < 1000, isMobile: width < 1000 })
    await p.goto('about:blank')
    await p.goto(
      pathToFileURL('build/offline-Play/Stellar-Assault-3D/release/Stellar-Assault-3D.html').href + '#qa',
    )
    await p.waitForFunction(() => window.qa?.state === 'menu')
    const logs = await p.evaluate(async (quality) => {
      qa.freeze = true
      Object.assign(qa.store, { code: 0, cinema: false, calm: false, quality, sound: 0, music: 0 })
      const results = []
      for (let pass = 0; pass < 2; pass++) {
        const begin = performance.now()
        qa.act('fused28')
        const launchCost = performance.now()-begin
        const g = qa.game
        Object.assign(g.team[0], { fire: 20, grace: 30 })
        const gaps35 = [],
          long = [],
          observer = new PerformanceObserver((list) => {
            for (const x of list.getEntries()) long.push([Math.round(x.startTime), Math.round(x.duration)])
          })
        observer.observe({ type: 'longtask' })
        const stamps = [],
          dispatch = []
        const first=[]
        let attack = 0,
          n = 0
        for (let i = 0; i < 448; i++) {
          const t = await new Promise(requestAnimationFrame)
          if(i<=30) first.push(t)
          if (i > 30 && t - stamps.at(-1) > 34)
            gaps35.push({
              i,
              t: Math.round(t),
              gap: Math.round(t - stamps.at(-1)),
              prev: Math.round(dispatch.at(-1)),
            })
          if (i >= 30) stamps.push(t)
          if ([112, 155, 195, 240, 282].includes(i)) {
            const a = g.actors.find((a) => a.echo != null && a.hp > 0)
            g.hit(a, 1e6)
          }
          const now = performance.now()
          g.step(1 / 60, [{ tx: Math.sin(i / 50) * 4, ty: Math.cos(i / 60) * 1.9 }])
          qa.render({ game: g, state: 'play', stage: g.stage, t: g.timer, dt: 1 / 60, settings: qa.store })
          qa.hud(g, 'play', 1 / 60, g.timer)
          if (i >= 30) dispatch.push(performance.now() - now)
          attack = Math.max(attack, g.shots.filter((s) => s.salvo28).length)
          n = Math.max(n, g.shots.length)
        }
        const gaps = stamps
          .slice(1)
          .map((s, i) => s - stamps[i])
          .sort((a, b) => a - b)
        dispatch.sort((a, b) => a - b)
        const pct = (a, x) => Number(a[Math.floor(a.length * x)].toFixed(1))
        observer.disconnect()
        const d = qa.diagnostics()
        results.push({
          geo: d.geometries,
          launchMS:Math.round(launchCost),firstRAF:Math.round(first[0]-begin),
          warmMax:Math.round(Math.max(...first.slice(1).map((v,i)=>v-first[i]))),
          warmMS:Math.round(first.at(-1)-first[0]),
          gaps35,
          long,
          map: d.shadows.size,
          attack,
          n,
          fps: Number(((1000 * gaps.length) / (stamps.at(-1) - stamps[0])).toFixed(2)),
          js95: pct(dispatch, 0.95),
          p95: pct(gaps, 0.95),
          p99: pct(gaps, 0.99),
          stall100: gaps.filter((g) => g > 100).length,
        })
        qa.act('home')
      }
      return results
    }, quality)
    console.log(fresh, JSON.stringify(logs))
    assert.ok(logs.every((row) => row.attack === 5))
    assert.ok(logs[1].geo <= logs[0].geo + 5)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
