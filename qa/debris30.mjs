// Optional --gpu checks actual hot/cold pixel values and draw counts in Chrome.
import * as T from 'three'
import assert from 'node:assert/strict'
import { strikeBank } from '../src/strike27.js'

const scene = new T.Scene(),
  fx = strikeBank(scene)
const mesh = scene.children[0]
const styles = [
  { weapon30: 0 },
  { guarded: true, ion: true },
  { ion: true },
  { missile: true },
  { weapon30: 1 },
]
assert.equal(mesh.count, 0)
for (const [i, style] of styles.entries()) {
  for (let j = 0; j < 30; j++) fx.impact({ x: i, y: 1, z: 20, ...style }, 1)
  fx.tick(0.083, false)
  assert.equal(mesh.count, i + 1)
  assert.equal(mesh.geometry.attributes.flareParams.getZ(i), i)
}
fx.tick(0, true)
assert.ok(!mesh.visible && !mesh.count)
fx.impact({ x: 1, y: 1, z: 20, ion: true }, 1)
fx.tick(0.01, false)
assert.equal(mesh.count, 1)
fx.tick(0.25, false)
assert.ok(!mesh.visible && !mesh.count)
console.log('PASS five hit profiles, burst rate limit, pause reset and idle')
if (process.argv.includes('--gpu')) {
  const { build } = await import('esbuild'),
    { launch } = await import('./base.mjs')
  const bundle = await build({
    stdin: {
      contents:
        "export * as T from 'three'; export * from './src/strike27.js'; export * from './src/impact26.js'",
      resolveDir: process.cwd(),
    },
    format: 'iife',
    globalName: 'fx30',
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
    const result = await p.evaluate((styles) => {
      const { T, strikeBank, sparkVertex, sparkFragment } = fx30
      const renderer = new T.WebGLRenderer()
      renderer.setSize(192, 192)
      const gl = renderer.getContext(),
        pixels = new Uint8Array(192 * 192 * 4)
      const camera = new T.PerspectiveCamera(50, 1, 0.1, 32),
        scene = new T.Scene()
      const fx = strikeBank(scene)
      function draw() {
        renderer.render(scene, camera)
        gl.readPixels(0, 0, 192, 192, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        let sum = 0,
          centroid = 0
        for (let i = 0; i < pixels.length; i += 4) {
          const brightness = pixels[i] + pixels[i + 1] + pixels[i + 2]
          sum += brightness
          centroid += brightness * (((i / 4) % 192) - 95.5)
        }
        return { sum, center: centroid / Math.max(1, sum), calls: renderer.info.render.calls }
      }
      const patterns = styles.map((style) => {
        fx.impact({ x: 0, y: 0, z: 6, ...style }, 1)
        fx.tick(0.058, false)
        const stats = draw()
        fx.tick(0.25, false)
        return stats
      })
      const idle = draw()
      const geo = new T.BufferGeometry()
      const time = { value: 0 }
      const mat = new T.ShaderMaterial({
        transparent: true,
        vertexShader: sparkVertex,
        fragmentShader: sparkFragment,
        uniforms: { time, size: { value: 192 } },
      })
      scene.add(Object.assign(new T.Points(geo, mat), { frustumCulled: false }))
      const pair = [2, 3].map((mode) => {
        for (const [name, data] of Object.entries({
          position: [0, 0, -6],
          velocity: [18, 0, 0],
          ink: [1, 0.28, 0],
          life: [0, 1, 2, mode],
        }))
          geo.setAttribute(name, new T.Float32BufferAttribute(data, data.length))
        return [0.01, 0.76].map((t) => {
          time.value = t
          camera.position.x = 18 * (1 - Math.exp(-2.3 * t)) * 0.435
          camera.position.y = -3.2 * t * t
          camera.position.z = 2.6 * t * t
          return draw()
        })
      })
      return { patterns, idle, pair }
    }, styles)
    assert.deepEqual(errors, [])
    assert.equal(result.idle.calls, 0)
    assert.ok(result.patterns.every((v) => v.sum > 0 && v.calls === 1))
    assert.equal(new Set(result.patterns.map((v) => v.sum)).size, 5)
    for (const [hot, cool] of result.pair)
      assert.ok(hot.sum > cool.sum && cool.sum > 0, JSON.stringify(result.pair))
    assert.ok(result.pair[0][0].center > 2)
    console.log('PASS five single-draw profiles, projected molten tip and falling luminance', result.pair)
  } finally {
    await b.close()
  }
}
