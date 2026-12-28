import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { pulse31, emitter31, gyroGeometry31 } from '../src/pulse31.js'
const bytes = readFileSync('art/pulse31.bin')
assert.throws(() => gyroGeometry31(bytes.subarray(0, 160)))
const geo = gyroGeometry31(bytes)
assert.equal(geo.attributes.position.count, 1452 * 3)
assert.equal(new Set(geo.attributes.slot30.array).size, 8)
globalThis.ASSETS = Object.fromEntries(
  ['armor18', 'vector18', 'station17', 'foundry', 'pulse31'].map((k) => [
    k,
    'data:;base64,' + readFileSync('art/' + k + '.bin').toString('base64'),
  ]),
)
const { jet } = await import('../src/models.js')
const surfaces = new Set(),
  meshes = new Set()
for (let code = 0; code < 9; code++) {
  const body = jet(code)
  const hullY = new T.Raycaster(new T.Vector3(0, 2, 0.82), new T.Vector3(0, -1, 0))
  body.updateMatrixWorld()
  const y = hullY.intersectObject(body, true)[0].point.y
  const p = { riposte: 0, perfect: 0 }
  const draw = (quality = 2, calm = false) => pulse31(body, code, p, 1, { quality, calm })
  draw()
  body.updateMatrixWorld()
  const module = body.getObjectByName('gyro31')
  const point = new T.Vector3()
  assert(emitter31(body, point))
  assert(point.y > y && point.y < y + 0.09)
  assert(module.position.y - 0.078 * 1.65 < y)
  surfaces.add(module.material)
  meshes.add(module.geometry)
  const shader = {
    uniforms: {},
    vertexShader: T.ShaderLib.standard.vertexShader,
    fragmentShader: T.ShaderLib.standard.fragmentShader,
  }
  module.material.onBeforeCompile(shader)
  assert(shader.vertexShader.includes('transformed.xz=turn31'))
  assert(shader.fragmentShader.includes('cell31*arc31'))
  const u = shader.uniforms,
    base = Math.hypot(...u.cell31.value.toArray())
  p.riposte = 2
  p.perfect = 0.42
  draw()
  assert(Math.hypot(...u.cell31.value.toArray()) > 2 * base)
  assert(u.spin31.value < 0)
  body.rotation.z = Math.PI
  body.updateMatrixWorld()
  assert(emitter31(body, point) && point.y < 0)
  draw(1, true)
  assert.equal(u.spin31.value, 0)
  draw(0)
  assert(!emitter31(body, point))
  draw()
  assert.equal(body.getObjectByName('gyro31'), module)
}
assert.equal(surfaces.size, 9)
assert.equal(meshes.size, 1)
console.log(
  'PASS gyro. Nine hulls with embedded sockets, articulated projection, calm, fallback and shared mesh',
)
