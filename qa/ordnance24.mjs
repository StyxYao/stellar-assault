// Isolated alpha 24 combat renderer. No release build or network required.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { build } from 'esbuild'
import { launch } from './base.mjs'
const dart20 = 'data:;base64,' + readFileSync('art/dart20.bin').toString('base64')
const bundle = await build({
  stdin: {
    contents: `export * as T from 'three'
               export { spectra } from './src/spectra.js'
               export { Flight } from './src/sim.js'
               export { chase, resetRig } from './src/chase.js'`,
    resolveDir: process.cwd(),
  },
  format: 'iife',
  globalName: 'probe',
  bundle: true,
  write: false,
})
const { b, p } = await launch()
try {
  const errors = []
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  const { frames, url, clear } = await p.evaluate((dart20) => {
    window.ASSETS = { dart20 }
    const { T, Flight, spectra, chase, resetRig } = probe
    const r = new T.WebGLRenderer({ antialias: true })
    const w = 800,
      h = 450
    r.setSize(w, h)
    r.setClearColor(0x07132a)
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(55, w / h, 0.1, 200)
    scene.add(new T.HemisphereLight(0xffffff, 0x678aff, 2))
    const fx = spectra(scene),
      frames = [],
      dt = 1 / 60
    const sheet = document.createElement('canvas')
    sheet.width = w * 2
    sheet.height = h * 4
    const ctx = sheet.getContext('2d')
    for (let i = 0; i < 8; i++) {
      resetRig()
      const weapon = i >> 1,
        od = !!(i % 2)
      const g = new Flight({ codes: [0] }, (k, a) => {
        if (k === 'impact') fx.launch(k, a)
      })
      g.entry = 0
      g.spawnTime = g.nextWave = Infinity
      Object.assign(g.team[0], { weapon, level: 8, odT: od ? 5 : 0 })
      for (const x of [0, -6, 6]) {
        g.actors.push(g.uidFor({ x, y: 0, z: x ? 34 : 26, r: 1.1, hp: 5000, max: 5000, t: 0, dummy: true }))
      }
      for (let j = 0; j < 34; j++) {
        g.step(dt)
        fx.draw(g, g.timer, dt, { quality: 2 })
      }
      chase(camera, g, dt, { view: 0 }, 0)
      camera.updateProjectionMatrix()
      r.render(scene, camera)
      ctx.drawImage(r.domElement, (i % 2) * w, weapon * h)
      const stats = { calls: r.info.render.calls, shots: g.shots.length, tri: r.info.render.triangles }
      fx.draw(g, g.timer, 0, { quality: 0 })
      r.render(scene, camera)
      stats.low = r.info.render.triangles
      fx.draw(g, g.timer, 0, { quality: 2, calm: true })
      r.render(scene, camera)
      stats.calm = r.info.render.triangles
      frames.push(stats)
      fx.draw(null)
    }
    r.render(scene, camera)
    const clear = r.info.render.calls
    r.dispose()
    return { frames, url: sheet.toDataURL(), clear }
  }, dart20)
  mkdirSync('build/ordnance24', { recursive: true })
  writeFileSync('build/ordnance24/tiers.png', Buffer.from(url.split(',')[1], 'base64'))
  console.log(frames)
  assert.deepEqual(errors, [])
  assert.equal(clear, 0)
  for (const f of frames) {
    assert.ok(f.calls > 0 && f.calls <= 2)
    assert.ok(f.calm <= f.low && f.low < f.tri)
  }
} finally {
  await b.close()
}
