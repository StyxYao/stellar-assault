import assert from 'node:assert/strict'
import { Flight, targets, flightPoint, flightAxis, scaleAt } from '../src/sim.js'
import { magnetRange } from '../src/pickup.js'

const dt = 1 / 60
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, x + ' != ' + y)
function rig(code, weapon, stage = 0, time = 14) {
  const g = new Flight({ codes: [code], stage, cinema: false })
  Object.assign(g, { entry: 0, timer: time, nextWave: Infinity })
  const p = g.team[0]
  Object.assign(p, { weapon, level: 5, x: 1, y: -0.25, z: 4, depth: 4 })
  const add = (x, y, z, r = 0.5) => {
    const a = g.uidFor({ x, y, z, r, hp: 500, max: 500, dummy: true, t: 0 })
    g.actors.push(a)
    return a
  }
  return { g, p, add }
}
// Aim through straight corridors, both turns, climbs and descents.
// The renderer uses YXZ Euler angles with local forward = -Z.
for (let stage = 0; stage < 5; stage++)
  for (const t of [0, 14, 44, 71, 135, 161, 280, 336]) {
    const { g, p, add } = rig(0, 2, stage, t)
    const end = flightPoint(g, p, 46),
      axis = flightAxis(g, p)
    const dx = (end.x * scaleAt(end.z) - p.x * scaleAt(p.z)) / (end.z - p.z)
    const dy = (end.y * scaleAt(end.z) - p.y * scaleAt(p.z)) / (end.z - p.z)
    near(dx, -Math.tan(axis.yaw))
    near(dy, Math.tan(axis.pitch) / Math.cos(axis.yaw))
    const victim = add(end.x + 0.24, end.y, 46)
    g.laserFire(p, dt)
    const main = p.beam.segments.at(-1)
    assert.equal(main.targetId, victim.id)
    near(main.tx, end.x)
    near(main.ty, end.y)
    assert.ok(victim.hp < 500)
    // A released bullet cannot steer with a later turn or a moving enemy.
    g.actors = []
    const round = g.launchRound(p, { x: p.x, y: p.y, z: p.z + 1, vx: 0, vy: 0, vz: 60, weapon: 0 })
    g.shots = [round]
    p.fire = 20
    p.weapon = 0
    g.timer = 0
    for (let i = 0; i < 41; i++) g.step(dt)
    near(round.x, end.x)
    near(round.y, end.y)
    near(round.z, end.z)
  }
for (const code of [0, 1, 2, 3, 4, 5, 6, 7, 8])
  for (const mode of [0, 1, 2])
    for (const od of [false, true]) {
      function launch(occupied) {
        const { g, p, add } = rig(code, mode)
        // Just beyond the 3° radial cone, though each component is below 3°.
        if (occupied) add(p.x + 1.6, p.y + 1.6, 46)
        assert.deepEqual(targets(g, p), [])
        p.odT = od ? 4 : 0
        if (p.type === 1) {
          p.charge = 1
          g.aegisRelease(p)
          if (!mode) g.aegisFireNBurst(p)
        } else g.updatePilot(p, {}, dt)
        const beam = p.beam?.segments.at(-1) || p.lance19
        if (mode === 2) {
          if (!occupied) assert.equal(beam.tz, od && p.type !== 2 ? 220 : 165)
          return
        }
        const rounds = g.shots.filter((o) => !o.clone)
        assert.ok(rounds.length > 0)
        assert.ok(rounds.every((o) => !o.target))
        return rounds.map((o) => [o.x, o.y, o.z, o.vx, o.vy, o.vz, o.turnX, o.turnY])
      }
      assert.deepEqual(launch(true), launch(false))
    }
{
  const { g, p, add } = rig(6, 2, 0, 0)
  const wrong = add(p.x + 1.38, p.y, 31, 0.2)
  g.laserFire(p, dt)
  assert.equal(wrong.hp, 500)
  assert.equal(p.beam.segments[0].tz, 165)
  for (const od of [false, true]) {
    const c = { ...p, od, id: 95 }
    g.fireClone(p, c)
    assert.equal(c.beam.tz, od ? 220 : 165)
    assert.equal(wrong.hp, 500)
  }
  const ammo = { kind: 'missile' }
  assert.ok(magnetRange(p, ammo) > 0 && magnetRange(p, ammo) < magnetRange(p, { kind: 'power' }))
  assert.equal(magnetRange({ ...p, weaponLock: true }, ammo), 0)
}
console.log('PASS 40 flight axes and frozen volleys, 54 non-missile firing modes, beam range and pickup lock')
