import assert from 'node:assert/strict'
import { Group } from 'three'
import { railBursts40 } from '../src/rail40.js'
import { bend33, setRoute33 } from '../src/corridor33.js'
import { Vector3 } from 'three'
const root = new Group()
const fx = railBursts40(root)
const [m] = root.children
const opt = { quality: 2 }
const point = { x: 2, y: -1, z: 21, radius: 2.6, level: 8 }
const data = m.geometry.getAttribute('state40')
for (const calm of [false, true]) {
  fx.reset()
  fx.add({ ...point, radius: NaN }, opt, 2)
  fx.tick(0)
  assert.equal(m.count, 0)
  for (let i = 0; i < 24; i++) fx.add(point, { ...opt, calm }, 2)
  setRoute33({ active: true, yaw: 0.21, rise: 0.23, bank: 0.11 })
  fx.tick(0.015)
  assert.equal(m.count, 1)
  const pos = bend33(new Vector3(4, -2, -20.7))
  assert.ok(pos.distanceTo(new Vector3().fromArray(m.instanceMatrix.array, 12)) < 0.00001)
  assert.ok(data.getY(0) < (calm ? 0.22 : 0.9))
  assert.ok(Math.abs(m.instanceMatrix.array[0] - 2.6 * 2 * 1.23) < 0.00001)
  const start = data.getX(0)
  fx.tick(0)
  const frozen = data.getX(0)
  assert.ok(frozen > start)
  fx.tick(0)
  assert.equal(data.getX(0), frozen)
  for (let i = 0; i < 24; i++) fx.tick(1 / 60)
  assert.equal(m.visible, false)
}
for (let x = 0; x < 120; x++) fx.add({ ...point, x }, opt, 1)
fx.tick(0)
assert.equal(m.count, 48)
assert.ok(m.instanceMatrix.array.every(Number.isFinite))
fx.tick(0, true)
assert.equal(m.count, 0)
assert.equal(m.visible, false)
console.log('PASS rail burst capacity, projection, pause, reduced intensity, clear')
