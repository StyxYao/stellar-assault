import assert from 'node:assert/strict'
import { Group } from 'three'
import { peaks40, epoch40, incident37, transit36 } from '../src/transit36.js'
import { theatre37 } from '../src/theatre37.js'
import { setRoute33 } from '../src/corridor33.js'

const world = new Group()
const render = theatre37(world)
const node = world.children[0]
let samples = 0
function frame(g, quality = 2, calm = false) {
  const j = transit36(g)
  assert.equal(j.active, false)
  assert.equal(incident37(j, g), null)
  render(j, g, calm, quality)
  if (!node.visible) return null
  return node.children
    .filter((m) => m.visible)
    .map((m) => {
      assert(m.count > 0 && m.count <= m.instanceMatrix.count)
      const matrix = m.instanceMatrix.array.slice(0, m.count * 16)
      for (let i = 14; i < matrix.length; i += 16) assert(matrix[i] <= -8)
      return [matrix, m.instanceColor?.array.slice(0, m.count * 3)]
    })
}
for (const [leg, peaks] of peaks40.entries())
  for (const [stage, time] of peaks.entries()) {
    const g = { stage, timer: time, phase: 'run', spawnTime: 360 }
    const at = (t) => Object.assign(g, { timer: time + t })
    const c = epoch40(g)
    assert.equal(c.leg, leg)
    assert.equal(c.age, 0)
    assert.equal(c.side, (stage + leg) % 2 ? -1 : 1)
    assert.equal(c.fade, 1)
    for (const muted of [
      { boss: {} },
      { opts: { practice: true } },
      { entry: 1 },
      { lesson: true },
      { orbit: true },
      { drill: 0 },
      { phase: 'rift' },
    ])
      assert.equal(epoch40({ ...g, ...muted }), null)
    setRoute33({ active: true, yaw: c.side * 0.25, rise: -0.16, bank: 0.11 })
    for (const quality of [1, 2]) {
      for (const t of [-7.01, 7.01]) assert.equal(frame(at(t), quality), null)
      for (const t of [-4.2, -1.53, -0.01, 0, 0.13, 0.64, 2.1, 3.53, 4.5, 6.93]) {
        const a = frame(at(t), quality)
        assert(a?.length)
        assert.equal(frame(at(t), 0), null)
        assert.equal(frame(at(t), 2, true), null)
        const b = frame(at(-t + 0.063), quality)
        assert.notDeepEqual(b, a)
        assert.deepEqual(frame(at(t), quality), a)
        samples++
      }
    }
  }
console.log('PASS', samples, 'direct seek and rejoin comparisons across 15 events')

import { DirectionalLight } from 'three'
import { bounce39 } from '../src/bounce39.js'
import { impact38 } from '../src/passage36.js'
const back = new DirectionalLight(0xb6daff, 2.9)
function read(g, quality = 2, calm = false) {
  back.position.set(-5, 2, -7)
  back.color.set(0xb6daff)
  back.intensity = 2.9
  world.environmentIntensity = 0.37
  bounce39(g, transit36(g), { quality, calm }, back, world)
  return [back.intensity, world.environmentIntensity, ...back.position, ...back.color]
}
let lights = 0
for (const [leg, peaks] of peaks40.entries())
  for (const [stage, time] of peaks.entries()) {
    const g = { stage, timer: time, phase: 'run', spawnTime: 360 }
    const neutral = read(null)
    const peak = read(g)
    assert(peak[0] > 6.2 && peak[1] > 0.43)
    assert.equal(Math.sign(peak[2]), (stage + leg) % 2 ? -1 : 1)
    assert.equal(impact38(transit36(g), g)?.side, epoch40(g).side)
    assert.equal(impact38(transit36(g), { ...g, timer: time + 0.17 }), undefined)
    for (const base of [time]) {
      for (let tick = -420; tick <= 420; tick++) {
        g.timer = base + tick / 60
        const l = read(g)
        assert(l.every(Number.isFinite))
        assert(l[0] <= 8 && l[1] < 0.49)
        assert.deepEqual(read(g, 0), neutral)
        assert.deepEqual(read(g, 2, true), neutral)
        lights++
      }
    }
    for (const aspect of [0.46, 0.56, 1.33, 1.78]) {
      g.timer = time
      render(transit36(g), g, false, 2, aspect)
      assert.equal(node.scale.x, node.scale.y)
      assert.equal(node.scale.x, node.scale.z)
      assert(node.scale.x >= 0.47 && node.scale.x <= 1)
      g.timer = 34
      render(transit36(g), g, false, 2, aspect)
      assert.equal(node.position.length(), 0)
      assert.equal(node.scale.x, 1)
    }
  }
console.log('PASS', lights, 'light samples plus 60 responsive and reset checks')
