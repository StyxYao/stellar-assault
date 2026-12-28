import { readFileSync } from 'node:fs'
globalThis.ASSETS = Object.fromEntries(
  ['vector18', 'foundry'].map((name) => [
    name,
    'data:application/octet-stream;base64,' +
      readFileSync(new URL('../art/' + name + '.bin', import.meta.url)).toString('base64'),
  ]),
)
import assert from 'node:assert/strict'
import * as T from 'three'
import { crossing25, crossingHud25 } from '../src/crossing25.js'
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(55, 16 / 9, 0.02, 440)
const draw = crossing25(scene, () => new T.Sprite())
const active = () => scene.children.filter((o) => o.visible).length
for (let stage = 0; stage < 5; stage++) {
  for (const calm of [false, true]) {
    for (const cross25 of [4.5, 4.2, 3.96, 3.15, 2.25, 1.12, 0.51, 0.25, 0.01, 0]) {
      const g = { stage, cross25 }
      cam.position.set(1, 6, 10)
      cam.quaternion.identity()
      cam.aspect = calm ? 0.55 : 16 / 9
      cam.fov = 55
      draw(cam, g, { calm }, calm ? 0 : 2)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      assert.equal(active(), Number(cross25 > 0.48 && cross25 < 4.02))
      if (!active()) assert.equal(cam.position.x, 1)
      const frustum = new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      )
      scene.updateMatrixWorld()
      let n = 0
      scene.traverseVisible((o) => {
        assert(o.matrixWorld.elements.every(Number.isFinite))
        if (o.isMesh && frustum.intersectsObject(o)) n++
      })
      if (active()) assert(n > 0)
      const lines = []
      const c = {
        save() {},
        restore() {},
        fillRect() {},
        fillText(t) {
          lines.push(t)
        },
      }
      crossingHud25(c, 700, 400, g, 0.75, !calm)
      if (cross25 === 2.25)
        assert.equal(
          lines.some((line) => line.includes('跳过')),
          !calm,
        )
    }
    draw(cam, { stage, cross25: 2 }, { calm }, 1)
    draw(cam, null, { calm }, 1)
    assert.equal(active(), 0)
  }
}
assert.equal(scene.children.length, 5)
console.log('crossing25: five inserts, sightlines, replay, reduced motion, skip and teardown OK')
