// Verify the actual draw stream, including the salvo which un-fires. Run
// without camera curvature here to compare the local course at equal ages.
// fleet42.mjs separately exercises course bending, late turns and framing.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { meridian } from '../src/meridian22.js'
import { DirectionalLight, Group } from 'three'
import { theatre37 } from '../src/theatre37.js'
import { local43, reprise43 } from '../src/reprise43.js'
import { transit36, incident37, spectacle39, epoch40 } from '../src/transit36.js'
import { at41, duration41 } from '../src/witness41.js'

globalThis.ASSETS = {
  ark26: 'data:application/octet-stream;base64,' + fs.readFileSync('art/ark26.bin').toString('base64'),
}
const scene = new Group(),
  paint = theatre37(scene),
  root = scene.children[0]
const ghost = 'reprise43/afterimage'
const game = (stage, timer) => ({ stage, timer, spawnTime: 360, phase: 'run' })
let samples = 0,
  checks = 0,
  stops = 0,
  contacts = 0
function near(x, y, epsilon = 1e-5) {
  assert.ok(Math.abs(x - y) < epsilon, `${x} should be near ${y}`)
}
function draw(stage, timer, quality = 2, calm = false) {
  const g = game(stage, timer)
  paint(transit36(g), g, calm, quality)
  if (calm || quality === 0) {
    assert.equal(root.visible, false)
    return
  }
  assert.ok(root.visible)
  const stream = new Map()
  for (const mesh of root.children) {
    if (!mesh.visible) continue
    assert.ok(mesh.count > 0 && mesh.count <= mesh.instanceMatrix.count)
    const data = mesh.instanceMatrix.array.slice(0, 16 * mesh.count)
    assert.ok(data.every(Number.isFinite))
    stream.set(mesh, data)
  }
  return stream
}
function match(a, b, offset = 0) {
  assert.ok(b && b.length >= a.length + offset)
  for (let i = 0; i < a.length; i++) near(a[i], b[i + offset], 0.00018)
  checks += a.length / 16
}
for (const [stage, start, victim] of [
  [3, 144.83, 'toroid'],
  [4, 28.44, 'ark'],
]) {
  const cut = reprise43(game(stage, start + 1))
  near(cut.start, start)
  near(cut.second - cut.first, 6)
  assert.equal(cut.side, stage === 3 ? 1 : -1)
  assert.ok(cut.end < at41[stage] || cut.start > at41[stage] + duration41)
  for (const skip of [
    { entry: 1 },
    { boss: {} },
    { witness41: {} },
    { lesson: 1 },
    { opts: { practice: true } },
    { opts: { mode: 1 } },
    { phase: 'menu' },
  ]) {
    assert.equal(reprise43({ ...game(stage, cut.rewind), ...skip }), null)
  }
  assert.equal(reprise43(game(stage, cut.end)), null)
  assert.equal(reprise43(game(stage, cut.start - 0.01)), null)
  let previous = -1,
    pause = false,
    locks = 0
  for (let n = 1; n < 17 * 120; n++) {
    const timer = start + n / 120,
      g = game(stage, timer),
      j = transit36(g)
    assert.ok(!j.active && !epoch40(g) && !spectacle39(g))
    assert.ok(incident37(j, g))
    const r = reprise43(g)
    assert.ok(r && r.strength >= 0 && r.strength <= 1)
    // No visual discontinuities at the start or the release of a lock.
    if (previous >= 0) {
      const delta = r.local - previous
      assert.ok(Math.abs(delta) < 0.039)
      if (r.reversing && timer > cut.rewind + 1 / 120) {
        assert.ok(delta <= 1e-8)
        if (!pause && Math.abs(delta) < 1e-8) locks++
        pause = Math.abs(delta) < 1e-8
      }
      if (previous < 6.68 && r.local >= 6.68) contacts++
    }
    previous = r.local
    samples++
  }
  assert.equal(locks, stage === 3 ? 0 : 2)
  stops += locks
  for (const quality of [1, 2]) {
    draw(stage, cut.rewind, 0)
    draw(stage, cut.rewind, quality, true)
    for (const elapsed of [0, 0.47, 1.18]) {
      const first = draw(stage, cut.first + elapsed, quality)
      const second = draw(stage, cut.second + elapsed, quality)
      for (const [m, a] of first) match(a, second.get(m))
    }
    for (const fraction of [0.18, 0.22, 0.39, 0.46, 0.52, 0.57, 0.72, 0.9]) {
      const time = cut.rewind + fraction * (cut.resume - cut.rewind)
      const local = local43(cut, time)
      const reverse = draw(stage, time, quality)
      const original = draw(stage, start + local, quality)
      // The original matrices of all weapons, debris and intact ships
      // precede the extra signal streaks in each batch.
      for (const [m, a] of original) if (m.name !== ghost) match(a, reverse.get(m))
      const echo = [...reverse.keys()].find((m) => m.name === ghost)
      assert.equal(!!echo, quality === 2)
      if (echo) {
        const hull = [...original.keys()].find((m) => m.name === 'fleet41/' + victim)
        assert.equal(echo.geometry, hull.geometry)
        const count = stage === 3 ? 1 : 3
        const layer = reverse.get(echo)
        assert.equal(layer.length, 16 * (count + 1))
        for (const i of [1, 2]) {
          const lag = local43(cut, time - i * (stage === 3 ? 0.105 : 0.21))
          const geometry = draw(stage, start + lag, quality).get(hull)
          match(geometry.subarray(0, 16 * (i === 1 ? count : 1)), layer, i === 1 ? 0 : 16 * count)
        }
      }
      // Arbitrary jumps and changing quality cannot leave a stale exposure.
      draw(stage, cut.second, 1)
      const restored = draw(stage, time, quality)
      assert.equal(restored.size, reverse.size)
      for (const [m, a] of reverse) assert.deepEqual(a, restored.get(m))
    }
  }
}
// The two decorative shutters must stay gone until their entire
// scheduled pass has elapsed. Verify another stage still sees its shutter.
globalThis.ASSETS.meridian22 =
  'data:application/octet-stream;base64,' + fs.readFileSync('art/meridian22.bin').toString('base64')
const host = new Group(),
  shutter = meridian(host),
  lamp = new DirectionalLight()
for (const [stage, epoch] of [
  [3, 160],
  [4, 45],
]) {
  for (let d = -9; d < 1; d += 0.025)
    for (const index of [0, stage]) {
      shutter(game(index, epoch + d), { active: true, yaw: 0, rise: 0, bank: 0 }, { quality: 1 }, lamp)
      assert.equal(host.children[0].visible, index === 0)
    }
}
assert.equal(contacts, 4)
assert.equal(stops, 2)
assert.ok(checks > 1000)
console.log('PASS fleet43', { samples, contacts, stops, matrices: checks })
