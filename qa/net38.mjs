// Two separate Chromium processes on 127.0.0.1. Artificial delays are at the
// guest message boundary, independent of real RTT. No change to the LAN relay.
import { serve } from '../lan.mjs'
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
const output = 'docs/qa40/'
mkdirSync(output, { recursive: true })
const summary = [],
  errors = []
const room = await serve(true)
const log = (...args) => {
  console.log(...args)
  summary.push(args)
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
            if (this.readyState === 1) handler.call(this, message)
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
  const clickable = async () => {
    await g.waitForSelector('#module1[data-box]', { visible: true, timeout: 7000 })
    // After a physical rotation the previous HUD box may still be visible
    // until the next animation frame computes the new projection.
    await g.waitForFunction(() => {
      const r = document.getElementById('module1')?.getBoundingClientRect()
      return r && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
    }, { timeout: 2200 })
    const result = await g.evaluate(() => {
      const r = document.getElementById('module1').getBoundingClientRect()
      return [
        innerWidth,
        innerHeight,
        Math.round(r.x),
        Math.round(r.y),
        document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.id,
      ]
    })
    log('P2 lock hit target', result)
    assert.equal(result[4], 'module1')
  }
  await clickable()
  await g.tap('#module1')
  await p.waitForFunction(() => qa.game.team[1].weaponLock)
  await p.evaluate(() => {
    const game = qa.game
    game.timer = 10
    game.focus = 100
    for (const pilot of game.team) {
      Object.assign(pilot, {
        grace: 0,
        roll: 0,
        odT: 0,
        cloak: 0,
        shield: 0,
        hp: 1,
        level: 4,
        weapon: 2,
        bombs: 1,
      })
      game.hurt(pilot)
      game.hurt(pilot)
      if (pilot.recall37 !== 3 || pilot.hp !== pilot.max) throw Error('failed revival')
    }
  })
  await g.waitForFunction(() => qa.game?.team.every((x) => x.recall37 > 0))
  const lives = () =>
    g.evaluate(() =>
      qa.game.team.map((x) => [
        x.hp === x.max,
        x.spare37,
        x.weapon,
        x.level,
        x.bombs,
        x.recall37,
        x.grace,
      ]),
    )
  const life = await lives()
  for (const row of life) {
    assert.deepEqual(row.slice(0, 5), [true, false, 2, 4, 1])
    assert(row[5] > 0 && row[5] <= 3 && row[5] === row[6])
  }
  log('Both lethal hits, protected second impact, no injected delay', life)
  await g.keyboard.press('KeyQ')
  await g.waitForFunction(() => qa.game?.slow > 0)
  await g.evaluate(() => {
    sessionStorage.lag38 = '120'
  })
  await g.reload()
  await p.waitForFunction(() => qa.state === 'pause')
  await connected()
  const paused = () =>
    p.evaluate(() => [
      qa.game.timer,
      qa.game.team[1].recall37,
      qa.game.slow,
      qa.game.team[1].weaponLock,
    ])
  const mark = await paused()
  assert(mark[1] > 0 && mark[2] > 0 && mark[3])
  await new Promise((r) => setTimeout(r, 250))
  assert.deepEqual(await paused(), mark)
  log('Reload during slow time, pause stable', mark)
  await g.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true })
  await p.click('[data-do=continue]')
  await clickable()
  const sample = () =>
    g.evaluate(() => [
      qa.game.timer,
      qa.game.team[1].recall37,
      qa.game.slow,
      qa.game.team[1].weaponLock,
    ])
  const a = await sample()
  await g.waitForFunction((s) => qa.game?.slow < s - 0.45, {}, a[2])
  const b = await sample()
  const delta = b[0] - a[0]
  log('Guest delayed +120ms down / +40ms up', a, b)
  // Pilot protection runs in real time. The world clock is scaled by 0.32.
  assert(Math.abs(a[2] - b[2] - (a[1] - b[1])) < 0.003)
  assert(Math.abs(delta - (a[2] - b[2]) * 0.32) < 0.009)
  const lock = await g.$eval('#module1', (el) => el.getAttribute('aria-pressed'))
  assert.equal(lock, 'true', 'P2 lock lost on reload')
  assert.equal((await paused())[3], true)
  await g.waitForFunction(() => qa.game.team.every((x) => !x.grace && !x.recall37))
  await g.evaluate(() => {
    window.cues38 = []
    qa.record = (k, o) => {
      if (k === 'resonate') cues38.push([o.slot, o.side])
    }
  })
  await p.evaluate(() => {
    const game = qa.game
    game.begin(4)
    game.spawnBoss()
    game.boss.z = 40
    game.hit(game.boss, 1e6)
    if (!game.boss?.crystal) throw Error('no crystal')
    for (const x of game.team)
      Object.assign(x, {
        fire: 10,
        x: x.slot ? 5.7 : -5.7,
        y: 0,
        z: 0,
        level: 1,
        od: 0,
        odT: 0,
        grace: 0,
        drive: 1,
      })
    game.boss.fire = 0.001
    game.focus = 100
    game.step(1 / 60, [{ focus: true }, {}])
  })
  await g.waitForFunction(() => qa.game.boss?.windows?.[0]?.hold37?.every((t) => t > 0 && t < 0.38))
  await g.screenshot({ path: output + 'net38-landscape.jpg', quality: 90 })
  await g.waitForFunction(() => cues38.length >= 2)
  const pair = await g.evaluate(() => ({
    grants: qa.game.boss.windows[0]?.taken37,
    bonuses: qa.game.team.map((x) => [x.level, x.od, x.rapid > 0, x.grace > 0, x.resonance37?.side]),
    cues: cues38,
  }))
  log('Same pulse, independent grants', pair)
  assert.deepEqual(pair.grants, [-1, 1])
  assert.deepEqual(pair.bonuses, [
    [2, 25, true, false, -1],
    [2, 25, false, true, 1],
  ])
  assert.deepEqual(pair.cues, [
    [0, -1],
    [1, 1],
  ])
  await g.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await clickable()
  await g.screenshot({ path: output + 'net38-portrait.jpg', quality: 90 })
  await g.waitForFunction(() => !qa.game.boss.windows.length)
  assert.equal(await g.evaluate(() => cues38.length), 2)
  await p.evaluate(() => {
    const game = qa.game,
      x = game.team[1]
    Object.assign(x, { hp: 1, grace: 0, shield: 0 })
    game.hurt(x)
    if (x.spare37 || x.hp !== x.max) throw Error('Expected P2 on final life')
    Object.assign(x, { hp: 1, grace: 0, shield: 0 })
    game.hurt(x)
    if (x.hp !== 0) throw Error('Expected P2 eliminated')
    game.hit(game.boss, 1e6)
  })
  await g.waitForFunction(() => qa.game.boss?.guard === 5)
  assert.deepEqual(
    await g.evaluate(() => [qa.game.team[1].hp, qa.game.team[1].spare37, qa.game.team[0].spare37]),
    [0, false, true],
  )
  log('Eliminated P2 stays down across fusion, P1 retains reserve')
  assert.deepEqual(errors, [])
  log('PASS')
  writeFileSync(output + 'net38.json', JSON.stringify(summary, null, 2) + '\n')
} finally {
  await Promise.all([host?.b.close(), guest?.b.close()])
  room.close()
}
