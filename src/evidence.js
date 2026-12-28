// Flight recorder telemetry on the outbound shots. Relative to the image area,
// so phone subtitles and cinematic controls keep their own safe areas.
import { endings } from './story.js'
const clamp = (x) => Math.min(1, Math.max(0, x))
const accents = ['#a3eaff', '#ffcf93', '#b6f6ff', '#ffd2a6', '#dec3ff']
const texts = [
  ['INERTIA     /     01', '+68.00 kg', '载员  0     ·     惯性质量差'],
  ['LOOP     /     02', '06.000 s', '星门     ·     循环周期'],
  ['VOICEPRINT    /    03', '07   ×   5', '同一呼号     ·     五份声纹'],
  ['PAPER    /     04', '1200 / 1200', '舱号表     ·     原件入库'],
  ['RESCUE    /     05', '00:00:07', '时间恢复正常'],
]
const outcomes = [
  '全员归航　·　逐船核对',
  '全员归航　·　重排泊位',
  '全员归航　·　逐舱点名',
  '全员归航　·　身份吻合',
]
function touch(c, u, heat) {
  // Ridge flow bends round two deltas. Offset the innermost loop and bifurcate.
  c.save()
  c.translate(87, 46)
  c.rotate(-0.3)
  c.scale(0.84, 1)
  const glow = c.createRadialGradient(0, 0, 1, 0, 0, 50)
  glow.addColorStop(0, heat ? '#ff9657ad' : '#8ce7fc60')
  glow.addColorStop(1, '#ffad6200')
  c.fillStyle = glow
  c.fillRect(-53, -53, 106, 106)
  c.lineWidth = 1.25
  for (let j = 1; j < 17; j++) {
    c.beginPath()
    const a = j * 2.43,
      b = j * 2.78
    for (let k = 0; k < 66; k++) {
      const theta = -Math.PI * 0.45 + k * 0.096
      const x = Math.sin(theta) * a + Math.cos(theta * 2) * 1.5 + Math.sin(j * 0.43) * 3
      const y = -Math.cos(theta) * b + Math.sin(theta * 3 + j * 0.13) * 2
      if (k === 0 || (k === 23 && j % 4 === 0)) c.moveTo(x, y)
      else c.lineTo(x, y)
    }
    c.stroke()
  }
  c.restore()
  c.fillStyle = '#e7ffff9c'
  c.fillRect(20, 90 * u, 134, 0.8)
}
function trace(c, k, t, u, beats) {
  if (k === 1 || k === 4) return touch(c, u, k === 1)
  if (k === 3) {
    for (let row = 0; row < 6; row++) {
      c.fillRect(4, row * 15 + 14, 166, 0.6)
      for (let j = 0; j < 5; j++) {
        const x = 8 + j * 33
        c.beginPath()
        for (let i = 0; i < 25; i++) {
          const f = i / 25
          const y = row * 15 + 10 + Math.sin(i * 1.3 + row) * Math.cos(i * 0.85 + j) * 5 - 4 * f
          if (i === 0) c.moveTo(x, y)
          else c.lineTo(x + i, y)
        }
        c.stroke()
      }
    }
    return
  }
  const n = k === 2 ? 5 : 1
  for (let j = 0; j < n; j++) {
    const base = ((j + 0.5) * 90) / n
    c.beginPath()
    for (let x = 0; x < 175; x++) {
      let amp = 0.75
      if (k === 2) amp = 1 + 6 * Math.pow(Math.sin(x * 0.065 + j * 0.67), 6)
      else
        for (const at of beats) {
          const d = t - at - (174 - x) / 52
          if (d >= 0) amp += 44 * Math.exp(-d * 11)
        }
      const y = base + amp * Math.sin(x * 2.6 + j + Math.sin(0.9 * x + j) * 1.6)
      if (x === 0) c.moveTo(x, y)
      else c.lineTo(x, y)
    }
    c.stroke()
  }
}
export function evidence(c, w, h, bar, { i, t, success, finale }, calm, beats) {
  if (i % 2 === 0) return
  const k = i >> 1,
    start = k === 0 ? 4 : k === 4 ? 8.35 : 4.15,
    stop = k === 4 ? 13.7 : 7.85
  if (t <= start || t >= stop) return
  const u = (t - start) / (stop - start),
    scale = Math.max(0.74, Math.min(w / 1100, h / 620, 2.6))
  const [id, value, label] = texts[k]
  const lost = k === 3 && !success
  const outcome = finale ? Math.max(0, endings.indexOf(finale)) : 3
  c.save()
  c.globalAlpha = clamp((t - start) * 4) * clamp((stop - t) * 2.7)
  c.translate(w * 0.048, bar + (h - 2 * bar) * 0.09)
  c.scale(scale, scale)
  const g = c.createLinearGradient(-85, 0, 238, 0)
  g.addColorStop(0, '#010718ef')
  g.addColorStop(0.68, '#021323c4')
  g.addColorStop(1, '#06102200')
  c.fillStyle = g
  c.fillRect(-110, -22, 350, 212)
  const ink = lost ? '#ff8870' : accents[k]
  c.fillStyle = c.strokeStyle = ink
  c.textAlign = 'left'
  c.font = 'bold 11px Orbit'
  c.fillText(id, 0, 0)
  c.fillRect(0, 9, 175, 1)
  c.save()
  c.translate(0, 15)
  c.fillStyle = ink + '45'
  for (let x = 0; x <= 175; x += 7) c.fillRect(x, 0, 1, x % 35 ? 2 : 6)
  if (!lost && !(k === 4 && !(outcome & 1))) trace(c, k, calm ? 7.12 : t, calm ? 0.42 : u, beats)
  else c.fillRect(0, 47, 174, 1)
  c.restore()
  c.fillStyle = '#ffffff'
  c.font = 'bold 23px Orbit'
  c.fillText(lost ? 'LOST' : value, 0, 136, 181)
  c.font = '600 14px "PingFang SC","Microsoft Yahei",sans-serif'
  c.fillStyle = ink
  c.fillText(k === 4 ? (t < 11 ? '时空展开　·　脱离循环' : outcomes[outcome]) : lost ? '舱号表　·　原件焚毁' : !success ? ['遥测记录　·　指纹不全','星门　·　信号衰减','五架同号机　·　残片'][k] : label, 0, 160, 180)
  c.restore()
}

// Reconstruct a still from the same instrument samples as the departing shot.
export function printEvidence(canvas, k, beats) {
  if (!canvas) return
  const c = canvas.getContext('2d'),
    result = Number(canvas.dataset.result)
  const blank = (k === 3 && !result) || (k === 4 && !(result & 1))
  c.scale(2, 2)
  c.fillStyle = c.strokeStyle = k === 3 && blank ? '#ff8868' : accents[k]
  if (blank) c.fillRect(0, 45, 175, 1)
  else trace(c, k, 7.12, 0.46, beats)
}
