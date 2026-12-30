// Supplemental camera stress check. Oscillate within bounds at different
// frequencies to visit the corners at all depths and in both bank directions.
import { PerspectiveCamera, Vector3 } from 'three'
import { chase, resetRig } from '../src/chase.js'
import { gap } from '../src/encounters.js'
import assert from 'node:assert/strict'

const camera = new PerspectiveCamera(),
  pt = new Vector3()
const settings = { shake: true, view: 0 }
const g = { stage: 4, phase: 'run', beyond: true, boss: { crystal: true }, team: [] }
const dt = 1 / 60
for (const aspect of [390 / 844, 3 / 4, 4 / 3, 1.56, 16 / 9, 844 / 390]) {
  camera.aspect = aspect
  let off = 0,
    pilots = 0,
    samples = 0,
    peak = 0
  for (const count of [1, 2]) {
    g.team = Array.from({ length: count }, () => ({ hp: 4 }))
    resetRig()
    for (let frame = 0; frame < 60 * 90; frame++) {
      const t = frame * dt
      g.timer = 370 + t
      settings.view = (Math.floor(t / 2.87) + count) % 4
      const bank = Math.sin(t * 1.85)
      const roll = t % 1.65
      for (let j = 0; j < count; j++) {
        const p = g.team[j],
          s = j ? -1 : 1
        p.x = s * 7.6 * bank
        p.vx = s * 14.06 * Math.cos(t * 1.85)
        p.y = s * 3.7 * Math.sin(2.51 * t)
        p.z = 4.5 + 4.5 * Math.cos(1.21 * t + j)
        p.roll = roll < 0.41 ? 0.41 - roll : 0
      }
      chase(camera, g, dt, settings, Math.max(0, 1 - roll * 5) * 0.7)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      for (const s of [-1, 1]) {
        const { x, y } = gap((Math.floor(t / 2.64) * Math.PI) / 4, s)
        pt.set(x, y, 0).project(camera)
        const radius = Math.max(Math.abs(pt.x), Math.abs(pt.y))
        peak = Math.max(radius, peak)
        if (radius >= 1) off++
        samples++
      }
      for (const p of g.team) {
        pt.set(p.x * (1 + 0.023 * p.z), p.y * (1 + 0.023 * p.z), -p.z).project(camera)
        if (Math.max(Math.abs(pt.x), Math.abs(pt.y)) >= 1) pilots++
      }
    }
  }
  console.log({ aspect, samples, off, pilots, peak })
  assert.equal(pilots + off, 0)
}
