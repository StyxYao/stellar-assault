// Observe the real guest message boundary without modifying the LAN relay.
import { serve } from '../lan.mjs'
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const output = 'docs/qa40/'

const errors = []
const room = await serve(true)
const log = (...args) => {
  console.log(...args)
}
let host, guest
try {
  host = await launch()
  guest = await launch()
  const p = host.p,
    g = guest.p
  for (const page of [p, g]) page.on('pageerror', (e) => errors.push(e.message))
  await g.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await p.setViewport({ width: 1280, height: 720 })
  await g.evaluateOnNewDocument(() => {
    const delay = sessionStorage.getItem('lag38') === null ? 0 : Number(sessionStorage.lag38)
    window.WebSocket = class extends WebSocket {
      set onmessage(handler) {
        super.onmessage = (message) => {
          const run = () => {
            if (this.readyState === 1) {
              if (window.rings)
                for (const row of JSON.parse(message.data).cues || [])
                  if (row[1] === 'railBurst40') rings.push(row)
              handler.call(this, message)
            }
          }
          if (delay) setTimeout(run, delay)
          else run()
        }
      }
      send(value) {
        if (!delay) return super.send(value)
        setTimeout(() => {
          if (this.readyState === 1) super.send(value)
        }, 40)
      }
    }
  })
  await Promise.all([p.goto(room.host + '#qa'), g.goto(room.wing + '#qa')])
  const connected = () =>
    p.waitForFunction(() => document.querySelector('.network')?.textContent.includes('已连接'))
  await connected()
  await p.evaluate(() => {
    Object.assign(qa.store, { cinema: false, quality: 0, sound: 0, music: 0 })
    qa.act('start')
    qa.game.nextWave = 999
  })
  await g.waitForFunction(() => qa.state === 'play')
  await g.evaluate(() => {
    window.rings = []
  })
  const expected = await p.evaluate(() => {
    const payload = []
    for (let i = 1; i <= 8; i++) {
      const o = {
        x: i - 4.5,
        y: 0.4,
        z: 14,
        radius: 1.2 + 0.2 * (i - 1),
        level: i,
        wing: i % 2 === 0,
        od: i === 8,
      }
      qa.game.event('railBurst40', o)
      // link.js rounds transmitted floats to three decimal places.
      payload.push({ ...o, radius: Math.round(o.radius * 1000) / 1000 })
    }
    return payload
  })
  await g.waitForFunction(() => rings?.length >= 8, { timeout: 4000 })
  const received = await g.evaluate(() => rings)
  assert.deepEqual(
    received.map((row) => row[2]),
    expected,
  )
  assert.equal(new Set(received.map((row) => row[0])).size, 8)
  assert.deepEqual(errors, [])
  writeFileSync(output + 'net40.json', JSON.stringify(received, null, 2))
  log('PASS host to touch guest levels 1-8, radius/wing/OD transmitted once', received.length)
} finally {
  await Promise.all([host?.b.close(), guest?.b.close()])
  room.close()
}
