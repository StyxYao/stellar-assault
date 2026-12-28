import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { launch } from './base.mjs'

const { b, p } = await launch()
const errors = []
p.on('pageerror', e => errors.push(e.message))
const url = pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href + '#qa'
const wait = (fn, ...args) => p.waitForFunction(fn, { timeout: 8000 }, ...args)
const shot = async (slot, count) => {
  await wait((slot, count) => fired[slot] >= count, slot, count)
  assert.equal(await p.evaluate(slot => fired[slot], slot), count)
}
const start = async (width, height, touch, duo) => {
  await p.goto('about:blank')
  await p.setViewport({ width, height, isMobile: touch, hasTouch: touch })
  await p.goto(url)
  await p.evaluate(two => {
    Object.assign(qa.store, {
      code: 3, second: 4, cinema: false, calm: true, contrast: true, sound: 0, music: 0,
      binds: {}, dragOnly: false,
    })
    if (two) qa.act('team')
    qa.act('start')
    const g = qa.game
    g.entry = 0
    g.nextWave = g.spawnTime = Infinity
    g.team.forEach(p => Object.assign(p, { grace: 999, weapon: 2 }))
    window.fired = [0, 0]
    qa.record = (k, o) => {
      if (k === 'lance') {
        if (o.lance19?.x !== o.x || o.lance19?.y !== o.y) throw Error('off-axis charge')
        fired[o.slot]++
      }
    }
    window.pad = { axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
  }, duo)
  await p.waitForSelector('#charge19-0[data-box]', { visible: true, timeout: 8000 })
  assert.equal(await p.evaluate(() => qa.game.team.length), duo ? 2 : 1)
}
try {
  await start(1280, 720, false, true)
  await p.keyboard.press('KeyC')
  await shot(0, 1)
  await p.keyboard.press('Slash')
  await shot(1, 1)
  await p.click('#charge19-0')
  await shot(0, 2)
  await p.mouse.click(640, 360, { button: 'forward' })
  await shot(0, 3)
  await p.evaluate(() => { pad.buttons[6].value = 0.34 })
  await wait(() => qa.game.team[0].charge > 0.35)
  await p.evaluate(() => { pad.buttons[6].value = 0 })
  await shot(0, 4)
  await p.evaluate(() => { qa.store.binds = { KeyC: 'KeyG' } })
  await p.keyboard.press('KeyG')
  await shot(0, 5)
  await p.focus('#charge19-1')
  await p.keyboard.press('Enter')
  await shot(1, 2)
  assert.equal(await p.evaluate(() => qa.game.team[1].manual), 0)
  console.log('PASS keyboard, P2, mouse HUD, analog LT, rebinding, keyboard activation')
  for (const [width, height, duo] of [[844, 390, false], [390, 844, true]]) {
    await start(width, height, true, duo)
    const button = duo ? '[data-p2="1"][data-trim="2"]' : '.thumbs [data-trim="2"]'
    await p.tap(button)
    await shot(Number(duo), 1)
    assert.equal(await p.evaluate(i => fired[i], Number(!duo)), 0)
    console.log('PASS touch charge', width, height, duo ? 'P2' : 'P1')
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
