// Probe the actual jaw matrices and light buffer. No scene rendering or
// stage-specific mock of the gate animation is needed.
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { slipstream36 } from '../src/slipstream36.js'
import { portals36, portals37, transit36 } from '../src/transit36.js'

const scene = new Group()
const draw = slipstream36(scene, new PerspectiveCamera())
const gate = scene.children.find((m) => m.children.some((c) => c.material?.uniforms?.cylinders39))
const hull = gate.children[0].children[0]
const rings = hull.children.filter((m) => m.isInstancedMesh)
const wash = gate.children.find((m) => m.renderOrder === 125)
assert.ok(rings.length)
const u = wash.material.uniforms
const route = { yaw: 0.12, rise: -0.17, bank: 0.13 }
let frames = 0
const sequences = new Set()
function sample(stage, timer, quality = 2, calm = false) {
  const g = { stage, timer, phase: 'run', spawnTime: 360 }
  const j = transit36(g)
  draw(j, route, calm, quality)
  assert.ok(gate.visible)
  frames++
  return u.cylinders39.value
}
for (const [leg, windows] of [portals36, portals37].entries()) {
  for (const [stage, pair] of windows.entries()) {
    for (const [arrival, time] of pair.entries()) {
      const previous = Array(28).fill(0)
      const order = []
      // Test at 60 Hz from first current through lock. Later frames no longer
      // need the gate matrices when the camera passes the last piston.
      for (let frame = -360; frame <= 0; frame++) {
        const lighting = sample(stage, time + frame / 60)
        for (let i = 0; i < 28; i++) {
          const lamp = lighting[i * 2]
          if (lamp >= 0.5 && previous[i] < 0.5) order.push(i)
          assert.ok(lamp >= previous[i] && lamp <= 1)
          previous[i] = lamp
          for (const mesh of rings) {
            const a = mesh.instanceMatrix.array,
              k = i * 16
            const offset = Math.hypot(a[k + 12], a[k + 13])
            assert.ok(offset < 1.7 && Math.abs(offset - lighting[2 * i + 1] * 20) < 0.00011)
            assert.ok(Math.abs(a[k + 14] + 0.6 * offset) < 0.00001)
          }
        }
        if (frame === -216) assert.ok(previous.includes(1) && previous.includes(0))
      }
      assert.equal(order.length, 28)
      if (!arrival && !leg) sequences.add(order.join())
      sample(stage, time + 0.4)
      assert.equal(u.recoil39.value.w > 0.9, !!arrival)
      sample(stage, time + 2.6)
      assert.equal(wash.visible, false)
      for (const [quality, quiet] of [
        [1, false],
        [0, false],
        [2, true],
      ]) {
        sample(stage, time + 0.6, quality, quiet)
        if (quiet || !quality) {
          assert.equal(u.recoil39.value.z, 0)
          assert.equal(u.recoil39.value.w, 0)
        }
        const buffer = sample(stage, time - 3.2, quality, quiet)
        if (quiet || !quality) assert.ok(buffer.every((v, i) => i % 2 === 0 || v === 0))
        if (quiet) assert.ok(buffer.every((v, i) => i % 2 || v === buffer[0]))
      }
    }
  }
}
assert.equal(sequences.size, 5)
console.log(
  'PASS 20 crossings, 5 ignition patterns, 28 coupled pistons, low and reduced motion, ' +
    frames +
    ' samples.',
)
