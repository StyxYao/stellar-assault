import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { distance } from '../src/encounters.js'
import { radioTimes } from '../src/story.js'

function wave(stage, difficulty = 1, duo = false, index = 4, at = 18) {
  const notices = []
  const g = new Flight({ stage, codes: duo ? [0, 3] : [0], difficulty }, (key, o) => {
    if (key === 'warning') notices.push(o)
  })
  Object.assign(g, { timer: at, wave: index, nextWave: Infinity })
  g.addWave()
  // Hold fire to inspect a complete unbroken formation.
  for (const p of g.team) Object.assign(p, { fire: 100, grace: 100 })
  return { g, notices }
}
const dt = 1 / 60
const run = (g, frames, step = dt) => {
  for (let j = 0; j < frames; j++) g.step(step)
}
for (let s = 0; s < 5; s++) {
  for (const difficulty of [0, 1, 2])
    for (const duo of [false, true])
      for (const hz of [30, 60, 120]) {
        const { g, notices } = wave(s, difficulty, duo)
        assert.equal(g.actors.length, duo ? 6 : 4)
        assert.ok(g.actors.every((a) => a.raid === 4))
        run(g, hz * 1.7, 1 / hz)
        assert.equal(g.beams.length, 0)
        run(g, Math.ceil(hz * 0.2), 1 / hz)
        assert.equal(notices.length, 1)
        assert.equal(g.beams.length, [2, 2, 4, 4, 2][s])
        assert.equal(notices[0].laserCharge, s !== 2)
        const emitterIds = new Set(g.actors.slice(0, 2).map((a) => a.id))
        for (const b of g.beams) {
          assert.ok(b.minor && b.total >= 1.4 && b.t > 1.2 && emitterIds.has(b.source))
          assert.ok(b.origin.every(Number.isFinite))
        }
        // There must be an open lane for the whole sweep, not merely at onset.
        const opening = { x: g.team[0].x, y: s === 4 ? 2.4 : 0, z: 0 }
        for (const b of g.beams)
          for (let j = 0; j <= 20; j++) assert.ok(distance(b, opening, (-b.life * j) / 20) > 0.35)
        run(g, hz * 1.1, 1 / hz)
        assert.ok(g.shots.some((o) => o.hostile))
        run(g, hz * 5, 1 / hz)
        assert.equal(g.actors.length, 0)
        assert.equal(g.beams.length, 0)
        assert.ok(!g.shots.some((o) => o.hostile))
      }
  // A dead charging gun cannot fire. Released ordnance survives.
  const { g } = wave(s)
  run(g, 118)
  const lead = g.actors[0]
  const from = () => g.beams.filter((b) => b.source === lead.id)
  const mines = from().filter((b) => b.type === 6).length
  assert.ok(from().length)
  g.hit(lead, lead.hp)
  run(g, 1)
  assert.equal(from().length, mines)
  assert.ok(from().every((b) => b.type === 6))
  const silent = wave(s)
  run(silent.g, 60)
  for (const a of silent.g.actors.slice(0, 2)) silent.g.hit(a, a.hp)
  run(silent.g, 75)
  assert.equal(silent.notices.length, 0)
  assert.equal(silent.g.beams.length, 0)
  // No raids over an unskippable mini warning or a radio call.
  for (const at of [g.miniRun.schedule[0].at - 8, radioTimes(g)[1] - 2]) {
    assert.ok(!wave(s, 1, false, 4, at).g.actors.some((a) => a.raid))
  }
  for (const difficulty of [0, 1, 2])
    for (const rage of [false, true]) {
      const boss = new Flight({ stage: s, difficulty })
      boss.spawnBoss()
      const b = boss.boss
      Object.assign(b, { z: 44, x: 0, y: 0, rage })
      boss.attack(b)
      const shots = boss.shots
      assert.equal(shots.length, (rage ? [16, 18, 14, 16, 24] : [10, 12, 14, 12, 16])[s])
      assert.equal(new Set(shots.map((o) => o.x)).size, 2)
      assert.ok(shots.every((o) => o.hostile && o.vz < 0 && !o.bend))
      for (const o of shots) {
        const t = -o.z / o.vz
        assert.ok(t > 1.5)
        assert.ok(Math.hypot(o.x + t * o.vx, o.y + t * o.vy) > o.r + 0.89)
      }
      if (rage) assert.equal(b.enragedVolley, 0)
    }
}
const escort = wave(3, 1, false, 12, 58).g
assert.equal(escort.actors.filter((a) => a.hunter).length, 1)
assert.ok(!escort.actors.some((a) => a.raid))
console.log('PASS 90 raids, 5 cancellation paths, convoy and radio spacing, 30 boss barrages')
