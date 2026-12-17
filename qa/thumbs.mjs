import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
const c = await p.createCDPSession()
const url = pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa'
const set = (width, height) =>
  p.setViewport({ width, height, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
const pt = (sel, id) =>
  p.$eval(
    sel,
    (e, id) => {
      const r = e.getBoundingClientRect(),
        x = Math.round(r.x + r.width / 2),
        y = Math.round(r.y + r.height / 2)
      if (document.elementFromPoint(x, y) !== e) throw Error(e.outerHTML + ' obscured')
      return { x, y, id }
    },
    id,
  )
const fire = (type, ...touchPoints) =>
  c.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints })
const until = (fn) => p.waitForFunction(fn, { timeout: 3500 })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
try {
  for (const [w, h] of [
    [844, 390],
    [390, 844],
    [1024, 768],
    [667, 375],
    [360, 740],
    [320, 568],
    [568, 320],
    [1180, 820],
    [820, 1180],
  ]) {
    await set(w, h)
    await p.goto(url)
    await p.evaluate(() => {
      qa.store.cinema = false
      qa.store.sound = 0
      qa.store.music = 0
      qa.store.code = 3
      qa.act('start')
      window.ev = []
      qa.record = (k) => ev.push(k)
    })
    await wait(200)
    const [left, right, flick, roll, dash, focus, front, back, hold] = await Promise.all(
      [
        '#stick',
        '[data-do=bomb]',
        '#flick',
        '[data-do=roll]',
        '[data-do=dash]',
        '[data-do=focus]',
        '[data-trim="1"]',
        '[data-trim="-1"]',
        '[data-trim="2"]',
      ].map((sel, i) => pt(sel, i ? 2 : 1)),
    )
    const move = { ...left, x: left.x + 35, y: left.y - 11 }
    await fire('Start', left)
    await fire('Move', move)
    await until(() => qa.game.team[0].vx > 5)
    await fire('Start', move, right)
    await until(() => ev.includes('force'))
    if (w === 844 || w === 390 || w === 1024)
      await p.screenshot({ path: 'qa/control-' + w + '.jpg', quality: 95 })
    await fire('End', right)
    await wait(90)
    assert.equal(
      await p.evaluate(
        () =>
          document.querySelector('#stick').classList.contains('engaged') &&
          !document.querySelector('[data-do=bomb]').classList.contains('engaged'),
      ),
      true,
    )
    const rev = { ...left, x: left.x - 48 }
    await fire('Move', rev)
    await until(() => qa.game.team[0].vx < -5)
    await fire('Start', rev, flick)
    await fire('Move', rev, roll)
    await fire('End', roll)
    await until(() => ev.includes('roll'))
    await fire('Start', rev, flick)
    await fire('Move', rev, dash)
    await fire('Move', rev, flick)
    await fire('End', flick)
    await wait(65)
    assert.deepEqual(
      await p.evaluate(() => ev.filter((k) => ['bomb', 'force', 'phase', 'dash', 'roll'].includes(k))),
      ['force', 'roll'],
    )
    await fire('Start', rev, front)
    await until(() => qa.game.team[0].depth > 0.1)
    await fire('Cancel')
    await until(() => Math.abs(qa.game.team[0].vx) < 0.15 && !document.querySelector('.engaged'))
    await fire('Start', focus)
    await fire('Start', focus, left)
    await fire('Move', focus, move)
    await until(() => qa.game.team[0].vx > 4 && qa.game.slow > 0)
    await fire('End')
    await until(() => !document.querySelector('.engaged'))
    console.log('OK', w, h)
  }
  await p.evaluate(() => {
    qa.act('pause')
    qa.act('home')
    qa.act('options')
    qa.act('access')
    qa.act('dragOnly')
    qa.act('start')
  })
  assert.equal(await p.evaluate(() => !!document.querySelector('#stick')), false)
  assert.deepEqual(errors, [])
  console.log('PASS two independent fingers, both orders, direct, flick, cancel, hold, drag fallback')
} finally {
  await b.close()
}
