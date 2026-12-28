// Interceptions replace a wave, never add a second scheduler. Timings are
// simulation seconds, so focus, hit stop and checkpoint restarts stay in sync.
import { clamp, lerp } from './heritage.js'
import { slot } from './sortie.js'
import { radioTimes } from './story.js'

const types = [
  [3, 1],
  [4, 5],
  [8, 6],
  [10, 7],
  [14, 13],
]
const cues = [
  '双钳合拢　穿中缝或打掉炮机',
  '雷网横扫　避开上下两道光束',
  '夹击投弹　从两排雷之间穿过',
  '羽阵交错　击破翼尖打断激光',
  '航迹复写　离开旧航迹',
]
function ease(u) {
  const k = clamp(u, 0, 1)
  return k * k * (3 - 2 * k)
}
export function intercept(g, plan, w) {
  if (
    w % 8 !== 4 ||
    w % 7 === 2 ||
    g.opts.mode ||
    g.opts.range ||
    g.lesson ||
    g.orbit ||
    g.drill >= 0 ||
    g.boss ||
    g.beams.length ||
    (g.stage === 3 && w % 9 === 3)
  )
    return false
  // Leave navigation calls and the interceptors' warning windows clear.
  if (
    g.miniRun?.schedule.some((e) => e.at >= g.timer && e.at - g.timer < 9) ||
    radioTimes(g).some((t) => Math.abs(t - g.timer - 2) < 3.5)
  )
    return false
  plan.size = g.team.length === 2 || (plan.part >= 3 && g.opts.difficulty > 0) ? 6 : 4
  const turn = w % 16 === 4 ? 1 : -1
  for (let i = 0; i < plan.size; i++) {
    const leader = i < 2
    const a = slot(g, { ...plan, type: types[g.stage][leader ? 0 : 1] }, w, i, plan.size)
    const hp = leader ? Math.max(a.hp, 10 + g.stage) : a.hp
    Object.assign(a, { raid: w, side: i % 2 ? 1 : -1, hp, max: hp, fire: leader ? 1.8 : 2.05 + 0.13 * (i - 2) })
    driveRaid(a, g.stage, turn, 0)
    g.actors.push(g.uidFor(a))
  }
  return true
}

// A short brake before committing, then peel to opposite sides of the camera.
// Position is analytic. Estimate bank from the same lateral motion as collision.
function driveRaid(a, s, turn, dt) {
  const t = a.t,
    side = a.side,
    row = a.i >> 1,
    delay = 0.15 * row
  const u = ease((t - delay) / 1.42),
    v = ease((t - 3.94 - delay) / 2.6)
  const phase = turn * (0.92 * t + 0.72 * row)
  let x, y
  if (s === 0) {
    x = side * (5.25 - row * 1.67 - 2.25 * ease((t - 1.7) / 2.2))
    y = turn * (row - 1) * 1.97 + side * 0.34 * Math.sin(t)
  } else if (s === 1) {
    x = side * (4.55 + 1.02 * Math.sin(phase))
    y = side * turn * (2.72 - row * 2.45) * Math.cos(phase * 0.48)
    x -= side * row * 1.56
  } else if (s === 2) {
    x = side * (2.3 + row * 1.96)
    y = turn * (3.1 - 5.5 * ease((t - 1.15 - delay) / 2.4)) + side * 0.45 * Math.sin(phase)
  } else if (s === 3) {
    const fold = 0.5 + 0.5 * Math.cos(t * 1.76)
    x = side * (1.55 + (2 - row) * (1.25 + 1.06 * fold))
    y = turn * ((1 - row) * 1.98 - 2.67 * fold + 1.26)
  } else {
    const ang = phase + row * (Math.PI / (a.count / 2) - 0.72) * turn
    x = side * 5.6 * Math.cos(ang)
    y = side * 2.8 * Math.sin(ang)
  }
  const px = a.x, py = a.y,
    pz = a.z
  a.x = lerp(lerp(side * (10.7 + row), x, u), side * (12 + row), v)
  a.y = lerp(lerp(turn * (row - 1) * 3.1, clamp(y, -3.32, 3.32), u), side * turn * 4.66, v)
  a.z = lerp(98 + row * 4, 61 + row * 3.7, u) - t * 5.12 - v * 39
  a.vx = dt ? clamp((a.x - px) / dt, -14, 14) : 0
  a.vy = dt && Number.isFinite(py) ? clamp((a.y-py)/dt,-12,12) : 0
  a.vz = dt ? (a.z - pz) / dt : -5.12
  a.bank = lerp(a.bank || 0, -a.vx * 0.067, 1 - Math.exp(-dt * 7))
}

function aim(g, a, p, turn) {
  const x = p.x + (p.type === 2 && p.cloak > 0 ? 4 * Math.sin(g.timer * 3) : 0)
  const cx = clamp(x, -4.6, 4.6),
    cy = clamp(p.y, -2, 2),
    side = a.side
  const plan = (type, tx, ty, wait, r, sweep = 0) => {
    const t = wait * (g.opts.difficulty === 0 ? 1.15 : 1)
    g.beams.push(
      g.uidFor({
        type,
        x: clamp(tx, -7.65, 7.65),
        y: clamp(ty, -3.65, 3.65),
        t,
        total: t,
        r,
        sweep,
        angle: 0,
        life: type === 5 ? 0.45 : 0.26,
        origin: [a.x, a.y, a.z],
        offset: 0,
        minor: true,
        source: a.id,
      }),
    )
  }
  switch (g.stage) {
    case 0:
      plan(5, cx + side * 2.72, cy, 1.53, 0.64, -side * 1.12)
      break
    case 1:
      plan(5, cx - turn * 2.85, cy + side * 1.46, 1.42 + 0.19 * (1 + side), 0.67, turn * 5.7)
      break
    case 2:
      for (const j of [-1, 1]) plan(6, cx + side * 2.15, cy + j * 1.58, 1.58 + 0.22 * (1 + j * turn), 1.14)
      break
    case 3:
      for (const j of [-1, 1])
        plan(5, cx + side * (2.4 + j * 1.4), cy + side * j * 1.46, 1.46 + 0.2 * (1 + j), 0.69, -side * j * 2.8)
      break
    case 4: {
      if (side === turn) plan(5, cx - 2.6 * turn, cy, 1.72, 0.69, turn * 5.2)
      else {
        const old = g.traces[p.slot]?.at(-6)
        if (old && Math.hypot(old.x - x, old.y - p.y) > 1.75) plan(6, old.x, old.y, 1.5, 1.22)
        plan(6, x, p.y, 2.04, 1.27)
      }
    }
  }
}

export function flyRaid(g, a, dt) {
  const turn = a.raid % 16 === 4 ? 1 : -1
  driveRaid(a, g.stage, turn, dt)
  if (a.rounds || (a.fire -= dt) > 0) return
  const p = (a.raid & 8) && g.team[1]?.hp > 0 ? g.team[1] : g.team.find((q) => q.hp > 0)
  if (!p) return
  // The entire pair commits on one tick. Killing a charging ship breaks its
  // rays through the normal source check. Released mines keep their arcs.
  if (a.i < 2) {
    const start = g.beams.length
    for (const wing of g.actors)
      if (wing.raid === a.raid && wing.hp > 0 && wing.i < 2) {
        wing.rounds = 1
        wing.fire = 0
        if (!start) aim(g, wing, p, turn)
      }
    if (!start && g.beams.length)
      g.event('warning', {
        text: cues[g.stage],
        type: g.stage,
        laserCharge: g.beams.some((b) => b.type === 5),
        x: p.x,
        z: 12,
      })
  } else {
    a.rounds = 1
    const x = clamp(p.x, -4.45, 4.45),
      y = clamp(p.y, -1.7, 1.7)
    const speed = (17 + g.stage) * (g.opts.difficulty === 0 ? 0.83 : 1)
    for (let j = 0; j < 2; j++) {
      const along = g.stage % 2 === 0
      const dx = along ? a.side * (2 + j * 1.34) : turn * (j * 2 - 1) * 2.85
      const dy = along ? turn * (j * 2 - 1) * 1.72 : a.side * (1.24 + j * 0.7)
      g.shoot(a, x + dx, y + dy, speed, [2, 3, 1, 5, 7][g.stage])
    }
  }
}

// Split muzzle silhouettes and phase-specific impact geometry. This replaces
// a regular volley, with no queued attacks surviving a stun or phase break.
const calls = [
  '轨道闸门　穿过竖缝',
  '涡心弹阵　留在内圈',
  '断层齐射　从上下两排之间穿过',
  '折翼弹阵　穿过翼根缺口',
  '双重时环　从环心穿过',
]
export function bossSalvo(g, b, x, y) {
  const changed = b.rage && b.enragedVolley === undefined
  if (b.volley !== 0 && !changed && !(b.rage && (b.volley - b.enragedVolley) % 4 === 0)) return false
  if (b.beam < 2.45 || g.beams.length || b.guard || b.stun > 0) return false
  if (changed) b.enragedVolley = b.volley
  const phase = !!b.rage,
    s = g.stage,
    turn = b.volley % 2 ? -1 : 1
  const speed = (17 + 1.26 * s) * (g.opts.difficulty === 0 ? 0.84 : 1)
  const cx = clamp(x, -4.3, 4.3),
    cy = clamp(y, -1.83, 1.83)
  const fire = (side, dx, dy, kind, gain = 1) => {
    const gun = {
      x: b.x + side * [0.65, 2.35, 1.3, 3.65, 1.7][s],
      y: b.y + side * (s === 0 ? 1.7 : 0.44),
      z: b.z,
    }
    g.shoot(gun, cx + dx, cy + dy, speed * gain, kind)
  }
  for (const d of [-1, 1]) {
    if (s === 0) {
      for (let j = -2; j <= 2; j++) {
        fire(d, d * (phase ? 1.64 : 2.24), j * 1.44, 2)
        if (phase && j % 2 === 0) fire(d, d * 3.8, j * 1.47, 4, 0.84)
      }
    } else if (s === 1) {
      const n = phase ? 9 : 6
      for (let j = 0; j < n; j++) {
        const a = turn * (0.8 + (j * Math.PI) / n)
        fire(d, d * 3.8 * Math.cos(a), d * 2.12 * Math.sin(a), 3, 0.82 + j * 0.038)
      }
    } else if (s === 2) {
      for (let j = -3; j <= 3; j++) {
        fire(d, j * 1.68, d * (phase ? 1.7 : 2.3) + 0.18 * Math.sin(j), d > 0 ? 1 : 6, 0.92 + turn * d * 0.08)
      }
    } else if (s === 3) {
      for (let j = 0; j < (phase ? 8 : 6); j++) {
        const r = 1.72 + (j >> 1) * 1.47
        fire(d, d * r, (j % 2 ? 1 : -1) * (0.82 + 0.39 * r), j % 2 ? 4 : 5, 0.9 + (j >> 1) * 0.058)
      }
    } else {
      const n = phase ? 6 : 4
      for (let j = 0; j < n; j++) {
        const a = (turn * Math.PI * j) / n
        fire(d, d * 5.38 * Math.cos(a), d * 3.18 * Math.sin(a), 7, 1.08)
        fire(d, d * 2.48 * Math.cos(a + 0.44), d * 1.77 * Math.sin(a + 0.44), 4, 0.8)
      }
    }
  }
  g.event('brief', { text: calls[s] })
  b.volley++
  b.fire = (phase ? 1.23 : 1.72) * [1.29, 1, 0.87][g.opts.difficulty] + (b.volley % 4 === 0 ? 0.57 : 0)
  return true
}
