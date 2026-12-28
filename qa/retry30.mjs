import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { furyCast, furyCycle, furyName, furyOrder } from '../src/fury29.js'
import { buildHerald, herald } from '../src/herald29.js'
import { Object3D } from 'three'

const model = buildHerald(),
  reference = buildHerald(),
  hull = new Object3D()
const dt = 1 / 60
const shape = ({ type, x, y, r, angle, total, sweep }) => [type, x, y, r, angle, total, sweep]
let casts = 0
for (let stage = 0; stage < 5; stage++) {
  const lines = new Set([0, 1, 2].map((i) => furyOrder(stage, i)))
  assert.equal(lines.size, 3)
  for (const [mode, practice, codes] of [
    [0, false, [0]],
    [1, false, [0, 5]],
    [1, true, [8]],
  ]) {
    const warnings = []
    const g = new Flight({ stage, codes, mode, practice, cinema: true }, (k, o) => {
      if (k === 'warning') warnings.push(o.text)
    })
    if (!mode) g.saveRally()
    // Retry before release, after a fast two-cast fight, on a second death
    // before the new opener, after one move, then after a complete deck.
    for (const [opening, count] of [
      [0, 0],
      [0, 2],
      [2, 0],
      [2, 1],
      [0, 3],
      [1, 2],
    ]) {
      g.spawnBoss()
      const b = g.boss
      g.skipBeat()
      Object.assign(b, { t: 8, z: 44, deployed: true, guard: 0 })
      g.hit(b, b.max * 0.51)
      assert.equal(furyCycle(b), opening)
      if (!practice) assert(g.shift25 > 0)
      g.skipBeat()
      for (const p of g.team) p.grace = p.fire = 100
      let prior = 0
      for (let j = 0; j < 900; j++) {
        const attack = opening + prior
        if (!count && b.beam < 0.2) break
        g.step(
          dt,
          g.team.map((p, i) => ({ tx: i ? 4 : -4, ty: i ? 1 : -1 })),
        )
        if (b.beam < 0.05 || b.fury29 > prior) {
          const remote = JSON.parse(JSON.stringify(b))
          const release = b.fury29 > prior
          assert.equal(furyCycle(remote), attack + Number(release))
          herald(model, hull, remote, stage, false)
          herald(reference, hull, { ...remote, opening30: 0, fury29: attack + Number(release) }, stage, false)
          assert(model.visible)
          assert.deepEqual(model.instanceMatrix.array, reference.instanceMatrix.array)
        }
        if (b.fury29 === prior) continue
        assert(warnings.at(-1).startsWith(furyName(stage, attack)))
        const predicted = { opts: g.opts, traces: g.traces, beams: [], uidFor: (o) => o, event: () => {} }
        furyCast(predicted, b, g.team[prior % codes.length], stage, attack)
        assert.deepEqual(g.beams.map(shape), predicted.beams.map(shape))
        casts++
        if (++prior === count) break
      }
      assert.equal(b.fury29, count)
      g.phase = 'lost'
      g.retry()
      assert.equal(g.stage, stage)
      assert(!g.boss && !g.beams.length)
    }
    if (stage < 4) {
      g.next(0)
      assert.equal(g.nextFury30, 0)
    }
  }
}
assert.equal(casts, 120)
console.log(
  'PASS 90 phase entries, 120 casts, checkpoint, rally, co-op targeting, herald, practice and stage reset',
)
