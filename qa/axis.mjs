import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { b, p } = await launch()
const errs = []
p.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text())
})
p.on('pageerror', (e) => errs.push(e.message))
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.evaluate(async () => {
    qa.freeze = true
    qa.store.cinema = true
    qa.store.shake = false
    qa.store.music = qa.store.sound = 0
    qa.act('practice')
    await document.querySelector('#sky').decode()
    window.snap = (t) => {
      const g = qa.game
      qa.render({ state: 'play', game: g, t, dt: 0.04, settings: qa.store, stage: 4 })
      qa.hud(g, 'play', 0.04, t)
      const d = qa.diagnostics()
      if (d.nodes.length && Math.max(...d.nodes) > 0.1) throw Error('Pentagon error ' + d.nodes)
      return { ...d.alignment, regular: d.nodes.length }
    }
    window.nextPhase = () => {
      for (let i = 0; i < 601; i++) qa.game.step(1 / 60)
    }
    nextPhase()
    qa.game.hit(qa.game.boss, 1e6)
    for (let k = 0; k < 64; k++) snap(0)
  })
  let count = 0,
    worst = 0,
    regular = 0
  const snap = async (name, fn, ...args) => {
    const a = await p.evaluate(fn, ...args)
    if (a?.regular === 5) regular++
    if (a?.errors.length) {
      count += a.errors.length
      worst = Math.max(worst, ...a.errors)
    }
    if (name) await p.screenshot({ path: 'qa/' + name + '.jpg', quality: 94 })
  }
  for (const t of [1.65, 3, 4.2, 5.5, 6.87, 7.92, 8.8, 9.5, 9.99]) {
    await snap(
      [5.5, 7.92, 9.5].includes(t) ? 'fusion' + t : null,
      (t) => {
        qa.game.warp = t
        return snap(t)
      },
      t,
    )
  }
  await p.evaluate(() => {
    qa.game.step(0.02)
    qa.game.team[0].fire = 0
  })
  for (const size of [
    [1440, 810],
    [820, 1180],
    [844, 390],
  ]) {
    await p.setViewport({ width: size[0], height: size[1] })
    for (let view = 0; view < 4; view++)
      for (const x of [-5, 0, 6]) {
        await snap(
          x === 0 && view === 0 ? 'aligned' + size[0] : null,
          (view, x) => {
            qa.store.view = view
            qa.store.quality = (view + 1) % 3
            const g = qa.game,
              p = g.team[0]
            p.x = x
            p.y = x * 0.42
            g.timer += 0.11
            g.boss.t += 0.11
            for (let k = 0; k < 5; k++) snap(g.timer)
            return snap(g.timer)
          },
          view,
          x,
        )
      }
  }
  console.log('projected layer centroids', count, 'worst px', worst)
  console.log('even pentagons', regular)
  assert(regular >= 36)
  assert(count >= 195 && worst < 0.1)
  assert.deepEqual(errs, [])
  const raw = await p.evaluate(async () => {
    const c = new OfflineAudioContext(2, 44100 * 11, 44100)
    await qa.samples(c)
    if (!ASSETS['extra-b_hit'] || !ASSETS['extra-e_hit']) throw Error('Missing reference impacts')
    for (const name of ['exp-b', 'aegis-force']) if (ASSETS[name]) throw Error('Old cue ' + name)
    let n = 0
    const factory = c.createOscillator.bind(c)
    c.createOscillator = () => {
      n++
      return factory()
    }
    qa.synth(c, 'impact', { big: true, crystal: true, hp: 0, z: 36 }, 2, 0)
    for (const [key, t] of [
      ['rift', 0],
      ['pull', 1.6],
      ['fuse', 5.7],
      ['beyond', 10],
    ])
      qa.synth(c, key, { x: 0, z: key === 'rift' || key === 'beyond' ? 36 : 0 }, 2, t)
    if (n) throw Error('Unexpected oscillator in transition')
    const out = await c.startRendering(),
      samples = new Int16Array(2 * out.length)
    for (let j = 0; j < 2; j++) {
      const a = out.getChannelData(j)
      for (let k = 0; k < a.length; k++) samples[2 * k + j] = a[k] * 32767
    }
    const bytes = new Uint8Array(samples.buffer),
      list = []
    for (let i = 0; i < bytes.length; i += 24000)
      list.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24000))))
    return list
  })
  fs.writeFileSync('qa/tides.raw', Buffer.concat(raw.map((a) => Buffer.from(a, 'base64'))))
} finally {
  await b.close()
}
