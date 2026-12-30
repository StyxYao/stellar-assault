// Exercise the real Ark mesh even in a Node process with no WebGL context.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Group } from 'three'
import { theatre37 } from '../src/theatre37.js'
import { transit36 } from '../src/transit36.js'
globalThis.ASSETS = {
  ark26: 'data:application/octet-stream;base64,' + fs.readFileSync('art/ark26.bin').toString('base64'),
}
const scene = new Group()
const paint = theatre37(scene)
const group = scene.children[0]
const maxima = new Map()
let frames = 0
function draw(stage, timer, quality = 2, calm = false) {
  const g = { stage, timer, phase: 'run', spawnTime: 360 }
  paint(transit36(g), g, calm, quality)
  assert.ok(!group.visible || (quality > 0 && !calm))
  if (!group.visible) return
  frames++
  for (const m of group.children) {
    assert.ok(m.count <= m.instanceMatrix.count)
    if (!m.visible) continue
    assert.ok(m.count > 0)
    if (m.instanceColor) assert.ok(m.count <= m.instanceColor.count)
    maxima.set(m, Math.max(m.count, maxima.get(m) || 0))
    const a = m.instanceMatrix.array
    for (let k = 0; k < m.count * 16; k++) {
      if (!Number.isFinite(a[k])) throw Error('Bad matrix at ' + stage + ', ' + timer)
      if (k % 16 === 14) assert.ok(a[k] <= -8, 'Scenery centre is too close to pilot')
    }
  }
}
for (const t of [80.699, 80.701, 80.72, 85, 86.68, 86.71, 266.68, 266.751, 268]) {
  draw(3, t)
  const ark = group.children.find((m) => m.geometry.attributes.conduit)
  assert.equal(ark?.count, t < 80.7 ? undefined : 3)
}
for (let stage = 0; stage < 5; stage++) {
  for (let frame = 0; frame < 360 * 12; frame++) {
    const timer = frame / 12
    draw(stage, timer)
    if (frame % 3 === 0) draw(stage, timer, 1)
    draw(stage, timer, 0)
    draw(stage, timer, 2, true)
  }
}
console.log(
  'Visible samples',
  frames,
  'peaks',
  Array.from(maxima, ([m, n]) => n + '/' + m.instanceMatrix.count).join(', '),
)
