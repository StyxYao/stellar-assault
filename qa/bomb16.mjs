// Run after build. Pass a separate HTML path for an isolated art pass.
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const path = 'build/bomb16/'
fs.mkdirSync(path, { recursive: true })
const { p, b } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200))
})
try {
  await p.goto(pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(async () => {
    await document.fonts.ready
    qa.freeze = true
    Object.assign(qa.store, { cinema: false, music: 0, sound: 0, code: 0 })
    qa.act('start')
    window.renderBlast = (dt) => {
      const g = qa.game
      qa.render({ state: 'play', game: g, t: g.timer, dt, settings: qa.store, stage: g.stage })
      qa.hud(g, 'play', dt, g.timer)
      return qa.diagnostics()
    }
  })
  for (const [name, w, h, stage, quality, calm, depth] of [
    ['orbit', 1280, 720, 0, 2, false, 0],
    ['low', 844, 390, 1, 0, false, 0],
    ['depth', 1280, 720, 2, 1, false, 10],
    ['calm', 844, 390, 4, 1, true, 0],
  ]) {
    await p.setViewport({ width: w, height: h, isMobile: false, hasTouch: false })
    const n = await p.evaluate(
      async (stage, quality, calm, depth) => {
        Object.assign(qa.store, { quality, calm })
        const g = qa.game
        g.begin(stage)
        g.entry = 0
        g.nextWave = Infinity
        g.timer = 64
        const player = g.team[0]
        if (player.type !== 0) throw Error('expected VECTOR')
        Object.assign(player, { x: -1.1, y: -0.35, z: depth, grace: 0 })
        for (let i = 0; i < 18; i++) {
          const r = 2 + (4 * (i % 3)) / 3
          g.shoot(
            { x: r * Math.cos(i * 2.4), y: r * 0.68 * Math.sin(i * 2.4), z: depth + 3 + i * 1.7 },
            0,
            0,
            18,
            i % 3,
          )
        }
        renderBlast(0.03)
        await document.querySelector('#sky').decode()
        renderBlast(0.03)
        return g.shots.filter((o) => o.hostile).length
      },
      stage,
      quality,
      calm,
      depth,
    )
    assert.ok(n > 0)
    let prev = 0
    for (const t of name === 'orbit'
      ? [0, 0.08, 0.15, 0.25, 0.43, 0.63, 0.87, 1.35]
      : [0, 0.18, 0.42, 1.35]) {
      const props = await p.evaluate(
        (dt, fire) => {
          const g = qa.game
          if (fire) g.useBomb(g.team[0])
          g.timer += dt
          const { calls, geometries, blast, recoil } = renderBlast(dt)
          return { calls, geometries, blast, recoil, hostile: g.shots.some((o) => o.hostile) }
        },
        t - prev,
        prev === 0 && t > 0,
      )
      prev = t
      if (t > 0) {
        assert.equal(props.hostile, false)
        assert.deepEqual(props.recoil, { shaking: 0, kick: 0 })
      }
      if (t > 0.1 && t < 0.3) {
        console.log(name, props)
        assert.equal(props.blast.length, 1)
        const info = props.blast[0]
        assert.equal(info.count, calm ? 0 : n)
        assert.equal(info.quiet, calm)
        assert.equal(info.fronts, calm ? 1 : quality + 1)
        assert.equal(info.shards === 0, calm)
      }
      if (t >= 1.3) assert.equal(props.blast.length, 0)
      await p.screenshot({ path: path + name + '-' + Math.round(t * 1000) + '.jpg', quality: 94 })
    }
  }
  const dual = await p.evaluate(() => {
    qa.act('home')
    qa.act('team')
    Object.assign(qa.store, { quality: 1, calm: false, code: 0, second: 1 })
    qa.act('start')
    const g = qa.game
    g.entry = 0
    g.nextWave = Infinity
    g.timer = 24
    renderBlast(0.04)
    const states = []
    for (let i = 0; i < 84; i++) {
      const bomb = i === 0 || i === 4 || i === 7
      g.step(1 / 60, [
        { bomb, x: -0.22 },
        { bomb, x: 0.22 },
      ])
      if (i % 3 === 0) states.push(renderBlast(0.05).blast)
    }
    return states
  })
  assert.deepEqual(
    dual[0].map((s) => s.gain),
    [1, 0.47],
  )
  assert.ok(
    dual[3].every((s) => s.age > 0.19),
    'rapid fire does not restart exposure',
  )
  assert.equal(dual.at(-1).length, 0)
  assert.deepEqual(errors, [])
  console.log('PASS VECTOR effects, shell scatter, depth, calm, low and cleanup')
} finally {
  await b.close()
}
