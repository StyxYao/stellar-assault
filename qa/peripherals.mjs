import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
const page = pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa'
try {
  await p.setViewport({ width: 915, height: 412, hasTouch: true, isMobile: true })
  await p.goto(page)
  await p.evaluate(() => {
    qa.store.cinema = false
  })
  await p.click('[data-do=start]')
  const hold = async (val) => {
    const el = await p.waitForSelector('[data-trim="' + val + '"]', { visible: true, timeout: 4000 })
    const pt = await el.clickablePoint()
    await p.touchscreen.touchStart(pt.x, pt.y)
    await p.waitForFunction(
      (v) => (v === 1 ? qa.game.team[0].depth > 2 : qa.game.team[0].depth === 0),
      { timeout: 3000 },
      val,
    )
    await p.touchscreen.touchEnd()
  }
  await hold(1)
  await hold(-1)
  console.log('PASS touch press, hold, reverse')
  await p.setViewport({ width: 1440, height: 810, isMobile: false, hasTouch: false })
  await p.goto(page)
  await p.evaluate(() => {
    qa.store.cinema = false
  })
  await p.evaluate(() => {
    window.effects = []
    qa.store.rumble = true
    window.mock = {
      axes: [0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
      vibrationActuator: { playEffect: async (type, payload) => effects.push([type, payload.duration]) },
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [mock] })
    qa.act('start')
    mock.buttons[5].pressed = true
  })
  await p.waitForFunction(() => qa.game.team[0].depth > 2, { timeout: 3500 })
  await p.evaluate(() => {
    mock.buttons[5].pressed = false
    mock.buttons[2].pressed = true
  })
  await p.waitForFunction(() => effects.length > 0, { timeout: 3000 })
  assert.deepEqual(await p.evaluate(() => effects[0]), ['dual-rumble', 84])
  console.log('PASS simulated controller shoulder, X, dual-rumble')
  await p.reload()
  await p.click('[data-do=orbitInfo]')
  await p.click('[data-do=orbit]')
  const bench = await p.evaluate(async () => {
    const frames = []
    for (let i = 0; i < 210; i++) {
      const t = await new Promise(requestAnimationFrame)
      if (i >= 30) frames.push(t)
    }
    const dt = frames
      .slice(1)
      .map((v, i) => v - frames[i])
      .sort((a, b) => a - b)
    return [
      qa.game.phase,
      Math.round(1790000 / (frames.at(-1) - frames[0])) / 10,
      dt[Math.floor(dt.length * 0.95)].toFixed(1),
    ]
  })
  assert.equal(bench[0], 'run')
  assert.deepEqual(errors, [])
  console.log('Orbit FPS / p95', bench)
} finally {
  await b.close()
}
