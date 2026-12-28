import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
try {
  const old = process.argv.includes('baseline')
  const root = old ? '../stellar-assault-3d-alpha23-studio' : '.'
  await p.goto(pathToFileURL(resolve(root, 'release/Stellar-Assault-3D.html')).href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.freeze = true
    Object.assign(qa.store, { cinema: false, quality: 2, sound: 0, music: 0, code: 0 })
    qa.act('mode0')
    qa.act('start')
    const g = qa.game
    g.begin(2)
    Object.assign(g, { entry: 0, timer: 45, travel: 1400, nextWave: Infinity })
    Object.assign(g.team[0], { fire: 99, grace: 0 })
  })
  let baseline
  for (const [quality, count, calm] of [
    [2, 0, false],
    [2, 74, false],
    [2, 8, false],
    [1, 16, true],
    [0, 8, false],
    [2, 0, false],
  ]) {
    const result = await p.evaluate(
      ({ quality, count, calm }) => {
        Object.assign(qa.store, { quality, calm })
        const game = qa.game
        game.shots = []
        for (let i = 0; i < count; i++) {
          const x = ((i % 8) - 3.5) * 1.68,
            y = 3.2 - (i >> 3) * 0.7
          game.shots.push(
            game.uidFor({
              hostile: true,
              x,
              y,
              z: count === 8 ? 2 : 3 + (i >> 3) * 3,
              startZ: 52,
              kind: i % 8,
              vx: -x * 0.8,
              vy: -y * 0.8,
              vz: -28,
              r: i % 8 === 1 ? 0.5 : 0.32,
            }),
          )
        }
        for (let i = 0; i < 12; i++)
          qa.render({ game, state: 'play', stage: 2, t: 45 + i / 60, dt: 1 / 60, settings: qa.store })
        const d = qa.diagnostics()
        return { count: d.incoming, stats: [d.calls, d.triangles], keys: Object.keys(d) }
      },
      { quality, count, calm },
    )
    console.log(quality, count, result.count, result.stats ?? result.keys)
    if (!old) assert.equal(result.count, count)
    if (!old && quality === 2) {
      baseline ??= result.stats[0]
      assert.equal(result.stats[0], baseline + Number(count > 0), 'single batch including after a quality switch')
    }
    if (count)
      await p.screenshot({
        path: 'build/' + (old ? 'old' : 'new') + quality + '-' + count + '.jpg',
        quality: 94,
      })
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
