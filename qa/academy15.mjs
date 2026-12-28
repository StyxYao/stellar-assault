import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
const shot = (name) => p.screenshot({ path: 'build/' + name + '.jpg', quality: 94 })
const click = (id) => p.click('[data-do=' + id + ']')
const at = (value) => p.waitForFunction((v) => qa.state === v, { timeout: 4500 }, value)
try {
  const file = pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href + '#qa'
  await p.goto(file)
  await at('menu')
  await p.evaluate(() => {
    qa.store.music = qa.store.sound = 0
    qa.store.cinema = false
    qa.store.resume = { stage: 1, opts: { codes: [0] } }
  })
  await click('school')
  await click('drills')
  await shot('school15')
  await click('drill0')
  await at('play')
  for (let i = 0; i < 7; i++) {
    await p.waitForFunction(() => qa.game?.actors.some((a) => a.mini), { timeout: 5600 })
    if (i === 0) {
      await p.keyboard.press('Escape')
      await at('pause')
      await click('continue')
      await p.evaluate(() => {
        const g = qa.game
        const a = g.team[0]
        a.hp = 1
        a.grace = 0
        g.hurt(a)
      })
      await at('lost')
      await click('retry')
      await p.waitForFunction(() => qa.game?.actors.some((a) => a.mini), { timeout: 5600 })
    }
    assert.equal(await p.evaluate(() => qa.game.drill), i)
    await p.evaluate(() => {
      const g = qa.game
      for (const a of [...g.actors]) if (a.mini) g.hit(a, a.max * 2)
    })
    await at('drilled')
    if (i === 6) await shot('drilled15')
    if (i !== 6) await click('drill' + (i + 1))
  }
  assert.deepEqual(
    await p.evaluate(() => [
      Object.keys(qa.store.drillPB).length,
      qa.store.resume.stage,
      qa.store.transmissions?.length || 0,
    ]),
    [7, 1, 0],
  )
  await click('drills')
  await click('school')
  await click('back')
  await click('start')
  await p.evaluate(() => {
    const g = qa.game
    g.nextWave = Infinity
    g.task.done = true
    g.task.value = 2
    for (const t of [5.5, g.spawnTime * 0.31, g.spawnTime * 0.48]) {
      g.timer = t - 0.002
      g.step(1 / 60)
    }
    const { at } = g.miniRun.schedule[0]
    g.timer = at - 2.4
    g.step(1 / 60)
    g.timer = at + 0.05
    g.step(1 / 60)
    const m = g.actors.find((a) => a.mini)
    g.hit(m, m.max * 2)
  })
  await p.waitForFunction(() => qa.game.timer > qa.game.sceneCue.at + 1)
  await shot('rx15')
  await p.keyboard.press('Escape')
  await at('pause')
  await click('archive')
  await at('archive')
  assert.equal(await p.$$eval('.recorder article', (a) => a.length), 4)
  await shot('archive15')
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.$$eval('.recorder article', (a) => a.length), 0)
  await p.keyboard.press('Escape')
  await at('pause')
  await p.reload()
  await at('menu')
  await click('archive')
  assert.equal(await p.$$eval('.recorder article', (a) => a.length), 4)
  assert.equal(await p.evaluate(() => Object.keys(qa.store.drillPB).length), 7)
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [1024, 768],
  ]) {
    await p.setViewport({ width, height, isMobile: true, hasTouch: true })
    await p.goto(file)
    await at('menu')
    await p.waitForFunction(() => document.fonts.status === 'loaded')
    await new Promise((r) => setTimeout(r, 610))
    await shot('menu' + width)
    await p.tap('[data-do=archive]')
    await at('archive')
    if (width === 320) await shot('mobilearchive')
    assert.ok(await p.$eval('.panel', (e) => e.scrollWidth <= e.clientWidth + 1))
    await p.tap('[data-do=back]')
    await at('menu')
  }
  assert.deepEqual(errors, [])
  console.log('PASS seven drills, retry, practice isolation, mini radio, pause, archive, reload, mobile')
} finally {
  await b.close()
}
