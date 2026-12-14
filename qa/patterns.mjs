import assert from 'node:assert/strict'
import { Flight, approach } from '../src/sim.js'
import { cast, beamPoint, distance, pose } from '../src/encounters.js'
import { assault } from '../src/sortie.js'
for (let stage = 0; stage < 5; stage++) {
  const g = new Flight({ stage, codes: [0], cinema: false })
  g.spawnBoss()
  g.boss.z = 44
  const p = g.team[0]
  cast(g, g.boss, p)
  const rays = g.beams.filter((o) => o.type === 5),
    bombs = g.beams.filter((o) => o.type === 6)
  console.log(stage + 1, rays.length, bombs.length)
  assert.equal(rays.length, [2, 2, 0, 4, 1][stage])
  assert.equal(bombs.length, [0, 0, 5, 0, 3][stage])
  for (const o of rays) {
    for (const depth of [0, 3, 6, 9])
      for (const t of [0, -0.13, -0.44]) {
        const q = beamPoint(o, depth, t)
        assert(distance(o, { ...q, z: depth }, t) < 0)
        assert(distance(o, { ...q, x: q.x + o.r + 0.05, z: depth }, t) > 0)
      }
  }
  for (const o of bombs) {
    const q = pose(o, 0)
    assert(distance(o, q, 0) < 0)
    assert(distance(o, { ...q, z: 9 }, 0) > 0)
  }
}
for (const typeId of [7, 10, 11, 12, 13]) {
  const g = new Flight({ stage: 2, codes: [0] })
  const a = { id: 7921, z: 37, x: 2, y: 1, side: 1, rounds: 0, typeId }
  assault(g, a, g.team[0])
  if (typeId === 11 || typeId === 12) assert.equal(g.beams[0].type, typeId === 11 ? 5 : 6)
  else if (typeId === 10) assert.equal(new Set(g.shots.map((o) => o.vz)).size, 4)
  else {
    const s = g.shots[0]
    assert(s.bend)
    const p = { ...g.team[0], z: 3, depth: 3 }
    const hit = approach(p, s)
    for (let i = 0; i < 120; i++) g.step(hit.t / 120)
    assert(Math.hypot(s.x - hit.x, s.y - hit.y) < 0.001)
  }
}
console.log('PASS five specials, hostile casting, depth tests and curved intercepts')
