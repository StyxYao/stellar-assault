// GPU shadow test with a fixed receiver. Compare the same texels as a solid
// blocker moves left / right, then repeat after reallocating the depth atlas.
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
const mod = await build({
  stdin: {
    contents: "export * as T from 'three';export {solar34} from './src/shadow34.js'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'iife',
  globalName: 'probe34',
  write: false,
})
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('INVALID_')) errors.push(m.text())
})
try {
  await p.addScriptTag({ content: mod.outputFiles[0].text })
  const rows = await p.evaluate(() => {
    const { T, solar34 } = probe34
    const r = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
    r.setSize(256, 256)
    const draw = solar34(r),
      scene = new T.Scene(),
      cam = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 60)
    cam.position.z = 10
    const sun = new T.DirectionalLight(0xffffff, 2.2)
    sun.position.set(4, 0, 4)
    const mat = new T.MeshStandardMaterial({ color: 0xbcbcbc })
    const plate = new T.Mesh(new T.PlaneGeometry(9, 9), mat)
    const mass = new T.Mesh(new T.BoxGeometry(0.84, 1, 0.6), mat)
    const haze = new T.Mesh(mass.geometry, new T.MeshStandardMaterial({ transparent: true, opacity: 0.1 }))
    haze.position.set(2, 0, 2)
    scene.add(new T.AmbientLight(0xffffff, 0.16), sun, plate, mass, haze)
    const out = [],
      gl = r.getContext(),
      px = new Uint8Array(4)
    const red = (x) => {
      gl.readPixels(128 + x * 32, 128, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
      return px[0]
    }
    for (const q of [2, 1, 0, 2])
      for (const x of [0, 1]) {
        mass.position.set(x, 0, 2)
        const d = draw(scene, cam, q, { sun, bay: true, shadowAim: plate.position })
        out.push({
          q,
          x,
          map: q ? sun.shadow.map.width : 0,
          left: red(-2),
          right: red(-1),
          reference: red(-3),
          glass: haze.castShadow,
          gl: gl.getError(),
        })
      }
    r.dispose()
    return out
  })
  for (const v of rows) {
    console.log(JSON.stringify(v))
    assert.equal(v.gl, 0)
    assert.equal(v.map, [0, 1024, 2048][v.q])
    assert.equal(v.glass, false)
    assert.ok(Math.abs((v.x ? v.left : v.right) - v.reference) < 4)
    const shade = v.x ? v.right : v.left
    if (v.q) assert.ok(shade < v.reference * 0.72)
    else assert.ok(Math.abs(shade - v.reference) < 4)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
