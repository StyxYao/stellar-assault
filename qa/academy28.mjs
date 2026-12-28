import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-360))
})
try {
  for (const [width, height] of [
    [1440, 810],
    [390, 844],
    [844, 390],
  ]) {
    await p.setViewport({ width, height, hasTouch: width < 1000, isMobile: width < 1000 })
    await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
    await p.waitForFunction(() => window.qa?.state === 'menu')
    const shot = (name) => p.screenshot({ path: 'build/' + name + width + '.jpg', quality: 94 })
    const click = async (name) => {
      const selector = '[data-do="' + name + '"]'
      await p.waitForSelector(selector, { visible: true, timeout: 3000 })
      await p.click(selector)
    }
    await p.evaluate(() => {
      qa.freeze = true
      Object.assign(qa.store, { music: 0, sound: 0, shake: false, view: 0, quality: 1 })
      window.showFrame = () => {
        const g = qa.game
        qa.render({ game: g, state: 'play', stage: g.stage, t: g.timer, dt: 1 / 60, settings: qa.store })
        qa.hud(g, 'play', 1 / 60, g.timer)
      }
      window.keep = JSON.stringify(qa.store.resume)
    })
    await click('school')
    await shot('school')
    await click('timing28')
    await p.evaluate(async () => {
      const g = qa.game
      for (let k = 0; k < 143; k++) g.step(1 / 60)
      showFrame()
      await document.querySelector('#sky').decode()
      showFrame()
    })
    await shot('roll')
    const results = await p.evaluate(() => {
      const g = qa.game,
        l = g.lesson
      for (let k = 0; k < 1800 && g.phase === 'run'; k++) g.step(1 / 60, [{ roll: l.contact - l.age < 0.18 }])
      return [qa.state, l.samples.length, g.evades, keep === JSON.stringify(qa.store.resume)]
    })
    assert.deepEqual(results, ['trained', 8, 8, true])
    assert.equal(await p.$$eval('.trace31 li.perfect', nodes=>nodes.length),8)
    assert(await p.$eval('.panel', panel=>panel.scrollWidth <= panel.clientWidth + 1))
    assert.equal(await p.$$eval('.trace31 u',nodes=>nodes.length),0)
    await shot('report')
    await click('timing28')
    await p.evaluate(() => {
      const g=qa.game,l=g.lesson
      for(let k=0;k<1800 && g.phase==='run';k++)
        g.step(1/60,[{roll:l.contact-l.age < [.16,.46,-.09,-.7][l.round%4]}])
    })
    assert.deepEqual(await p.$$eval('.trace31 li', els=>els.map(e=>e.className)),Array(2).fill(['perfect','early','late','miss']).flat())
    assert.equal(await p.$$eval('.trace31 em', els=>els.filter(el=>{
      const r=el.getBoundingClientRect(), b=el.parentNode.getBoundingClientRect()
      return r.width>4 && b.width>38 && r.x+r.width/2>=b.x && r.x+r.width/2<=b.right
    }).length), 6, 'visible input diamonds and no marker on misses')
    assert.equal(await p.$$eval('.trace31 u',nodes=>nodes.length),8)
    assert(await p.$eval('.panel', panel=>panel.scrollWidth <= panel.clientWidth + 1))
    assert(await p.$eval('.legend31',el=>el.textContent.includes('上轮')))
    await shot('mixed')
    await click('timing28')
    assert.equal(await p.evaluate(()=>qa.game.lesson.prior.filter(r=>r.state==='miss').length),2)
    await p.evaluate(()=>{ for(let k=0;k<1800 && qa.game.phase==='run';k++)qa.game.step(1/60) })
    assert.equal(await p.$$eval('.trace31 u',nodes=>nodes.length),6)
    assert.equal(await p.evaluate(()=>keep===JSON.stringify(qa.store.resume)),true)
    await click('school')
    await click('fused28')
    const record = await p.evaluate(async () => {
      const g = qa.game
      for (let k = 0; k < 108; k++) g.step(1 / 60)
      showFrame()
      await document.querySelector('#sky').decode()
      for (let k = 0; k < 36; k++) showFrame()
      return [g.boss.guard, g.boss.crystal, qa.diagnostics().jaws28, g.team[0].level]
    })
    assert.deepEqual(record, [5, false, 30, 4])
    await shot('direct')
    assert.deepEqual(
      await p.evaluate(() => {
        qa.act('retry')
        return [qa.game.direct28, qa.game.boss.guard, qa.game.timer, keep === JSON.stringify(qa.store.resume)]
      }),
      [true, 5, 0, true],
    )
    console.log(width, results, record)
    await p.goto('about:blank')
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
