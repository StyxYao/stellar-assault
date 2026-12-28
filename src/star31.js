// Diffraction at the projected pilot origin. All animation uses replicated
// contact and reward clocks so a pause, seek or late packet cannot retrigger it.
import { perfectGuard33, rollCooldown, warningLead, rollGate } from './sim.js'
import { illuminate32 } from './optical32.js'
const jade = '#72ffda'
const unit = (x) => Math.max(0, Math.min(1, x))
export function starFrame(signal, p, calm) {
  if (signal?.state === 'perfect' && p.perfect > 0) {
    const phase = unit(1 - p.perfect / 0.52)
    return {
      phase,
      success: true,
      size: calm ? 0.52 : 1 + 0.18 * phase,
      alpha: calm ? 0.68 * (1 - phase) : (1 - phase) ** 2.5,
    }
  }
  if (!signal?.warning) return
  const now = signal.state === 'now'
  const phase = unit(
    now
      ? 1 - signal.threat.contact / rollGate
      : (warningLead - signal.threat.contact) / (warningLead - rollGate),
  )
  return {
    phase,
    now,
    success: false,
    size: calm ? 0.5 : now ? 0.92 : 0.81,
    alpha: calm ? 0.73 : now ? 1 - 0.1 * phase : 0.84 + 0.16 * (1 - phase),
  }
}
export function star31(c, x, y, s, p, signal, calm, compact) {
  const f = starFrame(signal, p, calm)
  if (!f) return
  c.save()
  c.translate(x, y)
  s *= compact ? 0.72 : 1
  illuminate32(x, y, s, p.slot, f, calm, compact)
  c.scale(s, s)
  c.shadowBlur = 0
  if (f.success && !calm) {
    const t = f.phase,
      r = 16 + 112 * (1 - (1 - t) ** 2)
    const wave = c.createRadialGradient(0, 0, 0, 0, 0, r)
    wave.addColorStop(0, '#44ffdb00')
    wave.addColorStop(0.66, '#41cfff00')
    wave.addColorStop(0.94, '#33ffce70')
    wave.addColorStop(0.976, '#f2ffffee')
    wave.addColorStop(1, '#3cffde00')
    c.globalAlpha = (1 - t) ** 1.5
    c.fillStyle = wave
    c.fillRect(-r, -r, r * 2, r * 2)
    for (let j = 0; j < 26; j++) {
      const ang = j * 2.39996 + p.slot,
        v = r * (0.61 + 0.39 * Math.sin(j * 13) ** 2)
      c.beginPath()
      c.moveTo(Math.cos(ang) * v, Math.sin(ang) * v)
      c.lineTo(Math.cos(ang) * (v + 18 + 16 * t), Math.sin(ang) * (v + 18 + 16 * t))
      c.strokeStyle = j % 3 ? '#89ffdd' : 'white'
      c.lineWidth = 1.2 + (j % 3) * 0.48
      c.stroke()
    }
  }
  // A small resolved white pupil survives low quality, text and compression.
  c.globalAlpha = f.alpha
  const r = (calm ? 4 : 7) * f.size
  c.beginPath()
  c.arc(0, 0, r, 0, Math.PI * 2)
  c.fillStyle = 'white'
  c.fill()
  c.restore()
}
// Reserve space above the pilot only when no collision warning owns it.
export function gain31(c, x, y, s, p, w) {
  const guarded = perfectGuard33(p)
  const available = unit(guarded ? p.cool/rollCooldown : p.riposte/2.1)
  if (!available) return
  c.save()
  c.translate(Math.max(58 * s, Math.min(w - 58 * s, x)), y + (y > 90 * s ? -67 : 73) * s)
  c.scale(s, s)
  c.globalAlpha = unit(p.riposte * 6)
  c.shadowBlur = 0
  c.fillStyle = '#031524e8'
  c.fillRect(-56, -11, 112, 22)
  c.fillStyle = jade
  c.fillRect(-56, 10, 112 * available, 2)
  c.font = 'bold 13px Raj,"PingFang SC",sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(guarded ? '无敌 '+(Math.ceil(p.cool*10)/10).toFixed(1)+'s · 反击+45%' : '反击 +45%   ' + (Math.ceil(p.riposte * 10) / 10).toFixed(1) + 's', 0, 0, 104)
  c.restore()
}
