// Observe the real guest message boundary without modifying the LAN relay.
import { serve } from '../lan.mjs'
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const output = 'docs/qa431/'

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
  for (const page of [p, g])
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('NaN'))
        errors.push(m.text().slice(0, 150))
    })
  await g.setViewport({
    width: 390,
    height: 844,
    isMobile: true,
    hasTouch: true,
  })
  await p.setViewport({ width: 1280, height: 720 })
  await g.evaluateOnNewDocument(() => {
    const delay =
      sessionStorage.getItem('lag38') === null ? 0 : Number(sessionStorage.lag38)
    window.WebSocket = class extends WebSocket {
      set onmessage(handler) {
        super.onmessage = (message) => {
          const run = () => {
            if (this.readyState === 1) {
              if (window.rings)
                for (const row of JSON.parse(message.data).cues || [])
                  if (
                    ['force', 'spectacle41', 'salvoImpact', 'fold43', 'relay431'].includes(
                      row[1],
                    )
                  )
                    rings.push(row)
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
    p.waitForFunction(() =>
      document.querySelector('.network')?.textContent.includes('已连接'),
    )
  await connected()
  await p.evaluate(() => {
    Object.assign(qa.store, {
      code: 3,
      cinema: false,
      quality: 0,
      sound: 0,
      music: 0,
    })
    qa.act('start')
    qa.game.nextWave = 999
  })
  await g.waitForFunction(() => qa.state === 'play')
  await g.evaluate(() => {
    window.rings = []
  })
  await p.evaluate(() => {
    const f = qa.game
    Object.assign(f, { timer: 46.98, nextWave: 999 })
    f.opts.cinema = true
    const a = f.team[0]
    if (a.type !== 1) throw Error('AEGIS required')
    Object.assign(a, { force: 'broken', shield: 0, forceT: 5 })
    f.shots = Array.from({ length: 4 }, (_, i) => ({
      hostile: true,
      x: a.x + i,
      y: a.y,
      z: a.z + 1,
    }))
    if (!f.useBomb(a)) throw Error('purge did not trigger')
    f.event('salvoImpact', { x: 1, y: -2, z: 12 })
  })
  await g.waitForFunction(() => qa.game.witness41 > 0 && rings.length >= 3)
  await g.touchscreen.tap(195, 400)
  await g.waitForFunction(
    () => rings.some(([, k, o]) => k === 'spectacle41' && o.kind === 'burst'),
    { timeout: 12000 },
  )
  const [received, time] = await g.evaluate(() => [rings, qa.game.timer])
  assert(time >= 47 && time < 47.04)
  assert.deepEqual(
    received.map((row) => row[1]),
    ['force', 'salvoImpact', 'spectacle41', 'spectacle41'],
  )
  const { slot, repaired, radius, cleared, x, y, z } = received[0][2]
  assert([x, y, z].every(Number.isFinite))
  assert.deepEqual(
    { slot, repaired, radius, cleared },
    {
      slot: 0,
      repaired: true,
      radius: 6.5,
      cleared: 4,
    },
  )
  assert.deepEqual(
    received.slice(2).map((row) => row[2].kind),
    ['charge', 'burst'],
  )
  await p.keyboard.press('Space')
  await g.waitForFunction(() => !qa.game.witness41 && qa.game.timer > 47.1)
  const grace = await g.evaluate(() => qa.game.team.map((x) => x.grace))
  assert(grace.length === 2 && grace.every((x) => x > 0))
  // Check the real guest transport at the split second of a seal failure.
  await p.evaluate(() => {
    const f = qa.game
    Object.assign(f, {
      stage: 3,
      timer: 112.7,
      nextWave: 999,
      actors: [],
      beams: [],
      shots: [],
    })
    f.miniRun.cleared = f.miniRun.schedule.length
    f.team.forEach((p) => (p.grace = 0))
  })
  await g.waitForFunction(() => qa.game.stage === 3 && qa.game.timer >= 116.5, {
    timeout: 15000,
  })
  const fold = await g.evaluate(() =>
    rings.filter((r) => r[1] === 'fold43').map((r) => r[2]),
  )
  assert.deepEqual(
    fold.map((o) => [o.index, o.kind, o.x]),
    [
      [3, 'strike', 6],
      [3, 'seal', 3],
    ],
  )
  assert(
    await g.evaluate(
      () =>
        qa.game.team.every((p) => p.grace > 0.85) && !qa.game.shots.some((o) => o.hostile),
    ),
  )
  await g.waitForFunction(() => qa.game.timer >= 120.2)
  assert(await g.evaluate(() => qa.game.team.every((p) => p.grace <= 0)))
  await p.evaluate(() => {
    const f = qa.game
    Object.assign(f, {
      stage: 1,
      timer: 125.97,
      detour431: null,
      actors: [],
      beams: [],
      shots: [],
      nextWave: 999,
    })
    f.team[0].x = -4
  })
  await g.waitForFunction(() => qa.game.stage === 1 && qa.game.witness41 > 0)
  await p.keyboard.press('Space')
  await g.waitForFunction(() => qa.game.timer > 126.3 && !qa.game.witness41)
  assert(
    await g.evaluate(
      () => qa.game.detour431 === 0 && qa.game.team.every((p) => p.grace > 0.85),
    ),
  )
  await g.waitForFunction(() => qa.game.timer > 130.6)
  const lane = await g.evaluate(() => [
    qa.game.detour431,
    rings.filter((r) => r[1] === 'fold43' && r[2].index === 1).length,
  ])
  assert.deepEqual(lane, [-1, 1])
  await g.waitForFunction(() => qa.game.timer > 131.6)
  const echoes = await g.evaluate(() =>
    rings.filter((r) => r[1] === 'relay431').map((r) => r[2].index),
  )
  assert.deepEqual(echoes, [-1])
  await p.evaluate(() => {
    const f = qa.game
    Object.assign(f, {
      stage: 1,
      timer: 129.95,
      detour431: 0,
      actors: [],
      beams: [],
      shots: [],
      nextWave: 999,
    })
    f.team[0].x = 4
  })
  await g.waitForFunction(() => qa.game.timer > 135)
  const high = await g.evaluate(() => [
    qa.game.detour431,
    rings.filter((r) => r[1] === 'relay431').map((r) => r[2].index),
  ])
  assert.deepEqual(high, [1, [-1, 0, 1, 2, 3, 4, 5]])
  log('PASS guest received both paths, single seal per split and all seven branch signals')
  assert.deepEqual(errors, [])
  writeFileSync(
    output + 'net43.json',
    JSON.stringify({ received, time, grace, fold, lane, high }, null, 2),
  )
  log(
    'PASS host to touch guest, force, salvo, cinematic clock, guest tap, host skip both protected, gate cues and grace expiry',
  )
} finally {
  room.close()
  await Promise.all([host?.b.close(), guest?.b.close()])
  log('Local test server and browsers closed')
}
