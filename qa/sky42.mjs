// Hold the last sky deliberately. Test real DOM at paint opportunities rather
// than awaiting a decode in the application or sampling just a final JPEG.
import { launch } from './base.mjs'
import { root, server } from './site.mjs'
import { portals36, portals37 } from '../src/transit36.js'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const { b, p } = await launch()
const counts = {},
  errors = [],
  deferred = []
p.on('pageerror', (e) => errors.push(e.message))
await p.setCacheEnabled(false)
await p.setRequestInterception(true)
p.on('request', (req) => {
  const name = req.url().split('/').at(-1)
  if (!/^(bay|[0-4])\.jpg$/.test(name)) return req.continue()
  counts[name] = (counts[name] || 0) + 1
  if (name === '4.jpg') {
    deferred.push(req)
    return
  }
  if (name === '2.jpg')
    return req.respond({
      status: 200,
      contentType: 'image/jpeg',
      body: 'broken',
    })
  if (name === '1.jpg') return req.respond({ status: 503, body: '' })
  return req.continue()
})
try {
  await p.setViewport({ width: 960, height: 540 })
  await p.goto(root + '#qa', { waitUntil: 'domcontentloaded' })
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.freeze = true
    Object.assign(qa.store, {
      code: 0,
      quality: 2,
      sound: 0,
      music: 0,
      cinema: false,
      calm: false,
    })
    qa.act('mode0')
    qa.act('timing28')
    const sky = document.querySelector('#sky')
    const samples = (window.skySamples = [])
    window.playGate = async (stage, exit) => {
      const g = Object.assign(
        qa.game,
        new qa.game.constructor({ stage, codes: [0], cinema: true }, () => {}),
      )
      Object.assign(g, { entry: 0, nextWave: 999 })
      const canvas = document.createElement('canvas')
      canvas.width = 120
      canvas.height = 64
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      for (const offset of [-3, -0.5, 0.24, 0.8, 1.6, 2.45, 2.65, 3]) {
        g.timer = exit + offset
        g.travel = g.timer * 36
        await new Promise(requestAnimationFrame)
        for (let j = 0; j < 3; j++)
          qa.render({
            game: g,
            state: 'play',
            stage,
            code: 0,
            t: g.timer,
            dt: 1 / 60,
            settings: qa.store,
          })
        ctx.clearRect(0, 0, 120, 64)
        ctx.drawImage(document.querySelector('#view'), 0, 0, 120, 64)
        const rgba = ctx.getImageData(0, 0, 120, 30).data
        let trans = 0
        for (let j = 3; j < rgba.length; j += 4) trans += 1 - rgba[j] / 255
        await new Promise(requestAnimationFrame)
        samples.push({
          stage,
          exit,
          offset,
          horizonWidth: qa.diagnostics().horizonWidth,
          width: sky.naturalWidth,
          displayed: sky.dataset.displayed,
          resolution: sky.dataset.resolution,
          trans: +(trans / 3600).toFixed(4),
        })
      }
    }
  })
  for (const i of [4, 0, 1, 2, 3])
    await p.evaluate((...args) => playGate(...args), i, portals36[i][1])
  assert.equal(deferred.length, 1)
  await deferred[0].continue()
  await p.evaluate(() => new Promise((r) => setTimeout(r, 450)))
  assert.equal(
    await p.evaluate(() => document.querySelector('#sky').dataset.displayed),
    '3',
  )
  for (const i of [3, 2, 1, 0, 4])
    await p.evaluate((...args) => playGate(...args), i, portals37[i][1])
  const rows = await p.evaluate(() => skySamples)
  writeFileSync(
    'build/sky42.json',
    JSON.stringify({ counts, errors, rows }, null, 2),
  )
  assert.equal(Object.keys(counts).length, 6)
  assert(Object.values(counts).every((n) => n === 1))
  for (const r of rows) {
    if (r.stage === 4 && r.offset === 1.6) {
      if (r.exit === portals36[4][1]) assert.equal(r.horizonWidth, 512)
      else assert(r.horizonWidth > 512)
    }
    assert.equal(+r.displayed, r.stage)
    assert(r.width > 0, JSON.stringify(r))
    if (r.offset === 1.6) {
      assert.equal(
        r.resolution,
        [1, 2].includes(r.stage) ||
          (r.stage === 4 && r.exit === portals36[4][1])
          ? 'base'
          : 'full',
      )
      assert(r.trans > 0.42, JSON.stringify(r))
    }
  }
  assert.deepEqual(errors, [])
  console.log('PASS', counts, rows.length, 'samples')
} finally {
  await b.close()
  server.close()
}
