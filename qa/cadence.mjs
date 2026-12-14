import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
try {
  const old = process.argv.includes('old')
  await p.goto(
    pathToFileURL((old ? '../stellar-assault-3d-alpha12/' : '') + 'release/Stellar-Assault-3D.html').href +
      '#qa',
  )
  await p.evaluate(() => {
    Object.assign(qa.store, { sound: 0, music: 0, quality: 2, cinema: false, shake: true, view: 0 })
    qa.act('mode1')
    qa.act('start')
  })
  for (let i = 0; i < 5; i++) {
    const sample = await p.evaluate(async (i) => {
      const g = qa.game
      g.begin(i)
      g.spawnBoss()
      g.entry = 0
      g.boss.t = 3
      g.boss.fire = 0.5
      g.boss.beam = 0.94
      g.team[0].grace = 100
      const ts = [],
        xs = [],
        rs = []
      for (let n = 0; n < 255; n++) {
        const stamp = await new Promise(requestAnimationFrame)
        if (n >= 15) {
          ts.push(stamp)
          const d = qa.diagnostics()
          xs.push(d.pose?.[0] ?? g.boss.x)
          rs.push(d.pose?.[1] ?? Math.max(0, 1 - g.boss.beam / 1.55) ** 2)
        }
      }
      const diff = (a) => a.slice(1).map((v, j) => Math.abs(v - a[j]))
      const gaps = diff(ts).sort((a, b) => a - b)
      return {
        i,
        fps: +(239000 / (ts.at(-1) - ts[0])).toFixed(2),
        p95: +gaps[227].toFixed(1),
        over25: gaps.filter((x) => x > 25).length,
        repeated: diff(xs).filter((x) => x === 0).length,
        maxDriveDelta: +Math.max(...diff(rs)).toFixed(3),
        calls: qa.diagnostics().calls,
      }
    }, i)
    console.log(sample)
    if (!old) assert(sample.maxDriveDelta < 0.36)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
