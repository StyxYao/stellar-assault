// Independent inertial flight pocket. Local -Z is the nose. All targets live in a fixed 3-D frame.
import * as T from 'three'
import { FORCE_BREAK_TIME, FORCE_REGEN, FORCE_REGEN_DELAY, FORCE_SHIELD_COST, forceShieldMax } from './arsenal.js'
const { sin, cos, hypot } = Math,
  V = (...a) => new T.Vector3(...a),
  cap = (v, l, h) => Math.min(h, Math.max(l, v))
const direction = (a, b) => V(sin(a) * cos(b), sin(b), -cos(a) * cos(b))
export function distance3(a, b) {
  return a.distanceTo(b)
}
export function beginOrbit(g) {
  const p = g.team[0]
  p.hp = p.max
  g.orbit = {
    pos: V(0, 3, 75),
    yaw: 0,
    pitch: 0,
    turn: 0,
    lift: 0,
    speed: 16,
    mode: 0,
    collected: 0,
    lock: 0,
    lockTime: 0,
    bolts: [],
    pulse: 0,
    drive: 0,
    blink: 0,
    flash: 0,
    fx: [],
    trail: [],
    time: 0,
    best: 0,
    energy: 100,
    wind: 0,
    notice: '',
    hold: 0,
    beacons: [
      [-13, 7, -9],
      [74, 23, -44],
      [24, -14, -102],
    ].map((a, i) => ({ pos: V(...a), id: i + 1, name: ['母港', '先驱', '极夜'][i], capture: 0 })),
    gates: [
      { pos: V(-96, 12, -20), id: 101, name: '近地撤离' },
      { pos: V(126, 54, 76), id: 102, name: '穿越日冕' },
    ],
    mobs: [],
  }
  const o = g.orbit
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4
    o.mobs.push({
      id: 11 + i,
      pos: o.beacons[i % 3].pos.clone().add(V(cos(a) * 27, 7 * sin(i), sin(a) * 28)),
      home: i % 3,
      hp: 7,
      fire: 1.9 + 0.55 * i,
      flash: 0,
    })
  }
  g.task.disabled = true
  g.timer = g.score = g.kills = g.damage = 0
  g.phase = 'run'
  p.guard33 = false
  p.dash = p.roll = p.cool = p.reheat = p.vx = p.vy = p.z = 0
  g.slow = 0
  g.focus = 100
}
export function objective(o) {
  return (o.mode ? o.gates : o.beacons.filter((b) => b.capture < 1))
    .slice()
    .sort((a, b) => a.pos.distanceTo(o.pos) - b.pos.distanceTo(o.pos))[0]
}
function note(o, text) {
  o.notice = text
  o.hold = 2.1
}
export function flyOrbit(g, real, i = {}) {
  const o = g.orbit,
    p = g.team[0]
  if (g.phase !== 'run') return
  const emit = (k, at = o.pos, extra = {}) => {
    const delta = at.clone().sub(o.pos)
    const ev = {
      x: cap((delta.x * cos(o.yaw) + delta.z * sin(o.yaw)) * 0.24, -7, 7),
      y: 0,
      z: delta.length() * 0.5,
      type: p.type,
      dir: p.dir || 1,
      orbit: true,
      id: g.kills,
      ...extra,
    }
    g.event(k, ev)
    if (['explode', 'impact', 'pickup', 'pulse', 'perfect'].includes(k))
      o.fx.push({ k, pos: at.clone(), age: 0 })
  }
  o.time += real
  g.time += real
  g.timer += real
  for (const key of ['drive', 'blink', 'pulse', 'hold', 'flash']) o[key] = Math.max(0, o[key] - real)
  for (const key of ['fire', 'grace', 'reheat', 'cool', 'roll']) p[key] = Math.max(0, p[key] - real)
  g.focus = Math.min(100, g.focus + real * 4)
  o.energy = Math.min(100, o.energy + real * 6)
  if (p.type === 1) {
    if (p.force === 'broken') {
      p.forceT = Math.max(0, p.forceT - real)
      if (p.forceT <= 0) {
        p.force = 'attached'
        p.shield = Math.max(20, Math.round(forceShieldMax(p) * 0.5))
        p.grace = Math.max(p.grace, 1.2)
        emit('shieldRestore')
      }
    } else if (p.force === 'attached' && p.shield < forceShieldMax(p)) {
      if (p.regen > 0) p.regen = Math.max(0, p.regen - real)
      else p.shield = Math.min(forceShieldMax(p), p.shield + FORCE_REGEN * real)
    }
  }
  if (i.focus && g.focus >= 100) {
    g.slow = 2.35
    g.focus = 0
    emit('slow')
  }
  g.slow = Math.max(0, g.slow - real)
  const dt = g.slow > 0 ? real * 0.32 : real
  o.wind += dt
  const dx = Number.isFinite(i.tx) ? cap(i.tx / 3, -1, 1) : i.x || 0,
    dy = Number.isFinite(i.ty) ? cap(i.ty / 3, -1, 1) : i.y || 0
  o.turn += (dx - o.turn) * (1 - Math.exp(-real * 8))
  o.lift += (dy - o.lift) * (1 - Math.exp(-real * 8))
  o.yaw += o.turn * real * 1.82
  o.pitch = cap(o.pitch + o.lift * real * 1.24, -1.41, 1.41)
  const forward = direction(o.yaw, o.pitch)
  if (i.dash && !p.reheat) {
    p.reheat = 3.4
    o.drive = 0.86
    p.grace = Math.max(p.grace, 0.45)
    emit('dash')
  }
  if (i.roll && !p.cool) {
    p.dir = dx < 0 ? -1 : 1
    p.roll = 0.5
    p.cool = 1.34
    p.grace = 0.65
    emit('roll')
    if (o.bolts.some((b) => b.enemy && b.pos.distanceTo(o.pos) < 10)) {
      g.score += 450
      o.energy = 100
      emit('perfect')
      note(o, '完美规避　+450')
    }
  }
  const target = o.drive ? 59 : i.trim < 0 ? 0 : i.trim > 0 ? 29 : 13
  o.speed += (target - o.speed) * (1 - Math.exp(-real * 5))
  p.vx = o.turn * 10
  p.vy = o.lift * 10
  p.z = o.drive * 6
  o.pos.addScaledVector(forward, o.speed * real)
  if (p.roll) o.pos.addScaledVector(V(cos(o.yaw), 0, sin(o.yaw)), p.dir * 23 * real)
  if (o.pos.length() > 226) {
    o.pos.setLength(226)
    note(o, '接近航区边界　向信标转向')
  }
  o.trail.unshift(o.pos.clone())
  if (o.trail.length > 28) o.trail.pop()
  const harm = () => {
    if (p.grace > 0) return
    p.grace = 1.7
    o.flash = 0.46
    if (p.type === 1 && p.force === 'attached' && p.shield > 0) {
      p.shield = Math.max(0, p.shield - FORCE_SHIELD_COST)
      p.regen = FORCE_REGEN_DELAY
      emit('shieldHit')
      if (p.shield <= 0) {
        p.force = 'broken'
        p.forceT = FORCE_BREAK_TIME
        emit('shieldBreak')
      }
    } else {
      p.hp--
      g.damage++
      emit('hurt', o.pos, { hp: p.hp })
    }
    if (!p.hp) {
      g.cause = '轨道追兵'
      g.phase = 'lost'
      g.event('lost')
    }
  }
  const damage = (a, n) => {
    if (a.hp <= 0) return
    a.hp -= n
    a.flash = 0.086
    emit('impact', a.pos)
    if (a.hp <= 0) {
      g.kills++
      g.score += 650
      emit('explode', a.pos, { combo: g.kills })
      g.focus = Math.min(100, g.focus + 14)
      note(o, '追兵击破　+650')
    }
  }
  if (i.bomb && o.energy === 100) {
    o.energy = 0
    o.pulse = 0.85
    p.grace = 1.4
    emit('pulse')
    o.bolts = o.bolts.filter((b) => !b.enemy)
    for (const a of o.mobs) if (a.pos.distanceTo(o.pos) < 49) damage(a, 9)
  }
  for (const a of o.mobs) {
    if (a.hp <= 0) continue
    a.flash = Math.max(0, a.flash - dt)
    const base = o.beacons[a.home],
      q = 0.56 * o.wind + a.id * 2.31
    const dest = (base.capture >= 1 ? o.pos : base.pos)
      .clone()
      .add(V(22 * cos(q), 9 * sin(q * 1.33), 19 * sin(q)))
    a.pos.lerp(dest, 1 - Math.exp(-dt * 1.53))
    const v = a.pos.clone().sub(o.pos),
      d = v.length()
    if ((a.fire -= dt) <= 0 && d < 68) {
      a.fire = 3.87 + (a.id % 3) * 0.4
      o.bolts.push({
        pos: a.pos.clone(),
        v: o.pos
          .clone()
          .addScaledVector(forward, Math.min(0.72, d / 47) * o.speed * 0.7)
          .sub(a.pos)
          .normalize()
          .multiplyScalar(32),
        enemy: true,
        age: 0,
      })
    }
  }
  // Keep fire automatic, but never steer or bind the rounds to a particular mob.
  if (!p.fire) {
    p.fire = 0.102
    emit('shot')
    o.bolts.push({
      pos: o.pos.clone().addScaledVector(forward, 2.3),
      v: forward.clone().multiplyScalar(124),
      enemy: false,
      age: 0,
    })
  }
  for (const b of o.bolts) {
    const step = b.enemy ? dt : real
    b.pos.addScaledVector(b.v, step)
    b.age += step
    if (b.enemy && b.pos.distanceTo(o.pos) < 1.88) {
      harm()
      b.age = 9
      if (g.phase === 'lost') return
    }
    if (!b.enemy) {
      // Sweep the traversed segment so a low frame rate cannot skip a target.
      let first = Infinity, contact
      const length = b.v.lengthSq()
      for (const a of o.mobs) {
        if (a.hp <= 0) continue
        const offset = a.pos.clone().sub(b.pos)
        const t = Math.max(-step, Math.min(0, offset.dot(b.v) / length))
        if (t < first && offset.addScaledVector(b.v, -t).lengthSq() < 2.6 ** 2) {
          first = t
          contact = a
        }
      }
      if (contact) {
        damage(contact, o.drive ? 3 : 1.45)
        b.age = 9
      }
    }
  }
  o.bolts = o.bolts.filter((b) => b.age < 3.9)
  o.fx = o.fx.filter((f) => (f.age += real) < 1.05)
  if (o.mode && o.pos.z > 0 && !o.ambush && o.pos.x > 48) {
    o.ambush = true
    note(o, '日冕护卫接近　穿过金色出口')
    for (let j = 0; j < 3; j++)
      o.mobs.push({
        id: 40 + j,
        home: 0,
        hp: 8,
        pos: o.gates[1].pos.clone().add(V(12 * j - 16, 6 * j - 5, -23)),
        flash: 0,
        fire: 0.55 + j * 0.38,
      })
  }
  if (!o.mode) {
    for (const b of o.beacons)
      if (b.capture < 1 && b.pos.distanceTo(o.pos) < 16) {
        b.capture = Math.min(1, b.capture + real * 1.8)
        if (b.capture >= 1) {
          o.collected++
          g.score += 1800
          emit('pickup', b.pos, { kind: 'ring' })
          p.hp = Math.min(p.max, p.hp + 1)
          o.energy = 100
          note(o, b.name + ' 已同步　+1800')
          if (o.collected === 3) {
            o.mode = 1
            note(o, '出口开启　选择撤离航线')
          }
        }
      }
  } else
    for (const gate of o.gates)
      if (gate.pos.distanceTo(o.pos) < 13) {
        o.exit = gate.name
        g.score += gate.id === 102 ? 5500 : 2500
        g.phase = 'won'
        emit('reward')
        g.event('won')
        return
      }
}
