import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
const { b, p } = await launch()
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.evaluate(() => {
    qa.freeze = true
    Object.assign(qa.store, { sound: 0, music: 0, cinema: false, quality: 2, calm: false, view: 0 })
    qa.act('mode0')
    qa.act('start')
  })
  const rows = await p.evaluate(() => {
    const out = []
    const g = qa.game
    for (let st = 0; st < 5; st++) {
      g.begin(st)
      for (let t = 0; t < 360; t += 6) {
        Object.assign(g, { entry: 0, timer: t, travel: t * 35, nextWave: Infinity })
        g.step(1 / 60, [{ tx: 0, ty: 0 }])
        qa.render({ state: 'play', game: g, code: 0, t, dt: 1 / 30, settings: qa.store, stage: st })
        const r = qa.diagnostics().route
        out.push([st, t, +(r.yaw ?? 0).toFixed(2), +(r.bank ?? 0).toFixed(2), +(r.rise ?? 0).toFixed(2), +(r.sprint ?? 0).toFixed(2), r.shards ?? 0, r.split ?? 0])
      }
    }
    return out
  })
  for (const st of [0, 1, 2, 3, 4]) {
    const r = rows.filter((x) => x[0] === st)
    const lbl = ['yaw', 'bank', 'rise', 'sprint']
    const best = {}
    for (let k = 0; k < 4; k++) best[lbl[k]] = r.reduce((a, x) => (Math.abs(x[2 + k]) > Math.abs(a[2 + k]) ? x : a), r[0]).slice(1, 8)
    console.log('stage', st, JSON.stringify(best))
    console.log('  series', JSON.stringify(r.map((x) => [x[1], x[2], x[3], x[4], x[5], x[6], x[7]])))
  }
} finally {
  await b.close()
}
