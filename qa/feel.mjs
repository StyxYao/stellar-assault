import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { p, b } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-440))
})
const click = (id) => p.click('[data-do=' + id + ']')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const snap = async (n) => p.screenshot({ path: 'qa/' + n + '.jpg', quality: 93 })
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await click('options')
  await click('access')
  await click('keys')
  await click('bindKeyE')
  await p.keyboard.press('KeyG')
  assert.equal(await p.evaluate(() => qa.store.binds.KeyE), 'KeyG')
  await click('access')
  await click('large')
  await click('contrast')
  await click('toSettings')
  await click('back')
  await click('start')
  await click('skip')
  await p.waitForFunction(() => qa.state === 'play')
  await p.keyboard.down('KeyR')
  await p.waitForFunction(() => qa.game.team[0].depth > 1.7)
  await p.keyboard.up('KeyR')
  await p.keyboard.down('KeyF')
  await p.waitForFunction(() => qa.game.team[0].depth === 0)
  await p.keyboard.up('KeyF')
  assert.equal(await p.evaluate(() => qa.game.team[0].cloak), 0)
  await p.keyboard.press('KeyG')
  await p.waitForFunction(() => qa.game.team[0].dash > 0)
  await p.keyboard.down('KeyA')
  await wait(330)
  await p.keyboard.up('KeyA')
  await p.keyboard.down('KeyW')
  await wait(160)
  await p.keyboard.up('KeyW')
  await p.waitForFunction(() => qa.game.time > 2.75)
  await p.evaluate(() => {
    const g = qa.game,
      p = g.team[0]
    p.spare37 = false; p.hp = 1
    p.grace = 0
    g.hurt(p, '轨道残骸')
  })
  await click('trace')
  await wait(740)
  await snap('trace')
  await click('retry')
  assert.equal(await p.evaluate(() => qa.game.phase), 'run')
  await p.evaluate(() => {
    qa.freeze = true
    qa.act('home')
    qa.store.cinema = false
    qa.store.shake = false
    qa.store.contrast = false
    qa.act('start')
    const g = qa.game
    g.timer = 16
    g.nextWave = Infinity
    for (let i = 0; i < 6; i++) {
      const a = g.uidFor({
        x: (i - 2.5) * 2.31,
        y: Math.sin(i * 2) * 1.35,
        z: 24 + (i % 3) * 4,
        t: 0,
        kind: i === 2 ? 2 : 0,
        heavy: i === 2,
        max: 7,
        hp: 7,
        seed: i,
        r: 1.1,
        fire: 3,
        dummy: true,
      })
      g.actors.push(a)
    }
    window.scene = (t) => {
      qa.render({ state: 'play', game: g, stage: 0, t, dt: 1 / 60, settings: qa.store })
      qa.hud(g, 'play', 1 / 60, t)
    }
  })
  for (let i = 0; i <= 149; i++) {
    await p.evaluate((i) => {
      const g = qa.game
      if (i === 1) g.hit(g.actors[2], 4)
      if (i === 24) g.hit(g.actors[2], 8)
      if (i === 48) for (const j of [0, 1, 3, 4]) g.hit(g.actors[j], 8)
      if (i === 95) {
        g.spawnBoss()
        g.boss.z = 27
        g.hit(g.boss, g.boss.max * 0.32)
      }
      if (i === 106) g.hit(g.boss, 5)
      if (i === 122) for (const a of g.actors.filter((a) => a.node)) g.hit(a, 1e3)
      for (const a of g.actors) a.flash = Math.max(0, (a.flash || 0) - 1 / 60)
      scene(i / 60)
    }, i)
    if ([3, 30, 54, 66, 108, 126, 143].includes(i)) await snap('feel' + i)
  }
  assert.deepEqual(errors, [])
  console.log('PASS F, rebind, last flight projection, retry, crack, burst, shields, chain')
} finally {
  await b.close()
}
