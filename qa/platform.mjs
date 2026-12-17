import { serve } from '../lan.mjs'
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import {root,server} from './site.mjs'
const { b, p } = await launch(),
  errors = [],
  s = await serve(true)
p.on('response', (r) => {
  if (r.status() >= 400) console.log('HTTP error', r.status(), new URL(r.url()).pathname.split('/').at(-1))
})
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('favicon')) errors.push(m.text().slice(-200))
})
const snap = (name) => p.screenshot({ path: 'qa/' + name + '.jpg', quality: 92 })
const click = (id) => p.click('[data-do=' + id + ']')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const test = async (fn) => p.waitForFunction(fn, { timeout: 4500 })
try {
  await p.goto(s.lobby)
  assert.deepEqual(
    await p.evaluate(() => [
      document.querySelectorAll('svg').length,
      ...[...document.links].map((a) => a.href),
    ]),
    [2, s.host, s.wing, s.solo[0]],
  )
  await p.goto(s.solo[0] + '#qa')
  assert.equal(await p.evaluate(() => !!window.qa && !document.querySelector('[data-do=share]')), true)
  await p.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'share', { value: async (v) => (window.shared = v) })
  })
  await p.goto(root + '#qa')
  await click('share')
  assert.equal(await p.evaluate(() => shared.url), root)
  await click('start')
  await click('skip')
  await p.mouse.move(720, 410)
  await p.mouse.down()
  await p.mouse.move(890, 410)
  await test(() => qa.game.team[0].x > 1)
  await p.mouse.up()
  await p.mouse.click(500, 350, { button: 'right' })
  await test(() => qa.game.team[0].roll > 0)
  await p.mouse.click(520, 380, { button: 'middle' })
  await test(() => qa.game.team[0].manual > 0)
  await p.mouse.wheel({ deltaY: -100 })
  await test(() => qa.game.team[0].depth > 0)
  console.log('PASS lobby links, standalone, Web share stub, mouse')
  await p.evaluate(() => {
    const g = qa.game
    g.begin(4)
    g.spawnBoss()
    g.boss.z = 40
    g.hit(g.boss, 1e6)
    for (let j = 0; j < 610; j++) g.step(1 / 60)
    if (!g.boss.crystal) throw Error('missing crystal')
    g.hit(g.boss, 1e6)
    for (let j = 0; j < 610; j++) g.step(1 / 60)
    for (const a of [...g.actors]) if (a.node) g.hit(a, 1e6)
    g.hit(g.boss, 1e6)
    for (let j = 0; j < 141; j++) g.step(1 / 60)
  })
  await test(() => qa.cut?.i === 9)
  await click('skip')
  await test(() => !!qa.film && qa.film.song.currentTime > 0.25)
  const duration = await p.evaluate(() => qa.film.song.duration)
  console.log('Web theme duration', duration)
  assert.ok(duration > 340)
  await p.evaluate(() => (qa.film.song.currentTime = 22))
  await test(
    () => qa.film.song.currentTime > 21 && document.querySelector('#credits h2').textContent === '陆遥',
  )
  await wait(420)
  await snap('cast7')
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(() => qa.state === 'won' && !qa.film), true)
  await click('film')
  await test(() => qa.film?.song.currentTime > 0.15)
  await p.evaluate(() => (qa.film.song.currentTime = qa.film.song.duration - 0.16))
  await test(() => !qa.film)
  await click('home')
  console.log('PASS end, credits, skip, replay and natural finish')
  for (const [width, height] of [
    [1366, 768],
    [1024, 768],
    [820, 1180],
    [1180, 820],
    [844, 390],
    [390, 844],
    [375, 667],
    [667, 375],
    [360, 740],
  ]) {
    await p.setViewport({ width, height, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })
    await p.reload()
    await test(() => qa.state === 'menu')
    await wait(370)
    const name = width + 'x' + height
    await snap('m' + name)
    const bad = await p.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.width > 0 &&
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button') !== b
          )
        })
        .map((b) => b.dataset.do),
    )
    console.log(name, 'menu overlaps', bad.join(','))
    assert.deepEqual(bad, [])
    await p.tap('[data-do=team]')
    await p.tap('[data-do=start]')
    await p.tap('[data-do=skip]')
    await test(() => qa.game?.team?.length === 2)
    await p.tap('[data-do=p2bomb]')
    await test(() => qa.game.team[1].manual > 0)
    await p.tap('[data-do=p2roll]')
    await test(() => qa.game.team[1].roll > 0)
    await snap('d' + name)
    const hidden = await p.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.width > 0 &&
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button') !== b
          )
        })
        .map((b) => b.dataset.do || b.dataset.trim),
    )
    assert.deepEqual(hidden, [])
  }
  console.log('PASS nine touch viewports')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  s.close()
  server.close()
}
