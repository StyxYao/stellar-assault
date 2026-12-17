import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { p, b } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
const shot = (name) => p.screenshot({ path: 'build/' + name + '.jpg', quality: 92 })
try {
  await p.goto(pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(async () => {
    await document.fonts.ready
    qa.store.cinema = false
    qa.store.sound = qa.store.music = 0
  })
  await new Promise((r) => setTimeout(r, 700))
  await shot('hangar15')
  await p.evaluate(() => {
    qa.freeze = true
    qa.act('start')
  })
  for (const [i, j, width, height] of [
    [0, 0, 1440, 810],
    [1, 0, 1440, 810],
    [2, 0, 1440, 810],
    [3, 0, 1440, 810],
    [4, 2, 1440, 810],
    [4, 0, 844, 390],
    [4, 1, 390, 844],
  ]) {
    await p.setViewport({ width, height, isMobile: width < 1000, hasTouch: width < 1000 })
    const result = await p.evaluate(
      async (i, j) => {
        qa.freeze = true
        qa.store.cinema = false
        qa.store.sound = qa.store.music = 0
        qa.act('home')
        qa.act('start')
        if (qa.state !== 'play') throw Error(qa.state)
        const g = qa.game
        g.begin(i)
        g.nextWave = Infinity
        g.entry = 0
        g.team[0].grace = 99
        const frame = () => {
          qa.render({ state: 'play', game: g, t: g.timer, dt: 1 / 30, settings: qa.store, stage: i })
          qa.hud(g, 'play', 1 / 30, g.timer)
        }
        const at = g.miniRun.schedule[j].at
        g.miniRun.cleared = j
        g.timer = at - 2.4
        g.step(1 / 60)
        frame()
        await document.querySelector('#sky').decode()
        g.timer = at
        g.step(1 / 60)
        frame()
        for (let k = 0; k < 116; k++) {
          g.step(1 / 60)
          if (!(k % 8)) frame()
        }
        const minis = g.actors.filter((a) => a.mini)
        frame()
        return [minis.map((a) => a.miniType), qa.diagnostics?.().calls]
      },
      i,
      j,
    )
    console.log(i, j, result)
    assert.equal(result[0].length, i === 4 ? 2 : 1)
    await shot('mini' + i + '-' + j)
  }
  assert.deepEqual(errors, [])
  console.log('PASS 7 encounters and 3 display layouts')
} finally {
  await b.close()
}
