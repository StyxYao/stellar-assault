// Validate isolated fighter centres, then the real instancing, controls and
// offscreen exits. The safety radius is for physical hulls, not effect quads.
import { fleet41 } from '../src/fleet41.js'
import { theatre37 } from '../src/theatre37.js'
import { transit36, incident37, portals36, portals37, peaks39, peaks40 } from '../src/transit36.js'
import { Group } from 'three'
import assert from 'node:assert/strict'
const hull = [{ name: 'escort' }],
  ark = [{ name: 'convoy' }]
const ships = [],
  classes = new Set(),
  formations = new Set()
let closest = Infinity,
  total = 0
const run = fleet41({
  batch: () => [{}],
  pose(m, x, y, z, w, h, d) {
    if (!Array.isArray(m)) return
    assert.ok(w >= 0.5 && h === w && d === w)
    const kind = m[0].name
    classes.add(kind)
    ships.push({ kind, x, y, z, w })
  },
  beam() {},
  flare() {},
  blast() {},
  colour() {},
})
for (const aspect of [390 / 844, 16 / 9])
  for (const high of [false, true])
    for (let stage = 0; stage < 5; stage++) {
      const g = { stage, timer: 0, phase: 'run', spawnTime: 360 }
      const base = stage * 0.61
      for (const [start, end] of [
        [26 + base, 43 + base],
        [143 + base, 160 + base],
        [334 + base, 351 + base],
        portals36[stage],
        portals37[stage],
      ]) {
        let reference
        for (let tick = 0; tick <= 30 * (end - start); tick++) {
          g.timer = start + tick / 30
          const j = transit36(g),
            cue = incident37(j, g)
          if (!cue?.fade) continue
          ships.length = 0
          run(cue, j, high, hull, ark, aspect)
          const act = Math.floor(cue.t / 11.8)
          const shape = ships.map(({ kind, w }) => [kind, w])
          if (!reference || reference.act !== act) reference = { shape, act }
          // The order and dimensions within a flyby must remain fixed even
          // during the exit, including the last truncated flyby in a portal.
          assert.deepEqual(shape, reference.shape)
          formations.add(ships.length)
          for (let i = 0; i < ships.length; i++) {
            const p = ships[i]
            assert.ok(p.z < -26)
            for (let k = 0; k < i; k++) {
              const q = ships[k]
              const d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)
              closest = Math.min(d, closest)
              assert.ok(d >= 8.99)
            }
          }
          total++
        }
      }
    }
assert.equal(classes.size, 5)
assert.ok(formations.size >= 6)
const scene = new Group()
const render = theatre37(scene)
const root = scene.children[0]
for (const [schedule, limit] of [
  [peaks39, 4.6],
  [peaks40, 7],
])
  for (const chapter of schedule)
    for (let stage = 0; stage < 5; stage++) {
      const g = { stage, phase: 'run', spawnTime: 360 }
      for (const age of [0, limit - 0.02, -limit + 0.02]) {
        g.timer = chapter[stage] + age
        render(transit36(g), g, false, 2, 16 / 9)
        assert.ok(root.visible)
        assert.ok(age === 0 ? root.position.length() === 0 : root.position.length() > 195)
      }
      render(transit36(g), g, true, 2, 16 / 9)
      assert.ok(!root.visible)
    }
console.log(
  'PASS',
  total,
  'fleet frames,',
  classes.size,
  'classes,',
  formations.size,
  'counts, minimum centre distance',
  closest.toFixed(2),
  'and 25 skyline exits',
)
