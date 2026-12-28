// Render four short recollections straight from gameplay, without the HUD.
// node qa/vision36.mjs path/to/Stellar-Assault-3D.html [output.jpg]
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.setViewport({ width: 960, height: 540, deviceScaleFactor: 1 })
  await p.evaluateOnNewDocument(() => {
    let seed = 3612
    Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  })
  await p.goto(pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.freeze = true
    Object.assign(qa.store, {
      code: 0,
      cinema: false,
      music: 0,
      sound: 0,
      quality: 2,
      calm: false,
    })
    qa.act('mode0')
    qa.act('timing28')
    window.dial = document.createElement('canvas')
    dial.width = 2048
    dial.height = 1024
  })
  for (let stage = 0; stage < 4; stage++) {
    await p.evaluate(async (stage) => {
      const code = [0, 4, 6, 2][stage]
      qa.store.code = code
      const g = Object.assign(
        qa.game,
        new qa.game.constructor({ stage, codes: [code], cinema: false }, () => {}),
      )
      Object.assign(g, { timer: 360, travel: 12340, entry: 0, nextWave: 999 })
      g.spawnBoss()
      g.entry = 0
      Object.assign(g.boss, { z: 37, t: 20, deployed: true, fire: 0.3 })
      Object.assign(g.team[0], {
        grace: 12,
        x: -0.84,
        y: -0.33,
        level: 5,
        weapon: [0, 2, 1, 3][stage],
        weaponLock: true,
      })
      const render = () =>
        qa.render({
          game: g,
          state: 'play',
          stage,
          code,
          t: g.timer,
          dt: 1 / 60,
          settings: qa.store,
        })
      render()
      const sky = document.querySelector('#sky'),
        view = document.querySelector('#view')
      await sky.decode()
      const c = dial.getContext('2d')
      c.imageSmoothingQuality = 'high'
      for (let x = 0; x < 8; x++) {
        for (let j = 0; j < 9; j++)
          g.step(1 / 60, [{ tx: (x - 3.5) * 0.5, ty: 0.35 * Math.sin(x * 0.9) }])
        render()
        c.save()
        c.translate(256 * x, 256 * stage)
        c.beginPath()
        c.rect(0, 0, 256, 256)
        c.clip()
        c.drawImage(sky, -100, 0, 456, 256)
        c.drawImage(view, -100, 0, 456, 256)
        c.restore()
      }
    }, stage)
    console.log('Memory strip', stage + 1)
  }
  assert.deepEqual(errors, [])
  writeFileSync(
    process.argv[3] || 'build/vision36.jpg',
    Buffer.from(await p.evaluate(() => dial.toDataURL('image/jpeg', 0.89).split(',')[1]), 'base64'),
  )
} finally {
  await b.close()
}
