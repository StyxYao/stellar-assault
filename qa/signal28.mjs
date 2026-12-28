import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { archivePage } from '../src/blackbox.js'
import { knocks, beats } from '../src/signal28.js'
import { sectors } from '../src/sim.js'
assert.deepEqual(beats, [4.32, 4.65, 4.98, 5.82, 6.15, 6.78])
assert.equal(
  knocks
    .reduce(
      (a, k, i) => {
        if (k - knocks[i - 1] > 0.5) a.push([])
        a.at(-1).push('x')
        return a
      },
      [[]],
    )
    .map((k) => k.length)
    .join(''),
  '321',
)
for (const end of [null, {}, 0, 1, 2, 3, '3', -1, 4]) {
  const store = { evidence: [0, 0, 0, 0, end] }
  for (let j = 0; j < 5; j++) {
    assert.equal(archivePage(store, j, sectors).includes('knock28'), j === 4 && [0, 1, 2, 3].includes(end))
  }
}
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  const audio = await p.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 3 * 44100, 44100)
    await qa.samples(ctx)
    qa.synth(ctx, 'knock', {}, 2, 0)
    const samples = (await ctx.startRendering()).getChannelData(0)
    const level = (t) => {
      let sum = 0
      for (let j = Math.round(t * 44100); j < Math.round(t * 44100) + 3000; j++) sum += samples[j] ** 2
      return Math.sqrt(sum / 3000)
    }
    return { hits: [0, 0.33, 0.66, 1.5, 1.83, 2.46].map(level), quiet: [1.21, 2.25].map(level) }
  })
  console.log('cue rms', audio)
  assert.ok(Math.min(...audio.hits) > 0.001 && Math.min(...audio.hits) > Math.max(...audio.quiet) * 2)
  const replies = new Set()
  for (const [end, width, height] of [
    [0, 390, 844],
    [1, 844, 390],
    [2, 820, 1180],
    [3, 1440, 810],
  ]) {
    await p.setViewport({ width, height, isMobile: width < 1000, hasTouch: width < 1000 })
    const click = async (id) => {
      const sel = '[data-do=' + id + ']'
      await p.waitForSelector(sel, { visible: true, timeout: 3000 })
      await p.$eval(sel, (b) => b.scrollIntoView({ block: 'center' }))
      if (width < 1000) await p.tap(sel)
      else await p.click(sel)
    }
    await p.evaluate((end) => {
      Object.assign(qa.store, { music: 0, sound: end % 2, calm: end === 2, evidence: [1, 1, 1, 1, end] })
      qa.act('archive')
      qa.act('file4')
    }, end)
    for (let i = 0; i < 5; i++) {
      await click('tape28' + i)
      assert.equal(await p.$eval('.tracks28 [aria-pressed=true]', (el) => el.dataset.do), 'tape28' + i)
    }
    await click('knock28')
    await p.waitForFunction(() => !document.querySelector('.reply28')?.hidden, { timeout: 4600 })
    const m = await p.evaluate(() => {
      const deck = document.querySelector('.memory28')
      deck.scrollIntoView({ block: 'center' })
      return [
        deck.scrollWidth - deck.clientWidth,
        deck.querySelector('.reply28').textContent,
        qa.store.evidence[4],
      ]
    })
    assert.ok(m[0] < 2)
    assert.equal(m[2], end)
    replies.add(m[1])
    await p.screenshot({ path: 'build/tape' + width + '.jpg', quality: 90 })
    await click('knock28')
    assert.ok(
      await p.evaluate(() => {
        const old = document.querySelector('.memory28')
        qa.act('file3')
        return !old.cancel28 && !old.isConnected && !document.querySelector('.memory28')
      }),
    )
    console.log('PASS archive', end, width)
  }
  assert.equal(replies.size, 4)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
