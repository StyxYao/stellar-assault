import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const site = process.argv[2] === 'web' ? await import('./site.mjs') : null
const errs = []
p.on('requestfailed', req => { if (req.failure()?.errorText !== 'net::ERR_ABORTED') errs.push(req.url().slice(0,100)) })
p.on('pageerror', (e) => errs.push(e.message))
try {
  await p.evaluateOnNewDocument(() => {
    window.playedTracks = []
    window.Audio = class extends Audio {
      constructor(...args) { super(...args); window.playedTracks.push(this) }
    }
  })
  await p.goto((site?.root || pathToFileURL(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'release/Stellar-Assault-3D.html').href) + '#qa')
  await p.mouse.click(1, 1)
  await p.evaluate(() => {
    qa.store.open = 4
    qa.store.cinema = false
    qa.store.sound = 0
    qa.store.music = 1
  })
  const optional=process.argv.includes('--optional')
  if(optional) await p.evaluate(()=>{
    for (const id of ['dawn44','encore4','encore5']) ASSETS['bgm-'+id]=ASSETS['bgm-encore1']
  })
  for (const [stage, threshold] of (optional?[178,179,203,183,183]:[178,179,203]).entries()) {
    const initial = await p.evaluate(
      (s, t) => {
        const extra = 'bgm-encore' + (s + 1)
        if (!ASSETS[extra]) throw Error('Missing ' + extra)
        qa.act('start')
        qa.game.timer = t - 0.22
        return qa.track
      },
      stage,
      threshold,
    )
    assert.equal(initial, [optional?'dawn44':'m', 'a', 'b','stage4','stage5'][stage])
    await p.waitForFunction((k) => qa.track === k, { timeout: 3500 }, 'encore' + (stage + 1))
    const duration = await p.evaluate(async (number) => {
      const src = new URL(ASSETS['bgm-encore' + number], location.href).href
      const audio = window.playedTracks.findLast(a => a.src === src)
      if (!audio || !audio.loop) throw Error('Audio player not looping')
      await audio.play()
      audio.currentTime = audio.duration - 0.35
      return audio.duration
    }, stage + 1)
    assert.ok(Math.abs(duration - [220.77,186.66,219.6,220.77,220.77][stage]) < 0.16)
    await p.waitForFunction(n => {
      const src = new URL(ASSETS['bgm-encore' + n], location.href).href
      const a = window.playedTracks.findLast(el => el.src === src)
      return !a.paused && a.currentTime > 0.06 && a.currentTime < 2
    }, {timeout: 4500}, stage + 1)
    console.log('Decoded and looped', duration)
    const boss = await p.evaluate(() => {
      qa.game.spawnBoss()
      return qa.track
    })
    assert.equal(boss, ['c', 'boss2', 'boss3','boss4','boss5'][stage])
    console.log(initial, threshold, 'encore' + (stage + 1), boss)
    await p.evaluate(() => {
      qa.act('home')
      qa.act('stage')
    })
  }
  assert.deepEqual(errs, [])
  console.log('PASS late movement and boss priority')
} finally {
  site?.server.close()
  await b.close()
}
