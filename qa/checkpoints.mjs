import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  err = []
p.on('pageerror', (e) => err.push(e.message))
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.setViewport({ width: 393, height: 852, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
  await new Promise((r) => setTimeout(r, 700))
  await p.screenshot({ path: 'qa/portrait.jpg' })
  await p.tap('[data-do=start]')
  await p.tap('[data-do=skip]')
  await p.tap('[data-do=dash]')
  await p.waitForFunction(() => qa.game.team[0].z > 5)
  await p.touchscreen.touchStart(196, 500)
  await p.touchscreen.touchMove(261, 500)
  await new Promise((r) => setTimeout(r, 440))
  await p.touchscreen.touchEnd()
  assert.ok(await p.evaluate(() => qa.game.team[0].x > 0))
  await p.evaluate(() => {
    qa.freeze = true
    let g = qa.game
    g.spawnBoss()
    g.boss.z = 40
    g.hit(g.boss, 1e5)
    for (let i = 0; i < 140; i++) g.step(1 / 60)
  })
  assert.equal(await p.evaluate(() => qa.cut.i), 1)
  await p.tap('[data-do=skip]')
  assert.equal(await p.evaluate(() => qa.state), 'clear')
  await p.tap('[data-do=mod1]')
  await p.reload()
  await p.tap('[data-do=resume]')
  await p.tap('[data-do=skip]')
  assert.deepEqual(await p.evaluate(() => [qa.game.stage, qa.game.team[0].max]), [1, 6])
  await p.evaluate(() => {
    const g = qa.game
    g.team[0].grace = 0
    g.team[0].spare37 = false; g.team[0].hp = 1
    g.hurt(g.team[0])
  })
  await p.tap('[data-do=retry]')
  assert.deepEqual(await p.evaluate(() => [qa.game.stage, qa.game.team[0].hp]), [1, 6])
  await p.evaluate(() => {
    qa.freeze = true
    let g = qa.game
    g.begin(4)
    g.spawnBoss()
    g.boss.z = 40
    g.hit(g.boss, 1e5)
    for (let j = 0; j < 605; j++) g.step(1 / 60)
    if (!g.boss.crystal) throw Error('missing crystal')
    g.hit(g.boss, 1e5)
    for (let j = 0; j < 605; j++) g.step(1 / 60)
    for (let a of g.actors.filter((a) => a.node)) g.hit(a, 1e5)
    g.hit(g.boss, 1e5)
    for (let i = 0; i < 140; i++) g.step(1 / 60)
  })
  await p.tap('[data-do=skip]')
  assert.equal(await p.evaluate(() => qa.state), 'won')
  assert.equal(await p.evaluate(() => !!qa.store.resume), false)
  assert.deepEqual(err, [])
  console.log('PASS touch, upgrade, reload, retry, ending')
} finally {
  await b.close()
}
