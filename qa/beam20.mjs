// Run with node qa/beam20.mjs. No external assets, page or game build required.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { launch } from './base.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
const bundle = await build({
  stdin: {
    contents: "export * as T from 'three'; export { ionBank } from './src/ion19.js'",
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
  const data = await p.evaluate(() => {
    const { T, ionBank } = probe
    const r = new T.WebGLRenderer()
    const w = 800,
      h = 192,
      ppu = 40
    r.setSize(w, h)
    const gl = r.getContext()
    const camera = new T.PerspectiveCamera(
      (2 * Math.atan(h / (ppu * 2 * 16)) * 180) / Math.PI,
      w / h,
      0.1,
      220,
    )
    camera.position.z = 16
    const scene = new T.Scene(),
      ions = ionBank(scene)
    const chart = document.createElement('canvas')
    chart.width = w
    chart.height = 8 * 90 + h
    const ctx = chart.getContext('2d')
    const pixels = new Uint8Array(w * h * 4)
    function frame(level, t = 0, calm = false, tz = 0) {
      const tx = (8 * (16 + tz)) / 16 / (1 + 0.023 * tz)
      const beam = { od: level > 8, segments: [{ x: -8, y: 0, z: 0, tx, ty: 0, tz }] }
      ions.pilot({ weapon: 2, level, beam }, { actors: [] }, t, 1, () => {})
      ions.finish(t, calm)
      r.render(scene, camera)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    }
    const intensity = (x, y) => {
      const k = 4 * (x + y * w)
      return Math.max(pixels[k], pixels[k + 1], pixels[k + 2])
    }
    const width = (x) => {
      let n = 0
      for (let y = 0; y < h; y++) if (intensity(x, y) >= 100) n++
      return n
    }
    const widths = []
    for (let level = 1; level <= 9; level++) {
      frame(level)
      const rows = level === 9 ? h : 90
      ctx.drawImage(r.domElement, 0, (h - rows) / 2, w, rows, 0, (level - 1) * 90, w, rows)
      let n = 0
      for (let x = 180; x < 620; x++) n += width(x)
      widths.push(+(n / 440).toFixed(2))
    }
    const caps = []
    for (const tz of [0, 70]) {
      frame(9, 0, false, tz)
      caps.push([80, 91, 104, 400, 700, 715, 719].map(width))
    }
    const crest = [],
      energies = []
    for (let i = 0; i < 60; i++) {
      frame(9, i / 60)
      crest.push(intensity(396, 96 + 45))
      let sum = 0
      for (let x = 80; x < 720; x += 4) for (let y = 0; y < h; y += 2) sum += intensity(x, y)
      energies.push(sum)
    }
    frame(9, 0, true)
    const frozen = pixels.slice()
    frame(9, 0.372, true)
    const calm = frozen.every((v, i) => v === pixels[i])
    r.dispose()
    return {
      widths,
      caps,
      crest,
      energyRatio: Math.max(...energies) / Math.min(...energies),
      calm,
      chart: chart.toDataURL(),
    }
  })
  const { chart, ...metrics } = data
  mkdirSync('build/beam20', { recursive: true })
  writeFileSync('build/beam20/tiers.png', Buffer.from(chart.split(',')[1], 'base64'))
  assert.deepEqual(errors, [])
  const { widths, caps, crest, energyRatio, calm } = metrics
  for (let i = 1; i < widths.length; i++) assert.ok(widths[i] > widths[i - 1] + 2)
  assert.ok(widths[8] > 2 * widths[7])
  for (const [a, x, y, mid, z, u, b] of caps) {
    assert.equal(a + b, 0)
    assert.ok(x < y && y < mid && u < z && u < mid)
  }
  // Count leading edges in a single second of the outer rail at 60 Hz.
  const pulses = crest.filter((v, i) => v >= 240 && crest[(i + 59) % 60] < 240).length
  console.log({ widths, caps, pulses, energyRatio, calm })
  assert.equal(pulses, 10)
  assert.ok(Math.max(...crest) - Math.min(...crest) > 48)
  assert.ok(energyRatio < 1.1 && calm)
  console.log('PASS beam widths, near/far tapers, localized pulse, reduced motion')
} finally {
  await b.close()
}
