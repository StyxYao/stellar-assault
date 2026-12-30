import { PerspectiveCamera, Vector3 } from 'three'
import assert from 'node:assert/strict'
const { chase, resetRig } = await import(process.argv[2] || '../src/chase.js')
const cam = new PerspectiveCamera(),
  pt = new Vector3()
const g = { stage: 4, phase: 'run', beyond: true, boss: { crystal: true }, timer: 375 }
const pilot = (x, y, z) => ({ hp: 3, x, y, z, vx: 0, roll: 0 })
let misses = 0,
  all = 0,
  ships = 0,
  clipped = 0,
  stamp
for (const coop of [false, true]) {
  for (let view = 0; view < 4; view++) {
    const hi = [0, 0, 0, 0, 0, 0]
    for (const aspect of [0.46, 0.63, 0.75, 1, 1.15, 1.33, 1.56, 1.778, 2.2]) {
      cam.aspect = aspect
      for (const x of [-7.6, 0, 7.6])
        for (const y of [-3.7, 0, 3.7])
          for (const z of [0, 4, 9]) {
            g.team = [pilot(x, y, z)]
            if (coop) g.team.push(pilot(-x, -y, 9 - z))
            resetRig()
            chase(cam, g, 1 / 60, { view, shake: false }, 0)
            cam.updateProjectionMatrix()
            cam.updateMatrixWorld()
            function check(x, y, z, k) {
              pt.set(x, y, z).project(cam)
              const ax = Math.abs(pt.x),
                ay = Math.abs(pt.y)
              if (ax > hi[k] || ay > hi[k + 1]) stamp = [aspect, x, y, z]
              hi[k] = Math.max(hi[k], ax)
              hi[k + 1] = Math.max(hi[k + 1], ay)
              if (k === 0) {
                all++
                if (Math.max(ax, ay) >= 1) misses++
              }
              if (k === 2 && Math.max(ax, ay) >= 1) clipped++
              if (k === 4 && Math.max(ax, ay) >= 1) ships++
            }
            for (let j = 0; j < 8; j++) {
              const a = (j * Math.PI) / 4,
                px = 5.7 * Math.cos(a),
                py = 3.4 * Math.sin(a)
              check(px, py, 0, 0)
              for (let n = 0; n < 8; n++)
                check(
                  px + 1.12 * Math.cos((n * Math.PI) / 4),
                  py + 1.12 * Math.sin((n * Math.PI) / 4),
                  0,
                  2,
                )
            }
            for (const p of g.team) check(p.x * (1 + 0.023 * p.z), p.y * (1 + 0.023 * p.z), -p.z, 4)
          }
    }
    console.log(coop ? 'duo' : 'solo', view, hi.map((x) => x.toFixed(3)).join(' '), stamp[0])
  }
}
console.log({ all, misses, clipped, ships })
if (!process.argv[2]) assert.equal(misses + ships + clipped, 0)
