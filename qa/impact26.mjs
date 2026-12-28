// Headless geometry checks. Pass --gpu to compile and inspect in Chrome.
import { ejecta } from '../src/matter.js'
import * as T from 'three'
import assert from 'node:assert/strict'
const scene = new T.Scene()
const fx = ejecta(scene),
  points = scene.getObjectByName('ejecta26'),
  geo = points.geometry
const sample = { x: 0, y: 0, z: 22 }
const tick = (dt = 1 / 60, menu = false) => fx.tick(dt, 720, menu)
const modes = () =>
  new Set(Array.from({ length: geo.drawRange.count }, (_, i) => geo.attributes.life.getW(i)))
for (const q of [0, 1, 2]) {
  const beam = { ...sample, ion: true }
  for (let j = 0; j < 10; j++) fx.burst('impact', beam, q)
  tick()
  assert.equal(geo.drawRange.count, [0, 4, 7][q])
  if (q) assert.deepEqual(modes(), new Set([2, 4]))
  for (let j = 0; j < 16; j++) fx.burst('impact', { ...beam, x: j * 2 }, q)
  tick()
  assert.equal(geo.drawRange.count, [0, 12, 42][q])
  tick(0, true)
  assert.ok(!points.visible)
  fx.burst('impact', sample, q)
  tick()
  assert.deepEqual(modes(), q ? new Set([2, 3]) : new Set([0]))
  const life = geo.attributes.life
  assert.equal(life.updateRanges[0].count, geo.drawRange.count * 4)
  tick(1)
  assert.ok(!points.visible)
  fx.burst('impact', { ...sample, missile: true }, q)
  tick()
  assert.equal(geo.drawRange.count, [4, 11, 17][q])
  fx.burst('explode', sample, q)
  tick()
  assert.deepEqual(modes(), q ? new Set([0, 1, 2, 3]) : new Set([0, 1]))
  tick(0, true)
}
for (let i = 0; i < 409; i++) fx.burst('impact', sample, 2)
tick()
for (const a of Object.values(geo.attributes)) a.clearUpdateRanges()
fx.burst('impact', sample, 2)
tick()
assert.equal(geo.drawRange.count, 4096)
assert.deepEqual(geo.attributes.position.updateRanges, [
  { start: 4090 * 3, count: 18 },
  { start: 0, count: 12 },
])
for (let i = 0; i < 40; i++) fx.burst('explode', { ...sample, big: true }, 2)
tick()
for (const a of Object.values(geo.attributes)) {
  assert.ok(a.array.every(Number.isFinite))
  assert.deepEqual(a.updateRanges, [{ start: 0, count: a.array.length }])
}
tick(3)
assert.equal(geo.drawRange.count, 0)
assert.ok(!points.visible)
console.log('PASS 3 quality levels, sustained ion limits, buffer wrap, overflow, idle and teardown')
if (process.argv.includes('--gpu')) {
  const { build } = await import('esbuild'),
    { launch } = await import('./base.mjs')
  const { mkdirSync, writeFileSync } = await import('node:fs')
  const bundle = await build({
    stdin: {
      contents: "export * as T from 'three'; export {ejecta} from './src/matter.js'",
      resolveDir: process.cwd(),
    },
    format: 'iife',
    globalName: 'probe',
    bundle: true,
    write: false,
  })
  const { b, p } = await launch(),
    errors = []
  try {
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await p.addScriptTag({ content: bundle.outputFiles[0].text })
    const { stats, url } = await p.evaluate(() => {
      const { T, ejecta } = probe,
        scene = new T.Scene(),
        eye = new T.PerspectiveCamera(32, 3, 0.1, 180)
      const renderer = new T.WebGLRenderer()
      renderer.setSize(1152, 384)
      const fx = ejecta(scene),
        stats = []
      const draw = (dt) => {
        fx.tick(dt, 780, false)
        renderer.render(scene, eye)
        const { calls, points } = renderer.info.render
        stats.push([calls, points])
      }
      draw(0)
      for (const [n, o] of [
        {},
        { ion: true },
        { ion: true, critical: true },
        { missile: true },
        { guarded: true },
      ].entries()) {
        fx.burst('impact', { x: (n - 2) * 3.45, y: 1.65, z: 16, ...o }, 2)
      }
      fx.burst('explode', { x: 0, y: -1.65, z: 16 }, 2)
      draw(0.052)
      const url = renderer.domElement.toDataURL()
      draw(2.7)
      return { stats, url }
    })
    mkdirSync('build', { recursive: true })
    writeFileSync('build/impact26.png', Buffer.from(url.split(',')[1], 'base64'))
    assert.deepEqual(errors, [])
    assert.deepEqual(stats, [
      [0, 0],
      [1, 157],
      [0, 0],
    ])
    console.log('PASS 157 mixed particles in a single draw, no idle draw')
  } finally {
    await b.close()
  }
}
