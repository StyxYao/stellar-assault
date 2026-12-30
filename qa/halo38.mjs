// Exercise live and outgoing surfaces across the same state changes that
// happen on two separate clients. No WebGL context or audio device required.
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { haloPair38 } from '../src/corona38.js'
import { gap } from '../src/encounters.js'
import { gateStatus } from '../src/cues30.js'
import { passage36, impact38 } from '../src/passage36.js'
import { transit36, portals36, portals37 } from '../src/transit36.js'

const world = new Scene()
const paint = haloPair38(world)
const surfaces = [...world.children]
const uni = (i, k) => surfaces[i].material.uniforms[k].value
const visible = () => world.children.map((x) => Number(x.visible)).join('')
const opts = { quality: 2, calm: false }
const game = {
  phase: 'run',
  timer: 375,
  team: [-1, 1].map((side, slot) => ({ slot, hp: 2, z: 0, ...gap(0, side) })),
  boss: { id: 42, crystal: true, hp: 500, fire: 1.1, volley: 0, windows: [] },
}
paint(game, opts)
assert.equal(visible(), '1100')
assert.equal(surfaces[0].geometry, surfaces[3].geometry)
const pts = game.team.map((p) => gap(0, p.slot ? 1 : -1))
for (let i = 0; i < 2; i++) {
  const m = surfaces[i]
  assert.ok(Math.abs(m.scale.x / 4.24 - 1.12) < 1e-6)
  assert.equal(m.position.x, pts[i].x)
  assert.equal(uni(i, 'incoming').x, i ? -1 : 1)
  assert.equal(m.material.depthWrite, false)
}
game.timer += 1.1
game.boss = structuredClone(game.boss)
game.boss.fire = 2.6
const window = { angle: 0, eta: 1.76, hold37: [0.19, 0], side37: [-1, 1], taken37: [] }
game.boss.windows = [window]
paint(game, opts)
assert.equal(uni(0, 'hold'), 0.5)
assert.equal(uni(0, 'reveal'), 1)
assert.equal(uni(1, 'hold'), 0)
game.timer += 0.19
game.team[0].resonance37 = { side: -1, at: game.timer }
window.taken37[0] = -1
paint(game, opts)
assert.equal(uni(0, 'pulse'), 1)
assert.equal(uni(1, 'pulse'), 0)
assert.equal(uni(0, 'consumed'), 0)
assert.equal(gateStatus(game.team, null, pts, window), 'P1 已超频   /   P2 已入环')
window.taken37[1] = 1
game.team[1].resonance37 = { side: 1, at: game.timer }
paint(game, opts)
game.timer += 0.5
paint(game, { calm: true, quality: 0 })
assert.equal(uni(1, 'consumed'), 1)
assert.equal(uni(1, 'lite'), 1)
assert.equal(uni(0, 'calm'), 1)
assert.equal(gateStatus(game.team, 1, pts, window), 'P2 已护体')
game.boss.windows = []
game.boss.fire = 0.7
game.boss.volley = 1
paint(game, opts)
assert.equal(visible(), '1111')
assert.equal(uni(0, 'consumed'), 0)
game.timer += 0.2
paint(game, opts)
assert.ok(uni(3, 'departure') > 0.5)
game.timer += 0.2
paint(game, opts)
assert.equal(visible(), '1100')
for (let j = 0; j < 1000; j++) {
  game.timer += 0.02
  game.boss.volley = Math.floor(j / 70)
  paint(game, opts)
}
assert.deepEqual(
  world.children.map((x) => x.uuid),
  surfaces.map((x) => x.uuid),
)
game.timer = 1
paint(game, opts)
assert.equal(visible(), '1100')
paint({ ...game, phase: 'rift' }, opts)
assert.equal(visible(), '0000')
paint(null, opts)
assert.equal(visible(), '0000')

let starts = 0
const mock = () => ({
  connect() {},
  frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
  pan: {},
  playbackRate: {},
  gain: {},
  start() {
    starts++
  },
})
const ctx = {
  createBiquadFilter: mock,
  createGain: mock,
  createBufferSource: mock,
  createStereoPanner: mock,
}
for (let stage = 0; stage < 5; stage++) {
  for (const [leg, times] of [portals36, portals37].entries()) {
    const scene = { phase: 'run', stage, spawnTime: 360, timer: times[stage][0] + 6.72 }
    const hit = impact38(transit36(scene), scene)
    assert.equal(hit.heavy, stage === 3)
    assert.equal(hit.side, (stage + 5 * leg) % 2 ? 1 : -1)
    const bus = { clips: { plate1: {}, body30: {} } }
    const before = starts
    passage36(ctx, bus, scene, 1, 0, false)
    assert.equal(starts, before)
    for (let i = 0; i < 15; i++) {
      passage36(ctx, bus, scene, 1, i / 120)
      scene.timer += 1 / 120
    }
    assert.equal(starts, before + 2)
    scene.timer += 1
    assert.equal(impact38(transit36(scene), scene), undefined)
  }
}
console.log('Halo pairs, dwell, acquisition, pause, snapshots, overlap, 1000 frames and 10 spatial cues OK')
