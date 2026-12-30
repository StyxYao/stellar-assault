import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const { b, p, go } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})
try {
  await go(process.argv[2] || 'docs/qa40/index.html')
  for (const width of [1440, 390]) {
    await p.setViewport({ width, height: width === 390 ? 844 : 940 })
    const urls = await p.evaluate(async () => {
      const files = []
      for (let i = 0; i < 15; i++) {
        const images = Array.from(document.images)
        await Promise.all(images.map((img) => img.decode()))
        for (const img of images) if (!img.naturalWidth) throw Error('Image not loaded')
        if (!images[0].src.endsWith('wide' + i + '.jpg') || !images[1].src.endsWith('tall' + i + '.jpg'))
          throw Error('Mismatched frames')
        if (document.documentElement.scrollWidth > innerWidth) throw Error('Layout overflow')
        files.push(images[0].src, images[1].src)
        document.getElementById('next').click()
      }
      return files
    })
    assert.equal(new Set(urls).size, 30)
    await p.screenshot({ path: 'build/review40-' + width + '.jpg', fullPage: true })
    console.log('PASS 30 shots paired', width)
  }
  const links = await p.$$eval('footer a', (aa) => aa.map((a) => a.href))
  for (const href of links) assert.ok(existsSync(fileURLToPath(href)), href)
  for (let stage = 0; stage < 5; stage++) {
    await p.click('#stages button:nth-child(' + (stage + 1) + ')')
    for (let n = 0; n < 4; n++) {
      await p.click('#sounds button:nth-child(' + (n + 1) + ')')
      await p.waitForFunction(
        (id) => audio?.src.endsWith('/cue' + id + '.mp3') && audio.currentTime > 0.04 && audio.duration > 0.8,
        { timeout: 4000 },
        stage * 4 + n,
      )
    }
  }
  await p.keyboard.press('ArrowRight')
  assert.ok(
    await p.evaluate(() => audio === null && document.querySelector('#wide').src.endsWith('wide13.jpg')),
  )
  assert.deepEqual(errors, [])
  console.log('PASS 20 cues, navigation resets, offline links', links.length)
} finally {
  await b.close()
}
