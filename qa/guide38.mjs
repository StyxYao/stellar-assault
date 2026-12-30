import { launch } from './base.mjs'
import assert from 'node:assert/strict'
const { b, p, go } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  await go('docs/qa38/index.html')
  await p.waitForFunction(() => document.querySelector('video').readyState >= 1)
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
  ]) {
    await p.setViewport({ width, height })
    const state = await p.evaluate(() => {
      const input = document.querySelector('#split')
      input.value = 67
      input.dispatchEvent(new Event('input'))
      return [
        document.body.scrollWidth <= innerWidth,
        document.querySelector('figure').style.getPropertyValue('--cut'),
        Array.from(document.images).every((im) => im.naturalWidth > 0),
      ]
    })
    assert.deepEqual(state, [true, '67%', true])
    await p.click('[data-t="3.3"]')
    await p.waitForFunction(() => document.querySelector('video').currentTime >= 3.31)
    await p.click('#slow')
    assert.equal(await p.evaluate(() => document.querySelector('video').playbackRate), 0.5)
    await p.click('#slow')
    await p.evaluate(() => {
      const v = document.querySelector('video')
      v.pause()
      v.currentTime = 0
    })
  }
  assert.deepEqual(errors, [])
  console.log('Guide responsive, slider, seek and half-speed at 1280 / 390 OK')
  if (process.argv[2]) {
    await go(process.argv[2])
    await p.waitForFunction(
      () => document.querySelector('#view') && document.querySelector('[data-do=school]'),
    )
    await p.click('[data-do=school]')
    await p.waitForSelector('[data-do=practice]')
    assert.deepEqual(errors, [])
    console.log('ZIP launcher → school → practice button OK')
  }
} finally {
  await b.close()
}
