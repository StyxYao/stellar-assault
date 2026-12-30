import { rollSignal } from '../src/guide27.js'
import { Flight, dist } from '../src/sim.js'
import assert from 'node:assert/strict'
export function ai(g, p) {
  const a = g.actors.filter((a) => a.z > 4).sort((a, b) => a.z - b.z)[0]
  const hazard = g.shots.find(
    (o) =>
      o.hostile &&
      o.z > 0 &&
      o.z < 7 &&
      Math.hypot(o.x - (o.vx * o.z) / o.vz - p.x, o.y - (o.vy * o.z) / o.vz - p.y) < 1,
  )
  let tx = a?.x ?? Math.sin(g.timer) * 3,
    ty = a?.y ?? 0
  for (let b of g.beams)
    if (b.t < 0.62) {
      if (b.axis) ty = b.y > 0 ? b.y - 2 : b.y + 2
      else tx = b.x > 0 ? b.x - 2 : b.x + 2
    }
  const wantBomb = p.bombs > 0 && !!a && (!!g.boss || g.actors.length >= 4 || !!hazard)
  return {
    tx,
    ty,
    bomb: wantBomb && g.timer % 2.2 < 0.05,
    charge: p.type === 1 && !!a && g.timer % 1.3 < 0.05,
    // React to the same perfect-dodge cue the player sees, including beam forecasts.
    roll: rollSignal(g, p)?.state === 'now',
  }
}
function run(code, mode, duo = false) {
  let g = new Flight({ codes: duo ? [code, (code + 3) % 9] : [code], mode })
  for (let i = 0; i < 60 * 3200; i++) {
    g.step(
      1 / 60,
      g.team.map((p) => ai(g, p)),
    )
    if (g.phase === 'clear') g.next(g.stage % 3)
    if (g.phase === 'lost' || g.phase === 'won') break
  }
  return [g.phase, g.stage + 1, g.kills, g.score, Math.round(g.time), g.damage]
}
for (let i = 0; i < 9; i++) {
  let a = run(i, 0),
    b = run(i, 1)
  console.log(i, a, b)
  assert.equal(a[0], 'won')
  assert.equal(b[0], 'won')
}
console.log('coop', run(1, 0, true))
const g = new Flight({ codes: [0] })
g.team[0].spare37 = false; g.team[0].hp = 1
g.team[0].grace = 0
g.hurt(g.team[0])
assert.equal(g.phase, 'lost')
g.retry()
assert.equal(g.team[0].hp, 5)
assert.deepEqual(run(1, 0), run(1, 0))
