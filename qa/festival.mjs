import { endings } from '../src/story.js'
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 420))
})
const click = (id) => p.click('[data-do=' + id + ']')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const snap = (name) => p.screenshot({ path: 'qa/' + name + '.jpg', quality: 94 })
const at = async (s) => await p.waitForFunction((s) => qa.state === s, { timeout: 4200 }, s)
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await click('school')
  await click('gallery')
  await snap('gallery')
  await click('watchAll')
  await p.waitForFunction(() => qa.cut.t > 0.5)
  await p.keyboard.press('KeyP')
  let t = await p.evaluate(() => qa.cut.t)
  await wait(160)
  assert.equal(await p.evaluate(() => qa.cut.t), t)
  await click('hold')
  for (let i = 0; i < 10; i++) {
    await p.waitForFunction((i) => qa.cut?.i === i, { timeout: 3000 }, i)
    await p.evaluate(() => {
      qa.cut.t = qa.runtime(qa.cut.i) - 0.05
    })
  }
  await at('gallery')
  assert.equal(await p.evaluate(() => qa.game), null)
  await click('watch7')
  await p.evaluate(() => {
    qa.cut.t = 5.21
    qa.cut.success = false
  })
  await wait(160)
  await snap('alternate')
  await p.keyboard.press('Escape')
  await at('gallery')
  await click('school')
  await click('back')
  console.log('PASS gallery, pause and resume, ten automatic transitions, alternate')
  await p.evaluate((ok) => (window.convoyOK = ok), process.argv.includes('saved'))
  await click('start')
  await at('movie')
  await p.evaluate(() => (qa.cut.t = 11.76))
  await at('play')
  await p.waitForFunction(() => qa.game.timer > 0.1)
  await p.evaluate(() => {
    const g = qa.game
    for (let i = 0; i < 6; i++) {
      const a = { kind: i % 4, id: i, seed: 0, hp: 1, x: i * 2 - 5, y: 0, z: 14 + i, max: 1, t: 1, vz: -12 }
      g.hit(a, 2)
    }
  })
  await wait(225)
  await snap('wreck')
  for (let j = 0; j < 5; j++) {
    if (j > 0) {
      await click('mod1')
      await at('movie')
      assert.equal(await p.evaluate(() => qa.cut.i), 2 * j)
      await p.keyboard.press('Space')
      await at('play')
    }
    await p.evaluate(() => {
      const g = qa.game
      if (g.stage === 3) g.convoy.hp = +window.convoyOK * 4
      g.spawnBoss()
      g.boss.z = 32
      g.hit(g.boss, 1e6)
      if (g.stage === 4) {
        for (let j = 0; j < 610; j++) g.step(1 / 60)
        if (!g.boss.crystal) throw Error('missing crystal')
        g.hit(g.boss, 1e6)
        for (let j = 0; j < 610; j++) g.step(1 / 60)
        for (const a of [...g.actors]) if (a.node) g.hit(a, 1e6)
        g.hit(g.boss, 1e6)
      }
      for (let k = 0; k < 141; k++) g.step(1 / 60)
    })
    await at('movie')
    assert.equal(await p.evaluate(() => qa.cut.i), 2 * j + 1)
    if (j === 3) assert.equal(await p.evaluate(() => qa.cut.success), process.argv.includes('saved'))
    if (j === 4)
      assert.equal(
        await p.evaluate(() => qa.cut.finale),
        process.argv.includes('saved')
          ? endings[2]
          : endings[0],
      )
    await click('skip')
    await at(j === 4 ? 'won' : 'clear')
  }
  assert.equal(await p.evaluate(() => !!qa.film), true)
  await p.keyboard.press('Escape')
  await click('home')
  await click('archive')
  for(let i=0;i<5;i++){
    await click('file'+i)
    assert.ok(await p.$eval('.casefile canvas',el=>el.getContext('2d').getImageData(0,0,350,180).data.some(v=>v>0)))
    if(i===3) assert.equal(await p.$eval('.casefile b',el=>el.textContent),process.argv.includes('saved')?'1200 / 1200':'LOST')
    if(i===0||i===3) await snap('case'+i+(process.argv.includes('saved')?'saved':''))
  }
  await click('back')
  await p.evaluate(() => (qa.store.cinema = false))
  await click('start')
  await at('play')
  console.log('PASS five campaign openings, five endings, credits, toggle')
  await p.evaluate(() => qa.act('home'))
  await p.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true })
  await p.tap('[data-do=school]')
  await p.tap('[data-do=gallery]')
  await p.tap('[data-do=watch7]')
  await wait(1420)
  await snap('vertical')
  await p.tap('[data-do=hold]')
  assert.equal(await p.evaluate(() => qa.cut.paused), true)
  await p.setViewport({ width: 844, height: 390, hasTouch: true, isMobile: true })
  await wait(260)
  await snap('phone')
  await p.tap('[data-do=skip]')
  await at('gallery')
  await p.tap('[data-do=watch8]')
  await p.evaluate(() => {
    qa.store.calm = true
    qa.store.quality = 0
  })
  await wait(500)
  await p.tap('[data-do=skip]')
  await at('gallery')
  assert.deepEqual(errors, [])
  console.log('PASS portrait, landscape, pause/skip, performance and reduced motion')
} finally {
  await b.close()
}
