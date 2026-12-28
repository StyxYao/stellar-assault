import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { riposte31 } from '../src/riposte31.js'
globalThis.ASSETS = Object.fromEntries(
  ['armor18', 'vector18', 'foundry', 'station17'].map((k) => [
    k,
    'data:;base64,' + readFileSync('art/' + k + '.bin').toString('base64'),
  ]),
)
const { jet } = await import('../src/models.js')
const materials = new Set(),
  batches = new Set()
for (let code = 0; code < 9; code++) {
  const blueprint = jet(code),
    ship = blueprint.clone(),
    p = { hp: 2, riposte: 0, type: Math.floor(code / 3) }
  const extents = new T.Box3().setFromObject(ship, true)
  const run = (quality = 2, calm = false, phase = 'run') => riposte31(ship, p, { phase }, { quality, calm })
  run()
  assert.ok(!ship.getObjectByName('riposte31'))
  p.riposte = 2.1
  run()
  const fx = ship.getObjectByName('riposte31'),
    u = fx.material.uniforms
  materials.add(fx.material)
  assert.equal(fx.parent, ship)
  assert.ok(!blueprint.getObjectByName('riposte31'))
  assert.ok(
    Math.abs(u.left31.value.x - extents.min.x) < 0.09,
    JSON.stringify([code, u.left31.value.x, extents.min.x]),
  )
  assert.ok(Math.abs(u.right31.value.x - extents.max.x) < 0.09)
  const before = u.foilR31.value.clone()
  ship.children.filter((v) => v.name === 'foil').forEach((v) => (v.rotation.x += 0.33))
  run()
  assert.ok(u.foilR31.value.distanceTo(before) > 0.015)
  for (const [quality, calm, n] of [
    [2, false, 26],
    [1, false, 16],
    [0, false, 4],
    [2, true, 2],
  ]) {
    p.riposte = 0.8
    run(quality, calm)
    assert.equal(fx.geometry.instanceCount, n)
    batches.add(fx.geometry)
    assert.equal(u.clock31.value, calm ? 0 : 1.3)
  }
  for (const dir of [-1, 1]) {
    p.dir = dir
    p.riposte = 2.1
    run()
    assert.equal(Math.sign(u.twist32.value), dir)
    assert.equal(u.flash32.value, 1)
    const force = u.power31.value, length = u.length31.value
    p.riposte = 1.5
    run()
    assert.equal(u.flash32.value, 0)
    assert(u.power31.value < force && u.length31.value < length)
    run(2, true)
    assert.equal(u.twist32.value, 0)
    riposte31(ship, p, {phase:'run', cross25:1}, {quality:2})
    assert(!fx.visible)
  }
  run(2, false, 'rift')
  assert.ok(!fx.visible)
  p.riposte = 0.02
  run()
  assert.ok(fx.visible && u.power31.value < 0.15)
  p.riposte = 0
  run()
  assert.ok(!fx.visible)
}
assert.equal(materials.size, 9)
assert.equal(batches.size, 4)
console.log('PASS nine airframes, wingtip anchoring, four shared batches, private uniforms and recovery')
