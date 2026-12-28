import assert from 'node:assert/strict'
import * as T from 'three'
import { energize } from '../src/power20.js'
import { burn, exhaust } from '../src/thruster18.js'

const jet = new T.Group()
const plume = exhaust(0x0077ff, 1, true)
const lamp = new T.Sprite()
lamp.name = 'nozzleLight'
jet.add(plume, lamp)
const u = plume.material.uniforms
for (const [p, calm, speed] of [
  [null, false, 500],
  [null, true, 1],
  [{ dash: 0 }, false, 1],
]) {
  const dt = 1 / 60
  let drive = u.drive.value
  for (let k = 0; k < 180; k++) {
    const t = k * dt
    burn(jet, p, t, dt, calm)
    assert.equal(u.flow26.value >= 0, !p && !calm)
    const f = t * speed
    const phase = f * (calm ? 4 : 23) + 0.65 * 3.8
    assert.ok(Math.abs(u.phase.value - phase) < 1e-7)
    const l = p
      ? 1.28
      : calm
        ? 1.38
        : 1.46 + 0.34 * Math.sin(f * 3.4) + 0.58 * (0.5 + 0.5 * Math.sin(f * 2.7)) ** 7
    drive = T.MathUtils.damp(drive, l * (1 + (calm ? 0.008 : 0.042) * Math.sin(phase)), 21, speed * dt)
    assert.ok(Math.abs(u.drive.value - drive) < 1e-7)
    assert.ok(Math.abs(lamp.scale.x - (0.65 + l * 0.39 + (calm ? 0 : 0.11 * Math.sin(f * 17)))) < 1e-7)
  }
}

for (let code = 0; code < 9; code++) {
  const ship = new T.Group()
  const lamp = new T.MeshBasicMaterial({ vertexColors: true, color: 0xabefff })
  const normal = lamp.color.clone()
  ship.add(new T.Mesh(new T.PlaneGeometry(), lamp))
  const p = { code, type: Math.floor(code / 3), manual: 0, odT: 0 }
  const update = (quality = 2, calm = false) => energize(ship, p, 1, 1 / 60, { quality, calm })
  update()
  const effect = ship.getObjectByName('overcharge')
  const u = effect.material.uniforms
  assert.equal(effect.visible, false)
  p.odT = 2
  for (const q of [0, 1, 2]) {
    update(q)
    assert.equal(effect.visible, true)
    assert.equal(u.surge.value, 1)
    assert.ok(lamp.color.r > normal.r)
    assert.equal(effect.geometry.instanceCount, [22, 42, 70][q])
  }
  update(2, true)
  assert.equal(effect.geometry.instanceCount, 6)
  p.odT = 0
  update()
  assert.equal(effect.visible, false)
  assert.ok(lamp.color.equals(normal))
  p.manual++
  update()
  assert.ok(effect.visible)
  for (let j = 0; j < 60; j++) update()
  assert.equal(effect.visible, false)
  if (p.type === 1) {
    p.force = 'detached'
    update()
    assert.ok(effect.visible)
    p.force = 'attached'
    p.charging = true
    p.charge = 0.1
    update()
    const weak = u.power.value
    assert.equal(u.intake.value, 1)
    p.charge = 1
    update()
    assert.ok(u.power.value > weak)
    p.charging = false
    p.lance19 = {}
    update()
    assert.equal(u.intake.value, 0)
    assert.ok(effect.visible)
    p.lance19 = null
  } else if (p.type === 2) {
    p.cloak = 1.8
    update()
    assert.ok(effect.visible)
    p.cloak = 0
  }
  update()
  assert.equal(effect.visible, false)
  assert.equal(ship.children.length, 2)
  assert.ok(lamp.color.equals(normal))
}
console.log(
  'PASS hangar 500×, unchanged combat and reduced motion, 9 airframes, OD, skills, quality and recovery',
)
