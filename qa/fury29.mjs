import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { distance, pose, tell } from '../src/encounters.js'
import { furyName, furyCast, furyFootprint } from '../src/fury29.js'

const titles = new Set()
let projections = 0
function checkFootprint(o, z) {
  const points = []
  const ctx = {
    save() {},
    restore() {},
    setLineDash() {},
    beginPath() {},
    closePath() {},
    fill() {},
    stroke() {},
    lineTo(x, y, z) {
      points.push({ x, y, z })
    },
  }
  const t = z / 23
  furyFootprint(ctx, (...v) => v, pose(o, t), o, '#ffaa77', 1, false)
  assert.equal(points.length, o.type === 3 ? 44 : 22)
  for (const point of points) {
    assert(Math.abs(point.z - z) < 1e-5)
    const gap = distance(o, point, t)
    // Storm collision extends vertically past its visible electrodes.
    if (o.type === 1) assert(gap <= 1e-5)
    else assert(Math.abs(gap) < 1e-5)
    projections++
  }
}
let tested = 0,
  simultaneous = 0
// Require a reachable pocket that survives the entire special without a roll.
// Bullet and pilot movement remain enabled in the full campaign test.
function reachable(p, beams) {
  for (let x = -7; x <= 7; x += 0.5)
    for (let y = -3.5; y <= 3.5; y += 0.5) {
      if (Math.hypot(p.x - x, p.y - y) > 5.5) continue
      const q = { x, y, z: 0 }
      if (
        beams.every((o) => {
          for (let j = 0; j <= 12; j++) if (distance(o, q, (-o.life * j) / 12) < 0.28) return false
          return true
        })
      )
        return true
    }
  return false
}
for (let stage = 0; stage < 5; stage++)
  for (const difficulty of [0, 1, 2]) {
    const events = []
    const g = new Flight({ stage, difficulty, codes: [0], cinema: true }, (k, o) => events.push([k, o]))
    g.spawnBoss()
    const b = g.boss,
      p = g.team[0]
    g.skipBeat()
    Object.assign(b, { t: 8, z: 44, beam: 5.8, fire: 2, deployed: true, guard: 0 })
    if (!stage) b.arrayMask = 0
    g.hit(b, b.max * 0.51)
    assert(b.rage && g.shift25)
    g.skipBeat()
    p.fire = p.grace = 100
    const dt = 1 / 60
    let wind = 0,
      casts = 0
    for (let frame = 0; frame < 60 * 16 && casts < 3; frame++) {
      g.step(dt)
      if (tell(b) > 0) wind++
      assert(b.z < 60 && b.z > 24)
      if (b.fury29 > casts) {
        const warning = events.filter(([k]) => k === 'warning').at(-1)[1]
        assert(warning.text.startsWith(furyName(stage, casts)))
        assert(wind >= 87)
        assert(g.beams.length && g.beams.every((o) => o.fury29 === stage + 1))
        if (!stage) assert(!g.beams.some((o) => o.type === 5))
        casts++
        wind = 0
      }
    }
    assert.equal(b.enragedVolley, 0)
    assert.equal(casts, 3)
    assert.equal(events.filter(([k]) => k === 'pulse').length, 3)
    for (let cycle = 0; cycle < 6; cycle++)
      for (const [x, y] of [
        [0, 0],
        [-7, -3.4],
        [7, -3.4],
        [7, 3.4],
        [-7, 3.4],
        [2, 1],
      ]) {
        Object.assign(p, { x, y })
        g.traces = [Array.from({ length: 8 }, (_, i) => ({ x: (x * i) / 8, y: (y * i) / 8 }))]
        g.beams = []
        const name = furyCast(g, b, p, stage, cycle)
        titles.add(name)
        assert(g.beams.length >= 2 && g.beams.length <= 7)
        for (const o of g.beams) {
          assert(o.t >= 1.1 && o.t <= 3.3)
          for (const t of [o.t, o.t / 2, 0, -o.life]) assert(Object.values(pose(o, t)).every(Number.isFinite))
          if (o.type === 5) assert.equal(o.source, b.id)
          if (o.type < 5) for (const z of [0, 4, 9]) checkFootprint(o, z)
        }
        assert(reachable(p, g.beams), name + ' at ' + [x, y])
        tested++
        // The second voice in chorus29 advances the move clock by one.
        for (let other = 0; other < 5; other++) {
          if (other === stage) continue
          g.beams = []
          const n = events.length
          furyCast(g, b, p, stage, cycle, true)
          furyCast(g, b, p, other, cycle + 1, true)
          assert.equal(events.length, n)
          assert(g.beams.length <= 6)
          assert(reachable(p, g.beams), name + ' + ' + furyName(other, cycle + 1) + ' at ' + [x, y])
          simultaneous++
        }
      }
  }
assert.equal(titles.size, 15)
console.log(
  'PASS 15 named moves, 45 timed phase-II launches, ' +
    tested +
    ' single and ' +
    simultaneous +
    ' paired escape checks, ' +
    projections +
    ' footprint points',
)
