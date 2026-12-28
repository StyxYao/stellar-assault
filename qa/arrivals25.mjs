import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 180))
})
const root = 'build/arrival-check'
fs.mkdirSync(root, { recursive: true })
const shot = (name) => p.screenshot({ path: root + '/' + name + '.jpg', quality: 88 })
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    Object.assign(qa.store, { cinema: false, calm: false, quality: 2, view: 0, sound: 0, music: 0 })
    qa.act('mode0')
    qa.act('start')
    qa.store.cinema = qa.game.opts.cinema = true
  })
  for (let stage = 0; stage < 5; stage++) {
    await p.evaluate((i) => {
      const g = qa.game
      g.begin(i)
      g.timer = 360
      g.travel = 12600
      g.spawnBoss()
    }, stage)
    await p.waitForFunction(() => document.querySelector('#contact25')?.currentTime > 0.23, { timeout: 8000 })
    assert.equal(await p.evaluate(() => document.querySelector('#contact25').videoWidth), 1920)
    if (!stage) {
      await p.evaluate(() => qa.act('pause'))
      const before = await p.evaluate(() => qa.game.entry)
      await new Promise((resolve) => setTimeout(resolve, 310))
      assert.deepEqual(await p.evaluate(() => [qa.game.entry, document.querySelector('#contact25').paused]), [
        before,
        true,
      ])
      await p.keyboard.press('Escape')
      await p.waitForFunction(() => qa.state === 'play' && !document.querySelector('#contact25')?.paused)
    }
    await shot(stage + '-a')
    await p.evaluate(() => (qa.game.entry = 2.86))
    await p.waitForFunction(() => !document.querySelector('#contact25'))
    await shot(stage + '-b')
    await p.keyboard.press('Enter')
    assert.equal(await p.evaluate(() => qa.game.entry), 0)
    await p.evaluate(() => {
      const g = qa.game,
        b = g.boss
      Object.assign(b, { z: 37, t: 20, deployed: true, hp: b.max * 0.51 })
      g.hit(b, b.max * 0.035)
      if (g.shift25 < 2.7) throw Error('no phase')
      g.shift25 = 1.65
    })
    await new Promise((resolve) => setTimeout(resolve, 145))
    await shot(stage + '-c')
    await p.mouse.click(525, 342)
    assert.equal(await p.evaluate(() => qa.game.shift25), 0)
    await p.evaluate((i) => {
      const g = qa.game
      g.begin(i)
      g.timer = 200
      g.travel = 7000
      g.cross25 = 2.55
    }, stage)
    await new Promise((resolve) => setTimeout(resolve, 240))
    await shot(stage + '-d')
    await p.keyboard.press('Space')
    assert.equal(await p.evaluate(() => qa.game.cross25), 0)
    console.log('OK', stage)
  }
  await p.evaluate(() => {
    qa.store.calm = true
    qa.game.spawnBoss()
  })
  await p.waitForFunction(() => qa.game.entry < 7)
  assert.equal(await p.$('#contact25'), null)
  await p.keyboard.press('Enter')
  await p.evaluate(() => qa.act('home'))
  assert.deepEqual(errors, [])
  console.log('PASS five inserts, pause, keyboard, pointer skip, reduced motion and cleanup')
} finally {
  await b.close()
}
