import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 120))
})
const act = (id) => p.click('[data-do=' + id + ']')
try {
  for (const [width, height, calm] of [
    [1280, 720, false],
    [390, 844, true],
    [844, 390, false],
  ]) {
    await p.goto('about:blank')
    await p.setViewport({ width, height, hasTouch: width !== 1280, isMobile: width !== 1280 })
    await p.goto(pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href + '#qa')
    await p.waitForFunction(() => window.qa?.state === 'menu')
    await p.evaluate((calm) => Object.assign(qa.store, { cinema: false, calm }), calm)
    await act('school')
    await act('gallery')
    const saved = await p.evaluate(() => JSON.stringify(qa.store))
    await act('witnessStart')
    const wait = (i) =>
      p.waitForFunction(
        (i) => qa.album25?.witness && qa.album25.index === i && qa.album25.elapsed > 0.26,
        { timeout: 5000 },
        i,
      )
    await wait(0)
    await act('albumHold')
    const t = await p.evaluate(() => qa.album25.elapsed)
    await new Promise((r) => setTimeout(r, 280))
    assert.equal(await p.evaluate(() => qa.album25.elapsed), t)
    await act('albumHold')
    await act('albumNext')
    await wait(1)
    await act('albumPrev')
    await wait(0)
    for (let i = 0; i < 5; i++) {
      await wait(i)
      await p.evaluate(() => {
        qa.album25.elapsed = 4.05
      })
      await p.waitForFunction(() => qa.album25.elapsed > 4.25)
      if (i === 4 || i === 1) await p.screenshot({ path: 'build/archive42-' + width + '-' + i + '.jpg' })
      if (i === 0 || i === 4)
        await p.evaluate(() => {
          qa.album25.elapsed = 9.59
        })
      else await act('albumNext')
    }
    await p.waitForFunction(() => qa.state === 'gallery')
    assert.equal(await p.evaluate(() => JSON.stringify(qa.store)), saved)
    await act('witnessStart')
    await wait(0)
    await act('albumExit')
    await p.waitForFunction(() => qa.state === 'gallery')
    console.log('PASS', width, height, 'calm', calm)
    assert.deepEqual(errors, [])
  }
} finally {
  await b.close()
}
