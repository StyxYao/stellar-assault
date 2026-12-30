import assert from 'node:assert/strict'
import { Flight, assist36, targets } from '../src/sim.js'

const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, x + ' != ' + y)
const rad = Math.PI / 180
const slope = Math.tan(2.93 * rad)
const sx = -.6 * slope, sy = .8 * slope
const dt = 1 / 60
function rig(code = 0, weapon = 0, od = false, level = 8) {
  const g = new Flight({ codes: [code], cinema: false })
  Object.assign(g, { phase: 'run', entry: 0, nextWave: Infinity })
  const p = g.team[0]
  Object.assign(p, { weapon, level, odT: od ? 4 : 0, x: 1, y: -.25, z: 4, depth: 4 })
  const add = (dx = sx, dy = sy, dz = 48, props) => {
    const a = g.uidFor({ x: p.x + dx * dz, y: p.y + dy * dz, z: p.z + 1 + dz,
      hp: 9999, max: 9999, r: .12, t: 0, dummy: true, ...props })
    g.actors.push(a)
    return a
  }
  return { g, p, add }
}
function ray(b) {
  near((b.tx - b.x) / (b.tz - b.z), sx)
  near((b.ty - b.y) / (b.tz - b.z), sy)
}
function pattern(rounds, base) {
  assert.ok(rounds.length)
  assert.equal(rounds.length, base.length)
  rounds.forEach((s, i) => {
    const u = base[i]
    for (const key of ['x', 'y', 'z', 'vz', 'damage', 'r', 'wing']) assert.equal(s[key], u[key])
    near((s.vx - u.vx) / s.vz, sx)
    near((s.vy - u.vy) / s.vz, sy)
    assert.ok(!s.target)
    if (s.wing) { near(s.vx / s.vz, sx); near(s.vy / s.vz, sy) }
  })
}
// A circular cone in both axes, independent of enemy order and depth.
for (const angle of [.99, 1, 1.1, 2.99, 3, 3.0001, 3.1]) {
  const { g, p, add } = rig()
  const t = Math.tan(angle * rad)
  add(t * .6, -t * .8)
  const aim = assist36(g, p)
  if (angle > 3) assert.equal(aim, null)
  else { near(aim.x, .6 * t); near(aim.y, -.8 * t) }
}
{
  const { g, p, add } = rig()
  add(0, 0, -1)
  add(0, 0, 0)
  add(0, 0, 30, { hp: 0 })
  add(0, 0, 30, { fractal: true, guard: true })
  add(0, 0, 70, { big: true })
  add(0, 0, 110)
  assert.equal(assist36(g, p), null)
  add(.016, 0, 18)
  add(-.012, 0, 64)
  near(assist36(g, p).x, -.012)
  add(0, .012, 32)
  add(.012, 0, 32)
  for (let i = 0; i < 2; i++) {
    near(assist36(g, p).y, .012)
    g.actors.reverse()
  }
  add(0, 0, 21)
  assert.equal(assist36(g, p), null)
}
let count = 0
for (let code = 0; code < 9; code++)
  for (let level = 1; level <= 8; level++)
    for (const weapon of [0, 1, 2])
      for (const od of [false, true]) {
        function launch(assisted) {
          const { g, p, add } = rig(code, weapon, od, level)
          const enemy = assisted && add()
          assert.deepEqual(targets(g, p), [])
          if (p.type === 1) {
            p.charge = 1
            g.aegisRelease(p)
            if (!weapon) g.aegisFireNBurst(p)
          } else g.updatePilot(p, {}, dt)
          if (weapon === 2 && assisted) {
            for (const b of p.beam?.segments ?? [p.lance19]) ray(b)
            assert.ok(enemy.hp < enemy.max)
          }
          return g.shots.filter(s => !s.clone)
        }
        if (weapon === 2) launch(true)
        else pattern(launch(true), launch(false))
        count++
      }
for (const weapon of [0, 1, 2])
  for (const od of [false, true]) {
    function clone(assisted) {
      const { g, p, add } = rig(7, weapon)
      const c = { ...p, od, power: 4, id: 999, x: p.x + 3 }
      const a = assisted && add()
      if (a) a.x += 3
      g.fireClone(p, c)
      if (assisted && weapon === 2) { ray(c.beam); assert.ok(a.hp < a.max) }
      return g.shots
    }
    if (weapon === 2) clone(true)
    else pattern(clone(true), clone(false))
  }
{
  const { g, p, add } = rig(0, 2, true)
  const a = add()
  const b = add(.06, .05)
  g.laserFire(p, dt)
  const beam = p.beam.segments.at(-1)
  ray(beam)
  assert.equal(beam.targetId, a.id)
  assert.equal(p.odLinks[0].fromId, a.id)
  assert.ok(b.hp < b.max)
}
let damage
for (const hz of [30, 60, 120]) {
  const { g, p, add } = rig(0, 2)
  const a = add()
  for (let i = 0; i < hz * 4; i++) g.laserFire(p, 1 / hz)
  damage ??= a.max - a.hp
  near(damage, a.max - a.hp)
  assert.ok(damage > 0)
  const game = rig()
  const target = game.add()
  game.g.updatePilot(game.p, {}, 1 / hz)
  game.p.fire = 20
  const s = game.g.shots.find(o => !o.wing && o.x === game.p.x)
  const { x, y, z } = s
  target.x += 5
  for (let i = 0; i < hz / 3; i++) game.g.step(1 / hz)
  near(s.x, x + sx * (s.z - z))
  near(s.y, y + sy * (s.z - z))
  assert.ok(s.z > z + 20)
}
console.log('PASS 3° cone, ties and invalid targets,', count, 'salvos, 6 clone modes, OD fork, frozen shots and 4 s damage', damage.toFixed(3), 'at 30/60/120 Hz')
