import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const { b, p } = await launch()
const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  snap = async (name) => {
    await wait(450)
    await p.screenshot({ path: 'qa/' + name + '.jpg', quality: 92 })
  }
let errors = []
p.on('pageerror', (e) => errors.push(e.message))
const click = async (n) => p.click('[data-do="' + n + '"]'),
  state = async (n) => assert.equal(await p.evaluate(() => qa.state), n)
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await snap('menu')
  await state('menu')
  await click('next')
  await click('skin')
  await click('start')
  if (await p.evaluate(() => !!qa.cut)) await click('skip')
  await state('play')
  await p.keyboard.press('KeyV')
  assert.equal(await p.evaluate(() => qa.store.view), 1)
  await p.keyboard.press('KeyQ')
  await p.waitForFunction(() => qa.game.slow > 0, { timeout: 3000 })
  await p.keyboard.press('KeyE')
  await p.waitForFunction(() => qa.game.team[0].z > 7, { timeout: 4000 })
  await p.keyboard.down('KeyD')
  await wait(350)
  await p.keyboard.up('KeyD')
  await wait(2400)
  await snap('play')
  console.log(
    await p.evaluate(async () => {
      let t = performance.now()
      for (let i = 0; i < 75; i++) await new Promise(requestAnimationFrame)
      return [
        75000 / (performance.now() - t),
        qa.game.time,
        qa.game.team[0].x,
        typeof qa.diagnostics === 'function' ? qa.diagnostics() : null,
      ]
    }),
  )
  await p.keyboard.press('Escape')
  await state('pause')
  await click('options')
  await click('quality')
  await click('view')
  await click('back')
  await click('continue')
  await click('pause')
  await click('exit')
  await click('home')
  await click('team')
  await click('mode1')
  await click('start')
  if (await p.evaluate(() => !!qa.cut)) await click('skip')
  await p.waitForFunction(() => qa.game.entry > 0, { timeout: 5500 })
  await p.keyboard.press('Enter')
  await wait(150)
  assert.equal(await p.evaluate(() => qa.game.entry), 0)
  await wait(2600)
  await snap('boss')
  await p.keyboard.press('Enter')
  await wait(140)
  assert.ok(await p.evaluate(() => qa.game.team[1].manual > 0))
  assert.equal(await p.evaluate(() => qa.game.team.length), 2)
  await click('pause')
  await click('exit')
  await click('home')
  await p.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true })
  await snap('mobile')
  await click('start')
  if (await p.evaluate(() => !!qa.cut)) await click('skip')
  await wait(3300)
  await snap('mobile-play')
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await b.close()
}
