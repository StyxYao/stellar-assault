import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
globalThis.ASSETS = Object.fromEntries(
  ['armor18', 'vector18', 'station17', 'foundry'].map((key) => [
    key,
    'data:application/octet-stream;base64,' + readFileSync('art/' + key + '.bin').toString('base64'),
  ]),
)
const { flagship } = await import('../src/models.js')
const { shiftCamera } = await import('../src/duel25.js')
const { flyby } = await import('../src/director.js')
const { mechanize } = await import('../src/rig.js')
for (let stage = 0; stage < 5; stage++) {
  const m = flagship(stage),
    tail = m.children.slice(-2)
  for (const calm of [false, true]) {
    const b = { x: 2, y: -1, z: 100, t: 0, beam: 5, fire: 3, hp: 100, max: 100 }
    const g = { stage, boss: b }
    const camera = new T.PerspectiveCamera(50, calm ? 0.62 : 16 / 9, 0.1, 440)
    const pose = () => {
      mechanize(m, b, g, { calm }, () => new T.Group())
      camera.updateProjectionMatrix()
      m.updateMatrixWorld(true)
      m.traverse((o) => {
        assert(o.matrixWorld.elements.every(Number.isFinite))
        if (o.isInstancedMesh) {
          assert(o.instanceMatrix.array.every(Number.isFinite))
          assert.equal(o.visible, Boolean(!calm && (g.entry === 2.8 || g.shift25 === 1.5)))
        }
      })
      assert(camera.projectionMatrix.elements.every(Number.isFinite))
      assert(camera.quaternion.toArray().every(Number.isFinite))
      assert(camera.position.toArray().every(Number.isFinite))
      assert(m.children.at(-1) === tail[1] && m.children.at(-2) === tail[0])
      return m.children.find((o) => o.userData.joint === 1).matrix.clone()
    }
    for (g.entry of [7.6, 4.1, 2.8, 0.001]) {
      flyby(camera, g, calm)
      pose()
    }
    g.entry = 0
    b.t = 10
    b.z = 44
    b.hp = 50
    const before = pose()
    for (g.shift25 of [2.8, 1.5, 0.1]) {
      shiftCamera(camera, g, calm)
      pose()
    }
    g.shift25 = 0
    assert(!pose().equals(before))
  }
}
console.log('Five hulls, dual aspect and calm presets, entry, shift and persistent deployment passed.')
