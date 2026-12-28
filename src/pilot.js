import { pose } from './encounters.js'
export const keysFor = {
  KeyW: '向上',
  KeyS: '向下',
  KeyA: '向左',
  KeyD: '向右',
  KeyR: '前移 / 加速',
  KeyF: '后撤 / 刹停',
  KeyE: '突进',
  ShiftLeft: '翻滚',
  KeyQ: '折时',
  Space: '炸弹 / Force / 相位',
  KeyC: 'AEGIS 蓄力 / 提前释放',
  KeyV: '切换视角',
  KeyX: '锁定当前弹种',
}
export function codeFor(map, code) {
  return Object.keys(keysFor).find((k) => (map[k] || k) === code) || (code in keysFor ? 'Unbound' : code)
}
export function rebind(map, action, code) {
  if (
    !Object.hasOwn(keysFor, action) ||
    !/^(Key[A-Z]|Digit[0-9]|ShiftLeft|Space)$/.test(code) ||
    code === 'KeyP'
  )
    return false
  const prev = codeFor(map, code)
  if (prev in keysFor) map[prev] = map[action] || action
  map[action] = code
  return true
}
export function keyName(map, code) {
  const id = map?.[code] || code
  return id === 'Space' ? 'SPACE' : id === 'ShiftLeft' ? 'SHIFT' : id.replace(/^(Key|Digit)/, '')
}
export function promptKeys(s, map) {
  if (!map || typeof s !== 'string') return s
  return s.replace(/WASD|Shift|空格|\b[RFEQCV]\b/g, (k) =>
    k === 'WASD'
      ? ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((key) => keyName(map, key)).join(' ')
      : keyName(map, k === '空格' ? 'Space' : k === 'Shift' ? 'ShiftLeft' : 'Key' + k),
  )
}
// Compact positional snapshots: no copies of the scene, sprite data or audio.
const frames = []
let lastSample = -1,
  watch = 0
export function resetRecorder() {
  frames.length = 0
  lastSample = -1
}
export function remember(g, force = false) {
  if (g.orbit || g.lesson || g.phase === 'rift' || g.entry) return
  if (!force && g.time - lastSample < 0.06) return
  if (g.time < lastSample) resetRecorder()
  lastSample = g.time
  const point = (o) => [o.x, o.y, o.z]
  frames.push({
    time: g.time,
    team: g.team.map((p) => [...point(p), p.hp, p.roll, p.shield]),
    shots: g.shots.filter((a) => a.hostile && a.z < 33).map(point),
    foes: g.actors.filter((a) => a.z < 40).map(point),
    danger: g.beams.filter((b) => b.t < 1.4).map((b) => ({ ...b, ...pose(b), angle: pose(b).a })),
  })
  if (frames.length > 50) frames.shift()
}
export const hasLog = () => frames.length > 1
export function replay() {
  const el = document.querySelector('#trace')
  if (!el) return
  const c = el.getContext('2d'),
    end = frames.at(-1).time,
    start = frames[0].time
  const step = (stamp) => {
    if (!el.isConnected) return
    const t = start + Math.min(end - start, ((stamp - watch) / 1600) % (end - start + 1.1))
    const now = frames.find((f) => f.time >= t) || frames.at(-1)
    c.fillStyle = '#030d1b'
    c.fillRect(0, 0, 720, 348)
    const draw = (x, y, r, col) => {
      c.beginPath()
      c.fillStyle = col
      c.arc(360 + x * 39, 174 - y * 37, r, 0, Math.PI * 2)
      c.fill()
    }
    c.strokeStyle = '#163041'
    c.lineWidth = 1
    for (let i = 0; i < 17; i++) c.strokeRect(48 + 39 * i, 36, 0, 276)
    for (let i = 0; i < 9; i++) c.strokeRect(48, 36 + i * 34.5, 624, 0)
    for (const f of frames)
      if (f.time < now.time) f.team.forEach(([x, y], j) => draw(x, y, 2.4, j ? '#ffc15c7c' : '#85ecff7c'))
    for (const b of now.danger) {
      c.save()
      c.translate(360 + b.x * 39, 174 - b.y * 37)
      c.rotate(-b.angle)
      c.fillStyle = '#ff984758'
      if (b.type === 1) c.fillRect(-31, -330, 62, 660)
      else if (b.type === 3) for (const j of [-1, 1]) c.fillRect(j * 75, -26, j * 210, 52)
      else drawLocal()
      function drawLocal() {
        c.beginPath()
        c.arc(0, 0, 39 * b.r, 0, Math.PI * 2)
        c.fill()
      }
      c.restore()
    }
    for (const [x, y, z] of now.foes) draw(x, y, z > 10 ? 4 : 13, '#fb8e38')
    for (const [x, y, z] of now.shots) draw(x, y, z > 12 ? 4 : 10, z > 12 ? '#ff638775' : '#ff576a')
    now.team.forEach(([x, y, z, hp, roll], j) => {
      draw(x, y, roll ? 20 : 13, !hp ? '#fff' : j ? '#ffdb66' : '#80ecff')
      c.fillStyle = '#08101e'
      c.fillText('' + (j + 1), 355 + x * 39, 180 - y * 37)
    })
    c.fillStyle = '#aeeaff'
    c.font = 'bold 17px sans-serif'
    c.fillText(
      '− ' +
        (end - now.time).toFixed(2) +
        ' s       /       ' +
        now.team.map((a, i) => 'P' + (i + 1) + '    机体 ' + a[3] + '    护盾 ' + a[5]).join('      '),
      48,
      24,
    )
    c.fillStyle = '#f6bc64'
    c.fillRect(48, 324, (624 * (now.time - start)) / Math.max(0.01, end - start), 3)
    requestAnimationFrame(step)
  }
  watch = performance.now()
  requestAnimationFrame(step)
}
