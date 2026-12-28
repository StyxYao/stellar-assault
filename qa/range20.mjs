import { Flight } from '../src/sim.js'
import assert from 'node:assert/strict'
const campaign = new Flight({ codes: [0] })
campaign.toggleRangeTargets()
assert.ok(!campaign.rangeTargets)
for (let code = 0; code < 9; code++) {
  const g = new Flight({ codes: [code], practice: true, range: true, calm: true })
  const p = g.team[0]
  const advance = frames => { for (let i = 0; i < frames; i++) g.step(1/60) }
  advance(45)
  g.toggleRangeTargets()
  assert.equal(g.shots.length + g.drops.length, 0)
  p.level = 8
  p.weapon = 3
  advance(135)
  assert.equal(g.actors.filter(a => g.timer - a.lastHit <= 1).length, 11)
  g.swapPilot((p.type + 1) % 3)
  assert.deepEqual([p.level, p.weapon], [8, 3])
  p.weapon = 2
  g.resetRangeFire()
  g.gainOd(p, 1000)
  // AEGIS emits discrete 0.45 s lances. Check both their on and off frames.
  let visible = 0
  for (let i = 0; i < 90; i++) {
    advance(1)
    const live = !!(p.odLinks?.length > 1)
    if (p.type === 2) {
      assert.equal(live, false)
      assert.equal(p.beam.od, false)
      assert.equal(p.clones.filter(c => c.od).length, 5)
      visible++
    }
    if (p.type === 1) assert.equal(live, !!p.lance19)
    if (live) visible++
  }
  assert.ok(visible >= 72)
  if (p.type === 1) assert.ok(visible < 90)
  g.hit(g.actors[0], 1e6)
  assert.equal(g.actors.length, 11)
  assert.ok(g.actors.every(a => a.hp === a.max))
  assert.equal(g.score + g.kills, 0)
  g.toggleRangeTargets()
  assert.equal(g.actors.length, 0)
  advance(35)
  assert.ok(g.actors.length && !g.actors.some(a => a.dummy))
}
console.log('PASS range, all nine variants, 11 separate hits, OD relay and clean wave restart')
