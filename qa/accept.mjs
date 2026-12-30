import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
let err = []
p.on('pageerror', (e) => err.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') err.push(m.text().slice(0, 420))
})
try {
  await p.goto(pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.store.resume = { stage: 2, opts: { codes: [0] } }
    qa.store.record.test = 127
    qa.freeze = true
  })
  await p.click('[data-do=school]')
  await p.click('[data-do=train]')
  const training = await p.evaluate(() => {
    const g = qa.game
    for (let j = 0; j < 1500 && g.phase === 'run'; j++) {
      const n = g.lesson.step
      g.step(1 / 60, [
        {
          x: n === 0 ? 1 : 0,
          tx: g.actors[0]?.x,
          ty: g.actors[0]?.y,
          roll: n === 2,
          dash: n === 3,
          focus: n === 4,
          bomb: n === 5,
        },
      ])
    }
    return [qa.state, qa.store.resume.stage, qa.store.record.test]
  })
  assert.deepEqual(training, ['trained', 2, 127])
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(() => qa.state), 'menu')
  await p.click('[data-do=school]')
  await p.click('[data-do=practice]')
  assert.equal(await p.evaluate(() => qa.game.phase), 'rift')
  await p.keyboard.press('Enter')
  assert.equal(await p.evaluate(() => qa.game.boss.crystal), true)
  await p.evaluate(() => qa.game.hit(qa.game.boss, 1e6))
  await p.keyboard.press('Enter')
  assert.equal(await p.evaluate(() => qa.game.boss.guard), 5)
  await p.evaluate(() => {
    const g = qa.game,
      a = g.team[0]
    a.grace = 0
    a.shield = 0
    a.force = 'broken'
    a.spare37 = false; a.hp = 1
    g.hurt(a)
  })
  await p.click('[data-do=retry]')
  assert.equal(await p.evaluate(() => qa.game.boss.guard), 5)
  const results = await p.evaluate(async () => {
    const g = qa.game
    let bench = {}
    qa.store.shake = false
    for (const quality of [1, 0, 2]) {
      const stamps = []
      qa.store.quality = quality
      for (let j = 0; j < 155; j++) {
        const now = await new Promise(requestAnimationFrame)
        if (j > 29) stamps.push(now)
        g.team[0].grace = 5
        g.step(1 / 60, [{ tx: -7, ty: -3 }])
        qa.render({ game: g, state: 'play', stage: 4, t: g.timer, dt: 1 / 60, settings: qa.store })
        qa.hud(g, 'play', 1 / 60, g.timer)
      }
      const ft = stamps
        .slice(1)
        .map((x, j) => x - stamps[j])
        .sort((a, b) => a - b)
      bench[quality] = [
        Math.round(((1000 * (stamps.length - 1)) / (stamps.at(-1) - stamps[0])) * 10) / 10,
        Math.round(ft[Math.floor(ft.length * 0.95)] * 10) / 10,
        qa.diagnostics().calls,
      ]
    }
    for (let a of g.actors.filter((a) => a.node)) g.hit(a, 1e5)
    g.hit(g.boss, 1e5)
    for (let j = 0; j < 140; j++) g.step(1 / 60)
    return [qa.state, qa.store.resume?.stage, qa.store.record.test, bench]
  })
  assert.deepEqual(results.slice(0, 3), ['won', 2, 127])
  console.log(
    'PASS training, skip, practice, retry, save isolation, fps/p95ms/draws',
    JSON.stringify(results[3]),
  )
  assert.deepEqual(err, [])
} finally {
  await b.close()
}
