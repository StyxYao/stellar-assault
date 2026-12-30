import { knocks } from './signal28.js'
import { campaign37, ease36 } from './transit36.js'

// The campaign clock resumes at 126 s. Only an actual fracture arms
// the choice. A skipped cinematic and a watched one leave the same sky.
export const lock431 = 130.2
// The lamps and the cockpit receiver follow the same clock as the hull code.
export const relay431 = knocks.map((t) => 1.61 + t)
export const detourLines431 = [
  [126.1, 3.9, 0, '陆遥', '主航道封死了。零七，带我们绕过去。', '先确认航道，再把选择交给零七。'],
  [130.3, 3.1, -1, '零七', '下到晶谷。贴着我，别跟反光。', '下到晶谷压低声音，反光两字加重。'],
  [130.3, 3.1, 1, '零七', '上高线。看见塔顶的灯了吗？', '先发出短指令，抬眼寻找灯光。'],
  [133.6, 3.1, -1, '沈砚', '反光里的那架……比你先转弯。', '认出异常时停半拍，最后四字缓慢落下。'],
  [133.6, 3.1, 1, '沈砚', '看见了。它在打我们的返航暗号。', '看见了说得轻，第二句带着疑虑。'],
]
export function detouring431(g) {
  return (
    g?.stage === 1 &&
    g.detour431 != null &&
    g.opts?.cinema &&
    g.timer >= 126 &&
    g.timer < 137 &&
    g.spawnTime === 360 &&
    campaign37(g)
  )
}
export function lead431(g) {
  const pilot = g.team.find((p) => p.hp > 0)
  return (pilot?.x ?? 0) < 0 ? -1 : 1
}
export function detourTick431(g, prev) {
  if (!detouring431(g)) return false
  if (!g.detour431 && g.timer >= lock431) {
    g.detour431 = lead431(g)
    g.event('fold43', { kind: 'seal', index: 1, x: g.detour431 * 4 })
  }
  // Emit on clock crossings so that pause, time dilation and guest replay
  // cannot leave an independent wall-clock sound sequence running.
  if (g.detour431 === 1) {
    for (let i = 0; i < relay431.length; i++) {
      const at = lock431 + relay431[i]
      if (prev < at && g.timer >= at) g.event('relay431', { index: i, x: i < 3 ? 4 : i < 5 ? -3 : 0 })
    }
  } else if (g.detour431 === -1 && prev < lock431 + 0.74 && g.timer >= lock431 + 0.74) {
    g.event('relay431', { index: -1, x: -5 })
  }
  if (g.timer >= lock431 + 0.45) return false
  for (const p of g.team) p.grace = Math.max(p.grace, 1.05)
  for (const a of g.actors) {
    if (Number.isFinite(a.fire)) a.fire = Math.max(a.fire, 1.2)
    if (Number.isFinite(a.beam)) a.beam = Math.max(a.beam, 1.65)
  }
  // Keep the next wave's relative spacing. Do not accumulate overdue spawns.
  g.nextWave = Math.max(g.nextWave, lock431 + 0.55)
  return true
}
export function path431(g, route, motion) {
  if (!detouring431(g) || !g.detour431) return
  const u = (g.timer - lock431) / (137 - lock431)
  const envelope = ease36(u * 5) * ease36((1 - u) * 4)
  const s = g.detour431 * motion * envelope
  route.yaw += s * 0.32 * Math.cos(Math.PI * u)
  route.rise += s * 0.24 * Math.sin(2 * Math.PI * u)
  route.bank -= s * 0.14 * Math.cos(Math.PI * u)
}
export function detourRadio431(g) {
  if (!detouring431(g)) return
  for (const [start, len, dir, who, line] of detourLines431) {
    const age = g.timer - start
    if (age >= 0 && age < len && (!dir || dir === g.detour431)) return [age, [who, line], len]
  }
}
