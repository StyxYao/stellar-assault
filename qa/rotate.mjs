import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const set = (width, height) => p.setViewport({ width, height, isMobile: true, hasTouch: true })
try {
  await set(390, 844)
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.evaluate(() => {
    window.events = []
    Object.defineProperty(document, 'fullscreenEnabled', { value: true })
    document.documentElement.requestFullscreen = async () => events.push('full')
    screen.orientation.lock = async (orientation) => {
      events.push(orientation)
      throw Error('simulated unsupported')
    }
  })
  await p.tap('[data-do=landscape]')
  await p.waitForSelector('#rotateNote', { timeout: 2200 })
  assert.deepEqual(await p.evaluate(() => events), ['full', 'landscape'])
  await p.evaluate(() => {
    qa.store.cinema = false
    qa.act('start')
  })
  const pt = await (await p.$('#stick')).clickablePoint()
  await p.touchscreen.touchStart(pt.x, pt.y)
  await p.touchscreen.touchMove(pt.x + 32, pt.y)
  await p.waitForFunction(() => qa.game.team[0].vx > 3)
  await set(844, 390)
  await p.waitForFunction(() => !document.querySelector('.engaged') && Math.abs(qa.game.team[0].vx) < 0.1, {
    timeout: 3000,
  })
  await p.touchscreen.touchEnd()
  await p.tap('[data-do=bomb]')
  await p.waitForFunction(() => qa.game.team[0].manual > 0, { timeout: 2500 })
  console.log('PASS full screen request, landscape lock failure prompt, rotation release and right bomb')
} finally {
  await b.close()
}
