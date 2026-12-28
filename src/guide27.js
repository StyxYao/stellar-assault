// Cockpit signals, in logical HUD pixels. Keep the central hit point clear.
import { perfectGuard33, rollCooldown, rollGate, rollThreat, realTime, warningLead } from './sim.js'
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const warningColours = ['#20edff', '#ffb33b', '#dd76ff']
const blue = '#8ceeff',
  mint = '#96ffcd',
  white = '#f1fcff',
  hot = '#ffc278'

function arc(c, x, y, r, a, b, color, weight = 2) {
  c.strokeStyle = color
  c.lineWidth = weight
  c.beginPath()
  c.arc(x, y, r, a, b)
  c.stroke()
}
function type(c, text, x, y, size, color, align = 'center', width = 220) {
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.font = 'bold ' + size + 'px Raj, "PingFang SC", sans-serif'
  c.fillText(text, x, y, width)
}
// Triggered and recovery states are derived from the pilot, including on LAN.
export function rollSignal(g, p) {
  if (p.hp <= 0 || g.phase !== 'run' || g.outro || (g.lesson && (g.lesson.step !== 2 || g.lesson.pause > 0)))
    return
  if (p.perfect > 0) return { state: 'perfect' }
  if (p.roll > 0) return { state: 'rolling' }
  if (perfectGuard33(p)) return { state: 'cool', guarded: true }
  const protectedUntil = g.lesson ? 0 : Math.max(p.odT || 0, p.cloak || 0, p.grace || 0)
  const threat = rollThreat(g, p, false, protectedUntil)
  if (p.cool > 0) return { state: 'cool', threat }
  const warning =
    threat?.contact <= warningLead + 1e-7 &&
    protectedUntil <= threat.contact
  if (threat?.active) return { state: 'now', threat, warning }
  return { state: threat ? 'track' : 'ready', threat, warning }
}
export function pilotArc(c, px, py, s, p, signal, key, calm, limit, side = 0) {
  const { state, threat } = signal
  const perfect = state === 'perfect',
    engaged = perfect || state === 'rolling'
  const now = state === 'now',
    cooling = state === 'cool',
    tracking = state === 'track'
  const danger = (cooling || tracking) && threat
  const close = threat ? clamp((threat.eta - rollGate) / 0.58, 0, 1) : 1
  const fraction = cooling ? 1 - p.cool / rollCooldown : 1
  const arming = signal.warning && !now
  const accent = warningColours[p.type]
  const col = perfect ? mint : now ? white : arming ? accent : danger ? hot : blue
  const radius = now || engaged ? 43 : danger ? 45 + (!calm ? close * 10 : 0) : 35
  c.save()
  c.translate(px, py)
  c.scale(s, s)
  c.shadowBlur = 0
  c.lineCap = 'round'
  if (arming || now || perfect) {
    // Leave the beam path clear: split arcs sit above and below the optical axis.
    const u = arming && !calm ? clamp((threat.contact - rollGate) / (warningLead - rollGate), 0, 1) : 0
    const r = now ? 49 : perfect ? 53 : 57 + 21 * u
    const tint = now ? '#54bbff' : perfect ? mint : accent
    for (const side of [0, Math.PI]) {
      for (const d of [-1, 1]) {
        const a = side + d * (0.54 + 0.14 * u),
          span = now ? 0.33 : 0.18
        arc(c, 0, 0, r, a - span, a + span, '#02183c9c', 3.6)
        arc(c, 0, 0, r, a - span, a + span, tint, now ? 2.65 : 1.55)
        if (now) arc(c, 0, 0, r - 5, a - 0.21, a + 0.21, white, 1.35)
      }
    }
  } else {
    const sweep = engaged ? 0.78 : danger ? 0.63 : 0.29
    for (const side of [-1, 1]) {
      const start = (side === 1 ? 0 : Math.PI) - sweep
      arc(c, 0, 0, radius, start, start + sweep * 2, '#020b2099', 4.6)
      if (engaged) {
        arc(c, 0, 0, radius + 3, start, start + sweep * 2, '#1476ffdd', 6)
        arc(c, 0, 0, radius - 4, start + 0.19, start + sweep * 2 - 0.19, blue, 1.4)
      }
      arc(
        c,
        0,
        0,
        radius,
        start,
        start + sweep * 2 * fraction,
        engaged || danger ? col : cooling ? '#86aed8bb' : '#9bdcffac',
        2,
      )
      if (danger) {
        c.strokeStyle = col
        c.lineWidth = 2
        const x = radius + 7
        c.beginPath()
        c.moveTo(side * (x + 7), -10)
        c.lineTo(side * x, 0)
        c.lineTo(side * (x + 7), 10)
        c.stroke()
      }
    }
  }
  if (now || perfect || danger) {
    const title = perfect
      ? '完美规避'
      : now
        ? key
          ? key + '  翻滚'
          : '翻滚'
        : cooling
          ? '移开   ' + p.cool.toFixed(1) + ' s'
          : arming
            ? '准备翻滚'
            : '来袭   ' + threat.contact.toFixed(2) + ' s'
    const half = now ? 64 : 54
    // Keep the callout on-screen near the lateral limits of the flight lane.
    // Reserve the approach lane. A fixed side keeps the prompt stationary
    // while successive bullets compete for the closest contact.
    const x = clamp(side * 89, half + 3 - px / s, (limit - px) / s - half - 3)
    const y = py / s < 95 ? 76 : -79
    c.fillStyle = now ? '#0742acfa' : '#020c1ce8'
    c.beginPath()
    c.moveTo(x - half + 7, y - 12)
    c.lineTo(x + half, y - 12)
    c.lineTo(x + half - 7, y + 12)
    c.lineTo(x - half, y + 12)
    c.closePath()
    c.fill()
    c.strokeStyle = now ? blue : col
    c.lineWidth = now ? 2 : 1
    c.stroke()
    type(c, title, x, y, now ? 18 : 16, col, 'center', half * 2 - 17)
  }
  c.restore()
}

const actions = ['靠近绿色救援舱', '穿过金色星门', '击破金标重舰', '截住紫标追兵', '亮蓝光时翻滚']
export function objectivePanel(c, g, guide, x, y, s, calm) {
  const task = g.task
  const active = !task.failed && !task.done
  const rows = active ? guide?.pilots.length || 1 : 0
  const progress = task.progressAt === undefined ? 10 : g.timer - task.progressAt
  const pulse = !calm && progress >= 0 && progress < 0.55 ? 1 - progress / 0.55 : 0
  const accent = task.done ? mint : task.failed ? '#ff8c8a' : [mint, hot, hot, '#f1a3ff', blue][g.stage]
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.shadowBlur = 0
  const width = 178,
    bottom = 29 + rows * 24
  c.fillStyle = '#020d1cd8'
  c.fillRect(0, 0, width, bottom)
  c.fillStyle = accent
  c.fillRect(0, 0, 2 + 3 * pulse, bottom)
  type(c, task.done ? '完成' : task.failed ? '失联' : '支线', 9, 13, 14, accent, 'left', 29)
  type(c, task.name, 44, 13, 15, white, 'left', 82)
  const value = g.convoy ? g.convoy.hp : task.value
  const goal = g.convoy ? g.convoy.max : task.goal
  type(c, value + ' / ' + goal, width - 8, 13, 16, accent, 'right', 37)
  const pitch = (width - 10) / goal
  for (let i = 0; i < goal; i++) {
    c.fillStyle = i < value ? accent : '#415368'
    c.fillRect(7 + pitch * i, 24, pitch - 3, 2.5)
  }
  if (active && !guide) {
    const live = g.stage === 2 && g.actors.some((a) => a.marked && a.hp > 0)
    const intercept = g.stage === 3 && g.convoy && g.actors.some((a) => a.hunter && a.hp > 0)
    const hint = intercept ? '追兵接近  /  拦截' : live ? '重舰出现  /  击破' : actions[g.stage]
    type(c, hint, 10, 40, 15, live || intercept ? white : accent, 'left', width - 20)
  }
  if (guide)
    for (const [index, p] of guide.pilots.entries()) {
      const base = 40 + index * 24,
        ink = p.aligned ? mint : hot
      c.save()
      c.translate(17, base)
      c.strokeStyle = ink
      c.lineWidth = 2.35
      c.beginPath()
      if (p.aligned) {
        c.moveTo(-6, 0)
        c.lineTo(-2, 4)
        c.lineTo(6, -5)
      } else {
        c.rotate(p.angle)
        c.moveTo(-8, 0)
        c.lineTo(7, 0)
        c.lineTo(1, -6)
        c.moveTo(7, 0)
        c.lineTo(1, 6)
      }
      c.stroke()
      c.restore()
      const eta = realTime(p.gap / 17, g.slow)
      const tag = (g.team.length > 1 ? 'P' + (p.slot + 1) + '  ' : '') + (p.aligned ? '保持航向' : '移向标记')
      type(c, tag, 33, base, 15, ink, 'left', 88)
      type(c, eta.toFixed(1) + ' s', width - 9, base, 16, white, 'right', 42)
    }
  c.restore()
  return y + (bottom + 18) * s
}

export function rendezvous(c, x, y, r, s, aligned, pod, calm, t) {
  const col = aligned ? mint : pod ? '#8cffee' : hot
  const r0 = clamp(r / s + 6, 27, 106)
  const lift = calm || aligned ? 0 : 3 + 3 * Math.sin(5 * t)
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.shadowBlur = 0
  for (const side of [-1, 1]) {
    const angle = side === 1 ? 0 : Math.PI
    arc(c, 0, 0, r0, angle - 0.62, angle + 0.62, '#001220cc', 5)
    arc(c, 0, 0, r0, angle - 0.62, angle + 0.62, col, 2.5)
    c.fillStyle = col
    c.beginPath()
    const step = r0 + 4 + lift
    c.moveTo(side * step, 0)
    c.lineTo(side * (step + 10), -7)
    c.lineTo(side * (step + 10), 7)
    c.fill()
  }
  c.restore()
}

// Keep the direction in flight controls, not perspective screen space.
// A farther gate may project above the player even when the required move is down.
export function bearing(c, x, y, s, pilot, pod, calm, t) {
  if (!pilot || pilot.aligned || pilot.gap < 0.25) return
  c.save()
  c.translate(x, y)
  c.rotate(pilot.angle)
  c.scale(s, s)
  c.shadowBlur = 0
  const lead = calm ? 0 : (t * 1.8) % 1
  for (let i = 0; i < 3; i++) {
    const k = (i + lead) / 3
    const d = 55 + 45 * k
    c.beginPath()
    c.moveTo(d - 7, -9)
    c.lineTo(d + 2, 0)
    c.lineTo(d - 7, 9)
    c.globalAlpha = (1 - k * k) * (0.82 + 0.18 * (1 - lead))
    c.strokeStyle = '#031124'
    c.lineWidth = 6
    c.stroke()
    c.strokeStyle = pod ? mint : '#ffcf67'
    c.lineWidth = 3
    c.stroke()
  }
  c.restore()
}
