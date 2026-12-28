import { launch } from './base.mjs'
import { root, server } from './site.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-220))
})
try {
  for (const url of [root, pathToFileURL('release/Stellar-Assault-3D.html').href]) {
    await p.goto('about:blank')
    await p.setViewport({ width: 1280, height: 720 })
    await p.goto(url + '#qa')
    await p.evaluate(() => {
      qa.freeze = true
      Object.assign(qa.store, { cinema: true, calm: false, quality: 2, sound: 0, music: 0 })
      qa.act('practice')
      window.g = qa.game
      window.sync = (age, state = 'play') => {
        g.warp = age
        qa.syncContact25(g, state, qa.store, null)
        return !!document.querySelector('#irisFilm27')
      }
    })
    assert.equal(await p.evaluate(() => sync(2.2)), false)
    assert.equal(await p.evaluate(() => sync(2.4)), true)
    await p.waitForFunction(() => document.querySelector('#irisFilm27')?.currentTime > 0.1, {
      timeout: 8000,
    })
    assert.deepEqual(
      await p.evaluate(() => {
        sync(2.67, 'pause')
        const v = document.querySelector('#irisFilm27')
        return [v.paused, v.muted, v.videoWidth, v.duration]
      }),
      [true, true, 1920, 4],
    )
    assert.equal(await p.evaluate(() => sync(4.75)), true)
    await p.waitForFunction(() => document.querySelector('#irisFilm27').currentTime >= 2.4)
    assert.equal(await p.evaluate(() => sync(6.26)), false)
    assert.deepEqual(
      await p.evaluate(() => {
        qa.store.calm = true
        const calm = sync(2.5)
        qa.store.calm = false
        qa.store.quality = 0
        const low = sync(2.51)
        qa.store.quality = 2
        g.merging = true
        return [calm, low, sync(2.55)]
      }),
      [false, false, false],
    )
    console.log(
      'PASS',
      url.slice(0, 5),
      'crystal playback, pause, seek, skip, calm, fallback, no reveal on fusion',
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  server.closeAllConnections()
  server.close()
}
