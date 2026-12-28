import { cast } from './encounters.js'
import { firstInterlude, omenTime } from './story.js'
import { STAGE_WAVES, STAGE5_WAVES, ET, clamp, lerp } from './heritage.js'
const routes = [...STAGE_WAVES, STAGE5_WAVES]
const tau = Math.PI * 2
export const movements = ['前哨接触', '交叉拦截', '纵深穿插', '重装封锁', '两翼合围', '突入核心']
export const campaignSeconds = 6 * 60
export const movementAt = (g) => Math.min(movements.length - 1, Math.floor((g.timer / g.spawnTime) * movements.length)) || 0
const packs = [
  'v',
  'line',
  'pincer',
  'snake',
  'turret',
  'dive',
  'arc',
  'strafe',
  'ring',
  'mid',
  'spiral',
  'mandala',
  'fractal',
]
export function wave(g, w) {
  const route = routes[g.stage],
    part = movementAt(g)
  const pattern = route[(w + part * 5) % route.length],
    next = route[(w + part * 5 + 1) % route.length]
  const gap = next.t > pattern.t ? next.t - pattern.t : 4.2
  const surge = w % 8,
    early = part < 2
  const form = part && w % 3 === 1 ? packs[(w + part + g.stage) % packs.length] : pattern.form
  const size = clamp(pattern.n + (part > 2 && surge >= 4 ? 1 : 0) + (g.team.length - 1), 1, 8)
  let interval =
    clamp(gap * (g.stage === 4 ? 0.83 : 1.08), 3.05, 5.45) * [1.12, 0.99, 0.94, 0.91, 0.85, 0.89][part]
  if (surge === 7) interval += 3.2
  else if (surge === 5) interval *= 0.78
  // Let the radio finish before the chapter's signature formation breaks across it.
  if (Number.isFinite(g.spawnTime) && !g.opts.mode) {
    // Tighten normal formations a little, retaining the longer supply gaps.
    if (surge !== 7) interval *= 0.93
    for (const at of [firstInterlude(g), omenTime(g)]) {
      const eta = at - g.timer
      if (eta > 0 && eta <= interval) interval = eta + 4.15
    }
  }
  const motif = ['pincer', 'ring', 'spiral', 'arc', 'mandala'][g.stage]
  const accent = part > 0 && w % 9 === 2
  return {
    size: accent ? Math.max(5, size) : size,
    form: accent ? motif : form,
    type: pattern.type,
    speed: pattern.spd,
    interval,
    part,
  }
}
export function slot(g, plan, w, i, count) {
  const type = i === 0 && w % 4 === 3 ? (plan.type + 3) % ET.length : plan.type,
    def = ET[type],
    kind = [0, 1, 1, 2, 2, 3, 1, 3, 2, 0, 2, 3, 2, 1, 2][type],
    hp = (2.9 + def.hp * 0.112) * (1 + plan.part * 0.036) * (g.team.length === 2 ? 1.28 : 1)
  const side = (i % 2 ? 1 : -1) * (w % 2 ? 1 : -1),
    heavy = kind === 2,
    col = i - (count - 1) * 0.5,
    speed = clamp(plan.speed * 0.137 + 5, 11, 25)
  return {
    typeId: type,
    kind,
    heavy,
    scout: !heavy && i === 0,
    form: plan.form,
    i,
    count,
    col,
    side,
    speed,
    seed: i * 0.97 + w * 0.62,
    base: w * 0.76,
    fire: 1.95 + 0.17 * i,
    pattern: w % 5,
    t: 0,
    hp,
    max: hp,
    r: heavy ? 1.13 : 0.79,
    x: side * 10,
    y: 0,
    z: 100,
    ax: col * 1.9,
    ay: 0,
    rounds: 0,
  }
}
const ease = (u) => {
  u = clamp(u, 0, 1)
  return u * u * (3 - 2 * u)
}
export function fly(a, dt) {
  const { i, side, col, count, base } = a,
    t = a.t,
    sw = Math.sin(base),
    r = t * 1.38 + (tau * i) / count + base
  const entry = ease(t / 1.32),
    trailing = ['snake', 'strafe', 'dive'].includes(a.form)
  const start = 93 + (trailing ? i * 7 : Math.abs(col) * 3.2),
    speed = a.speed
  let x = col * 1.85 + sw,
    y = 1.65 * Math.sin(base + t * 0.83),
    z = start - t * speed
  switch (a.form) {
    case 'v':
      y += 0.79 * Math.abs(col) - 1
      x += 0.85 * Math.cos(t)
      z += Math.abs(col) * 3
      break
    case 'pincer':
      x = side * (5.8 - 4.25 * ease((t - 1.4) / 2.2)) + 0.29 * col
      y = col * 0.9
      break
    case 'snake':
      x = 5.62 * Math.sin(t * 1.54 - i * 0.59 + base)
      y = 2.46 * Math.cos(t * 1.79 - i * 0.68)
      break
    case 'turret':
    case 'mid':
      z = start - t * speed + 11 * Math.sin(Math.min(t, 6) * 1.04) * ease(t / 2)
      x = col * 2.9 + Math.cos(t + base) * 1.85
      y = (i % 2 ? 1 : -1) * 1.76 + 0.69 * Math.sin(r)
      break
    case 'dive':
      x = col * 1.68 + 2.14 * Math.sin(t * 1.68)
      y = side * (3 - 5.87 * ease((t - 1.4) / 2.2))
      break
    case 'strafe':
      x = 7.1 * Math.sin(t * 0.9 - i * 0.4)
      y = col * 1.34
      break
    case 'arc':
      x = Math.sin(col * 0.55) * 6
      y = 3 * Math.cos(col * 0.64) - 1.5
      break
    case 'ring':
      x = 5.7 * Math.cos(r)
      y = 2.61 * Math.sin(r)
      break
    case 'spiral':
      x = (6 - 3 * ease(t / 4)) * Math.cos(r)
      y = 2.81 * Math.sin(r)
      z += 3 * i
      break
    case 'fractal':
      x = side * (3.62 + 1.66 * Math.cos(t * 1.43 + col))
      y = 2.9 * Math.sin(r * 2 + col)
      break
    case 'mandala':
      x = 6 * Math.sin(r)
      y = 3 * Math.sin(r * 2)
      break
  }
  const exit = ease((21 - z) / 22)
  a.z = z
  const px = a.x, py = a.y
  a.x = lerp(lerp(side * 11, clamp(x, -7.3, 7.3), entry), side * 12, exit)
  a.y = lerp(lerp(4 * sw, clamp(y, -3.54, 3.54), entry), side * 5, exit)
  a.vx = dt ? clamp((a.x - px) / dt, -14, 14) : 0
  a.vy = dt && Number.isFinite(py) ? clamp((a.y-py)/dt,-12,12) : 0
  a.vz = -speed
  a.bank = lerp(a.bank || 0, -a.vx * 0.062, 1 - Math.exp(-dt * 6))
}
export function assault(g, a, p) {
  const v = a.rounds++,
    n = a.typeId,
    def = ET[n],
    x = p.x,
    y = p.y
  const s = (17 + g.stage * 1.1) * (g.opts.difficulty === 0 ? 0.83 : 1)
  const gun = (dx = 0, dy = 0, k = 0, f = 1) => g.shoot(a, x + dx, y + dy, s * f, k)
  if ((n === 11 || n === 12) && v % 2 === 0 && a.z >= 24 && g.beams.length === 0 && !g.boss && !g.lesson) {
    cast(g, a, p, true)
    a.fire = def.fire + 1.19
    return
  }
  if (n === 10) {
    for (let i = 0; i < 4; i++) gun((i - 1.5) * 0.42, (i - 1.5) * 0.39 * a.side, 2, 0.82 + 0.115 * i)
  }
  if (n === 0) gun()
  if (n === 1 || n === 3)
    for (let j = -1; j <= 1; j++)
      gun(j * 1.76, j * (n === 1 ? 0 : 0.84) * a.side, n === 3 ? 1 : 2, 1 + j * 0.066)
  if (n === 2 || n === 12) {
    for (let j = 0; j < 5; j++)
      gun(2.45 * Math.sin((j * tau) / 5 + v), 2.25 * Math.cos((j * tau) / 5 + v), 3, 0.91)
  }
  if (n === 4 || n === 6) {
    gun(-1.1, 0, 1)
    gun(1.1, 0.44, 1, 0.9)
  }
  if (n === 5 || n === 11) gun(clamp(p.vx * 0.14, -2, 2), clamp(p.vy * 0.14, -1, 1), 4, 1.28)
  if (n === 7 || n === 13) {
    gun(0, -1.34, 5, 0.8)
    gun(0, 1.34, 2, 1.08)
  }
  if (n === 8 || n === 9) {
    gun(0, 0, 6, 0.84)
    gun(a.side * 2, 1, 0, 1.16)
  }
  if (n === 14) for (let j = -1; j <= 1; j++) gun(j * 2, -Math.abs(j) * 1.8, 7, 1 - 0.15 * Math.abs(j))
  a.fire = def.fire * (g.opts.difficulty === 0 ? 1.19 : 1) + 0.15
}
// Coordinates specify the impact plane. Stagger flight time, never move a marked impact point.
export function bossPattern(g, a, x, y) {
  const s = g.stage,
    v = a.volley++,
    rage = !!a.rage,
    m = (v + (rage ? 1 : 0)) % 3,
    speed = (17 + s * 1.26) * (g.opts.difficulty === 0 ? 0.84 : 1),
    r = v * 0.62
  const emit = (X, Y, k = 0, f = 1) => g.shoot(a, X, Y, speed * f, k)
  const orbit = (n, fn) => {
    for (let j = 0; j < n; j++) fn((tau * j) / n + r, j)
  }
  const fan = (n, angle, dx, dy, k) => {
    for (let j = -n; j <= n; j++)
      emit(dx + j * 1.4 * Math.cos(angle), dy + j * 1.4 * Math.sin(angle), k, 1 - 0.05 * Math.abs(j))
  }
  const gate = (gap, k) => {
    for (let j = -5; j <= 5; j++) if (Math.abs(j - gap) > 1) emit(j * 1.5, y + 0.44 * Math.cos(j + r), k)
  }
  if (s === 0) {
    if (!m) fan(3, 0.44 * Math.sin(r), x, y, 2)
    if (m === 1) gate(Math.round(3 * Math.sin(r)), 1)
    if (m === 2) {
      fan(2, 0.94, x - 1, y, 0)
      fan(2, -0.94, x + 1, y, 4)
    }
  } else if (s === 1) {
    if (!m) orbit(14, (b, j) => emit(Math.cos(b) * 5.35, Math.sin(b) * 2.7, 3, 0.82 + j * 0.028))
    if (m === 1)
      for (let j = 0; j < 7; j++)
        for (let sign of [-1, 1])
          emit(sign * (6 - j * 0.83), 2.65 * Math.sin(r + j * 0.67), 5, 0.78 + j * 0.06)
    if (m === 2)
      orbit(12, (b, j) => emit(x + 3.3 * Math.cos(b), y + 2.24 * Math.sin(b), 2, j % 2 ? 0.74 : 1.11))
  } else if (s === 2) {
    if (!m)
      for (let j = -3; j <= 3; j++)
        for (let h of [-1, 1])
          if (j !== Math.round(2 * Math.sin(r)))
            emit(2 * j, h * 1.85 + 0.64 * Math.sin(j + r), 1, h > 0 ? 0.83 : 1.07)
    if (m === 1) {
      fan(3, 0, x, y, 6)
      fan(2, 1.57, x + 1, y, 1)
    }
    if (m === 2) orbit(13, (b, j) => emit(5.5 * Math.cos(b), 2.67 * Math.sin(3 * b), 1, 0.73 + j * 0.035))
  } else if (s === 3) {
    if (!m) orbit(18, (b, j) => emit(6.5 * Math.sin(b), 3.2 * Math.sin(b * 2), 4, 0.84 + j * 0.021))
    if (m === 1) for (let sign of [-1, 1]) fan(3, sign * 0.72, sign * 3.3, y, 5)
    if (m === 2) orbit(16, (b, j) => emit(6 * Math.cos(b), 3.3 * Math.sin(b), 3, j % 2 ? 0.82 : 1.16))
  } else {
    if (!m)
      for (let j = 0; j < 12; j++) {
        const b = (j * tau) / 12 + r
        emit(6.3 * Math.cos(b), 3.5 * Math.sin(b), 7, 0.72 + 0.041 * j)
      }
    if (m === 1) for (let j = 0; j < 3; j++) fan(2, r + j * piThird, x, y, 6)
    if (m === 2) {
      gate(Math.round(x / 1.5), 7)
      orbit(8, (b, j) => emit(x + 2.35 * Math.cos(b), y + 2.35 * Math.sin(b), 5, 0.74))
    }
  }
  if ((rage || m !== 0) && v % 2 === 0) emit(x, y, 4, 1.12)
  a.fire = (rage ? 1.23 : 1.72) * [1.29, 1, 0.87][g.opts.difficulty] + (v % 4 === 3 ? 0.57 : 0)
}
const piThird = Math.PI / 3
