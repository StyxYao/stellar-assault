import { serve } from '../lan.mjs'
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
const s = await serve(true),
  { b, p } = await launch(),
  { b: second, p: g } = await launch()
try {
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  g.on('pageerror', (e) => errors.push(e.message))
  await g.setViewport({ width: 1024, height: 768, isMobile: true, hasTouch: true })
  await Promise.all([p.goto(s.host + '#qa'), g.goto(s.wing + '#qa')])
  await p.bringToFront()
  await p.waitForFunction(() => document.querySelector('.network')?.textContent.includes('已连接'), {
    timeout: 6000,
  })
  await p.evaluate(() => { qa.store.second = 4 })
  await p.click('[data-do=start]')
  await g.waitForFunction(() => qa.cut?.i === 0)
  await p.keyboard.press('KeyP')
  await g.waitForFunction(() => qa.cut?.paused)
  await p.click('[data-do=skip]')
  await g.waitForFunction(() => qa.state === 'play', { timeout: 6000 })
  assert.equal(await g.evaluate(() => qa.game.team[1].skin?.shieldMult), 0.6)
  await g.evaluate(() => {
    window.events5 = []
    qa.record = (k, o) => events5.push(k)
  })
  await g.keyboard.down('KeyA')
  await p.waitForFunction(() => qa.game.team[1].x < 0, { timeout: 6000 })
  await g.keyboard.up('KeyA')
  await g.keyboard.press('KeyQ')
  await p.waitForFunction(() => qa.game.slow > 0, { timeout: 3500 })
  await g.keyboard.press('KeyE')
  await p.waitForFunction(() => qa.game.team[1].z > 4, { timeout: 4000 })
  await g.keyboard.press('Space')
  await p.waitForFunction(() => qa.game.team[1].manual > 0, { timeout: 4000 })
  console.log('P2', await p.evaluate(() => [qa.game.team[1].manual, qa.game.team[1].x]))
  await g.waitForFunction(
    () =>
      events5.includes('slow') &&
      events5.includes('dash') &&
      events5.some((k) => ['bomb', 'force', 'phase'].includes(k)),
    { timeout: 4000 },
  )
  assert.equal(await g.evaluate(() => events5.filter((k) => k === 'slow').length), 1)
  console.log('P2 cue relay OK', await g.evaluate(() => events5.length))
  await g.reload()
  await p.waitForFunction(() => qa.state === 'pause', { timeout: 5000 })
  await p.waitForFunction(() => document.querySelector('.network')?.textContent.includes('已连接'), {
    timeout: 6000,
  })
  await p.click('[data-do=continue]')
  await g.waitForFunction(() => qa.state === 'play', { timeout: 5000 })
  assert.equal(await g.evaluate(() => qa.game.team.length), 2)
  const finger = await g.createCDPSession()
  const stick = await (await g.$('#stick')).clickablePoint()
  const tap = await (await g.$('[data-do=roll]')).clickablePoint()
  const send = (type, touchPoints) =>
    finger.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints })
  await send('Start', [{ ...stick, id: 1 }])
  await send('Move', [{ ...stick, x: stick.x + 38, id: 1 }])
  await p.waitForFunction(() => qa.game.team[1].vx > 3, { timeout: 3500 })
  await send('Start', [{ ...tap, id: 2 }])
  await send('End', [{ ...tap, id: 2 }])
  await p.waitForFunction(() => qa.game.team[1].roll > 0, { timeout: 4000 })
  assert.ok(await g.evaluate(() => !!document.querySelector('#stick.engaged')))
  await send('End', [])
  console.log('PASS two fingers on LAN guest')
  await p.evaluate(() => {
    let g = qa.game
    g.begin(4)
    g.spawnBoss()
    g.boss.z = 40
    g.hit(g.boss, 1e6)
    for (let j = 0; j < 610; j++) g.step(1 / 60)
    if (!g.boss.crystal) throw Error('missing crystal')
    g.hit(g.boss, 1e6)
    for (let j = 0; j < 610; j++) g.step(1 / 60)
  })
  await g.waitForFunction(() => qa.game?.boss?.guard === 5, { timeout: 5000 })
  await p.evaluate(() => {
    const g = qa.game
    for (const a of [...g.actors]) if (a.node) g.hit(a, 1e6)
    g.hit(g.boss, 1e6)
    for (let j = 0; j < 141; j++) g.step(1 / 60)
  })
  await g.waitForFunction(() => qa.cut?.i === 9)
  await p.click('[data-do=skip]')
  await g.waitForFunction(() => !!qa.film, { timeout: 5000 })
  assert.deepEqual(errors, [])
  console.log('LAN PASS incl. tablet reconnect, touch, five shards and end credits')
} finally {
  await Promise.all([b.close(), second.close()])
  s.close()
}
