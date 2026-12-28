// Run at project root after extracting Play + Chrome under build/offline-*
// and Web in build/web-test. No network required outside loopback.
import { launch } from '../../qa/base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
process.env.SITE = 'build/web-test/'
const { root, server } = await import('../../qa/site.mjs')
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || /INVALID_OPERATION/i.test(m.text())) errors.push(m.text().slice(0, 180))
})
try {
  for (const edition of ['Play', 'Chrome', 'Web']) {
    await p.setOfflineMode(edition !== 'Web')
    await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 })
    const url =
      edition === 'Web'
        ? root
        : pathToFileURL(
            edition === 'Play'
              ? 'build/offline-Play/Stellar-Assault-3D/release/Stellar-Assault-3D.html'
              : 'build/offline-Chrome/Stellar-Assault-Alpha34.html',
          ).href
    await p.goto(url + '#qa')
    await p.bringToFront()
    await p.waitForFunction(() => window.qa?.state === 'menu')
    const row = await p.evaluate(async (edition) => {
      qa.freeze = true
      Object.assign(qa.store, { code: 0, cinema: false, sound: 0, music: 0, quality: 2, calm: false })
      qa.act('mode0')
      qa.act('timing28')
      const g = Object.assign(
        qa.game,
        new qa.game.constructor({ stage: 4, codes: [0], cinema: true }, () => {}),
      )
      Object.assign(g,{timer:360,travel:11200,nextWave:999}); g.spawnBoss()
      g.entry = 0
      Object.assign(g.boss, { z: 37, t: 20, deployed: true })
      g.hit(g.boss, 1e6)
      const sample = (q, t) => {
        g.warp = t
        qa.store.quality = q
        const draw = () =>
          qa.render({ game: g, state: 'play', stage: 4, code: 0, t, dt: 1 / 60, settings: qa.store })
        for (let i = 0; i < 6; i++) draw()
        qa.syncContact25(g, 'play', qa.store, null)
        return qa.diagnostics().shadows.size
      }
      const active = () => document.querySelector('#irisFilm27')
      const map = [sample(2, 2.27)],
        results = []
      let film = active()
      if (edition !== 'Chrome') {
        if (!film) throw Error(JSON.stringify([edition,g.phase,g.warp,g.merging,document.hidden,innerWidth,innerHeight,qa.store.calm,qa.store.quality]))
        let start = performance.now()
        while (film.readyState < 2 || film.currentTime < 0.12) {
          if (performance.now() - start > 6000) throw Error('decode')
          await new Promise(requestAnimationFrame)
        }
        const canvas = document.createElement('canvas')
        canvas.width = 1920
        canvas.height = 1080
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        // qa/crystal34 projects the animated core in bottom-left WebGL coordinates.
        for (const [frame,x,y] of [[15,1025,531],[78,837,378],[120,907,486],[168,959,539]]) {
          const time=(frame+.15)/48
          sample(2, time + 2.25)
          while (film.seeking) await new Promise(requestAnimationFrame)
          qa.syncContact25(g, 'pause', qa.store, null)
          if (!film.paused) throw Error('pause')
          await new Promise(resolve=>{film.onseeked=resolve;film.currentTime=time})
          ctx.drawImage(film, 0, 0)
          const bytes = ctx.getImageData(x-3,1079-y-3,6,6).data
          let sum = 0
          for (let i = 0; i < bytes.length; i += 4) sum += bytes[i + 1]
          results.push(Math.round(sum / 36))
        }
      } else if (film) throw Error('compact insert')
      map.push(sample(0, 4.25))
      if (active()) throw Error('low quality video')
      map.push(sample(1, 5.1), sample(2, 7.5))
      if (active()) throw Error('lingering film')
      // At 7.5s every edition has returned to the same real-time shot.
      const buffer = document.querySelector('#view')
      const out = document.createElement('canvas')
      out.width = 1280
      out.height = 720
      const ctx = out.getContext('2d')
      ctx.drawImage(buffer, 0, 0, 1280, 720)
      const bytes = ctx.getImageData(636, 256, 8, 100).data
      let peak = 0
      for (let i = 0; i < bytes.length; i += 4)
        peak = Math.max(peak, Math.min(bytes[i], bytes[i + 1], bytes[i + 2]))
      return { map, results, peak }
    }, edition)
    console.log(edition, JSON.stringify(row))
    assert.deepEqual(row.map, [2048, 0, 1024, 2048])
    assert.ok(row.results.every((x) => x > 180) && row.peak > 190)
    assert.deepEqual(errors, [])
  }
} finally {
  await b.close()
  server.close()
}
