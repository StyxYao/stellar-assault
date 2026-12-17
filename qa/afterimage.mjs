import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 360))
})
const click = (id) => p.click('[data-do=' + id + ']')
const snap = (name) => p.screenshot({ path: 'qa/' + name + '.jpg', quality: 94 })
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  assert.deepEqual(
    await p.evaluate(() => [Object.keys(ASSETS).filter((k) => /^radio/.test(k)).length, qa.store.faces]),
    [0, true],
  )
  await click('options')
  await click('faces')
  await p.reload()
  assert.equal(await p.evaluate(() => qa.store.faces), false)
  await click('options')
  await click('faces')
  await click('back')
  await click('school')
  await click('range')
  await p.evaluate(() => {
    qa.store.resume = { stage: 3 }
    window.hits = []
    qa.record = (k, o) => {
      if (['bomb', 'force', 'phase'].includes(k)) hits.push(o.type)
    }
  })
  for (let i = 0; i < 3; i++) {
    if (i === 1) await click('switch1')
    else await p.keyboard.press('Digit' + (i + 1))
    await p.keyboard.press('Space')
    await p.waitForFunction(
      (i) => qa.game.team[0].type === i && qa.game.team[0].manual > 0,
      { timeout: 3000 },
      i,
    )
    await new Promise((r) => setTimeout(r, 340))
    await snap('range' + i)
  }
  assert.deepEqual(await p.evaluate(() => hits), [0, 1, 2])
  await p.keyboard.press('Escape')
  await click('continue')
  const bench = await p.evaluate(async () => {
    const times = []
    for (let i = 0; i < 260; i++) {
      const stamp = await new Promise(requestAnimationFrame)
      if (i >= 20) times.push(stamp)
    }
    let g = qa.game
    for (let j = 0; j < 8000; j++) {
      if (j % 155 === 0) g.swapPilot((j / 155) % 3)
      g.step(1 / 60, [{ x: Math.sin(j / 43), bomb: true }])
    }
    let f = times
      .slice(1)
      .map((v, i) => v - times[i])
      .sort((a, b) => a - b)
    return {
      fps: Math.round(2390000 / (times.at(-1) - times[0])) / 10,
      p95: f[Math.floor(0.95 * f.length)].toFixed(1),
      hp: g.team[0].hp,
      stage: qa.store.resume.stage,
      phase: g.phase,
      waves: g.wave,
    }
  })
  console.log(bench)
  assert.ok(bench.phase === 'run' && bench.hp > 0 && bench.stage === 3 && bench.waves > 40)
  await p.evaluate(() => {
    qa.act('home')
    qa.freeze = true
    qa.act('start')
    if(qa.cut)qa.act('skip')
  })
  for (const [w, h] of [
    [1280, 720],
    [896, 414],
    [390, 844],
  ]) {
    await p.setViewport({ width: w, height: h })
    await p.evaluate(async () => {
      let g = qa.game
      g.begin(1)
      g.timer = g.spawnTime*.48+1.2
      qa.store.large = true
      const frame = () => {
        qa.render({ game: g, state: 'play', settings: qa.store, dt: 1 / 60, t: 10, stage: g.stage })
        qa.hud(g, 'play', 1 / 60, 10)
      }
      frame()
      await document.querySelector('#sky').decode()
      frame()
    })
    await snap('sister' + w)
  }
  assert.deepEqual(errors, [])
  console.log('PASS avatar, subtitle toggle, no speech assets, live ship switching and save isolation')
} finally {
  await b.close()
}
