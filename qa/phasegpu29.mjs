// Isolated real WebGL smoke test. All imports are fulfilled in memory from
// the local checkout so no package build or web service is required.
import { launch } from './base.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { b, p } = await launch()
try {
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(-600))
  })
  await p.setRequestInterception(true)
  p.on('request', (req) => {
    const { pathname } = new URL(req.url())
    if (pathname === '/')
      return req.respond({
        status: 200,
        contentType: 'text/html',
        body: `<link rel="icon" href="data:,"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><body style="margin:0">`,
      })
    if (!/^\/(src|node_modules\/three\/build)\/[\w.-]+\.js$/.test(pathname)) return req.abort()
    return req.respond({
      status: 200,
      contentType: 'application/javascript',
      body: readFileSync('.' + pathname),
    })
  })
  await p.setViewport({ width: 880, height: 420 })
  await p.goto('http://phase29.invalid/')
  const scores = await p.evaluate(async () => {
    const T = await import('three')
    const { phaseBank } = await import('/src/phase29.js')
    const scene = new T.Scene(),
      fx = phaseBank(scene),
      renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
    const camera = new T.PerspectiveCamera(50, 880 / 420, 0.1, 120)
    camera.position.z = 10
    renderer.setSize(880, 420)
    document.body.appendChild(renderer.domElement)
    for (const [id, x, od] of [
      [1, -5, false],
      [2, 5, true],
    ])
      fx.clone({ id, x, y: 0, z: 0, age: 0.1, od }, 1)
    fx.contact(0, 0, 0, undefined, 1.2, 3, 1)
    fx.finish(0.2, 0.016, 1, false)
    renderer.render(scene, camera)
    const buf = new Uint8Array(880 * 420 * 4)
    const gl = renderer.getContext()
    gl.readPixels(0, 0, 880, 420, gl.RGBA, gl.UNSIGNED_BYTE, buf)
    const scores = [0, 0, 0]
    for (let i = 0; i < buf.length; i += 4)
      if (buf[i] + buf[i + 1] + buf[i + 2] > 160) scores[Math.floor((((i / 4) % 880) * 3) / 880)]++
    return scores
  })
  assert.deepEqual(errors, [])
  assert.ok(scores.every((x) => x > 150))
  await p.screenshot({ path: 'build/phase29.png' })
  console.log('PASS WebGL phase arrivals and contact', scores)
  const widths = await p.evaluate(async () => {
    const T = await import('three')
    const { ionBank, beamStyle } = await import('/src/ion19.js')
    const scene = new T.Scene(),
      ions = ionBank(scene)
    const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
    const camera = new T.PerspectiveCamera(50, 1, 0.1, 120)
    camera.position.z = 6
    renderer.setSize(768, 768)
    const gl = renderer.getContext(),
      buf = new Uint8Array(160 * 768 * 4)
    const segments = [{ x: -2, y: 0, z: 0, tx: 2, ty: 0, tz: 0 }]
    function measure(level, od) {
      ions.pilot({ level, weapon: 2, beam: { level, od, segments } }, {}, 0.13, 1, () => {})
      ions.finish(0.13, false)
      renderer.render(scene, camera)
      gl.readPixels(304, 0, 160, 768, gl.RGBA, gl.UNSIGNED_BYTE, buf)
      let pixels = 0
      for (let i = 0; i < buf.length; i += 4) if (Math.max(buf[i], buf[i + 1], buf[i + 2]) > 60) pixels++
      return pixels / 160
    }
    const widths = []
    for (let i = 0; i < 8; i++) {
      const style = beamStyle(i + 1),
        radius = style.radius
      const now = measure(i + 1, false)
      style.radius = 0.16 + i * 0.095 + i * i * 0.004
      const before = measure(i + 1, false)
      style.radius = radius
      widths.push({ before, now })
    }
    renderer.dispose()
    return widths
  })
  assert.deepEqual(errors, [])
  for (let i = 0; i < 8; i++) {
    const { before, now } = widths[i]
    assert.ok(now >= 1.5 * before - 2 && now <= 2 * before + 2, JSON.stringify(widths))
    if (i) assert.ok(now > widths[i - 1].now, JSON.stringify(widths))
  }
  console.log('PASS WebGL measured widths', widths)
} finally {
  await b.close()
}
