// Optional objectives run on the shared simulation clock. One payout per chapter.
export const objectives = [
  ['接回逃生舱', 2, '救援信标已上线，靠近绿色逃生舱'],
  ['穿越星门', 3, '穿过金色星门，重启航道'],
  ['拦截重装舰', 4, '击破带有菱形标记的重装舰'],
  ['护送运输舰', 1, '截住紫色标记的追兵，保护运输舰'],
  ['完美规避', 2, '来弹提示变橙时翻滚，突破时间封锁'],
]
export const introLength = 2.65
export function mission(g) {
  const [name, goal] = objectives[g.stage]
  g.task = { name, goal, value: 0, done: false, failed: false, brief: false, disabled: !!g.opts.mode }
  g.convoy = null
  if (!g.opts.mode && g.stage === 3) g.convoy = { x: -4.5, y: -1, z: 16, hp: 4, flash: 0 }
}
export function progress(g) {
  const m = g.task
  if (m.done || m.failed || m.disabled) return
  m.value++
  if (m.value >= m.goal) {
    m.done = true
    g.score += 4000
    g.focus = 100
    for (const p of g.team) if (p.hp > 0) p.hp = Math.min(p.max, p.hp + 1)
    g.event('reward')
  }
}
export function chapter(g, w, count) {
  if (g.opts.mode || g.opts.range) return
  const s = g.stage
  if (s === 0 && [0, 2, 4, 6, 18, 32, 48, 68, 84].includes(w) && !g.task.done)
    g.drop('pod', [-1.25, 3.6, -4.3, 1.65][(w / 2)%4], w % 4 ? 0.83 : -0.66, 97)
  if (s === 1 && w % (g.task.done?7:2) === 0) {
    for (let j = 0; j < 2; j++)
      g.drop('ring', Math.cos(w * 1.4 + j * 0.8) * 4, Math.sin(w * 0.79 + j * 0.73) * 2.4, 67 + j * 23)
  }
  if (s === 2 && !g.task.done && w % 2 === 1) {
    const a = g.actors.at(-Math.ceil(count / 2))
    Object.assign(a, { kind: 2, marked: true, hp: 18, max: 18, r: 1.28, pattern: 4 })
  }
  if (s === 3 && w % 9 === 3) {
    const a = g.actors.at(-1)
    Object.assign(a, { hunter: true, kind: 3, hp: 9, max: 9, r: 0.93 })
  }
}
export function environment(g, dt) {
  const m = g.task
  if (!m.disabled && !m.brief && g.timer > 2.25) {
    m.brief = true
    g.event('brief', { text: objectives[g.stage][2] })
  }
  if (g.convoy) {
    const c = g.convoy
    c.x = -4.55 + 1.2 * Math.cos(g.timer * 0.54)
    c.y = -1.14 + 1.32 * Math.sin(g.timer * 0.77)
    c.z = 16 + 1.6 * Math.sin(g.timer * 0.43)
    c.flash = Math.max(0, c.flash - dt)
  }
}
export function hunt(g, a) {
  const c = g.convoy
  if (!a.hunter || !c) return
  const factor = Math.max(0, Math.min(1, (62 - a.z) / 39))
  a.x += (c.x - a.x) * factor
  a.y += (c.y - a.y) * factor
  if (a.z <= c.z + 1) {
    c.hp--
    c.flash = 0.36
    a.hp = 0
    a.z = -15
    g.event('intercept', c)
    if (c.hp <= 0) {
      g.convoy = null
      g.task.failed = true
    }
  }
}
export function finishConvoy(g) {
  if (g.convoy && g.convoy.hp > 0) progress(g)
  g.convoy = null
  if (g.stage < 4 && !g.task.disabled && !g.task.done) g.task.failed = true
}

// A crossing is controlled by X/Y separation. Testing on the actual item
// plane keeps the sight accurate when the pilot is high above the camera.
export const pickupRadius = kind=>kind==='ring'?1.85:2.25
export function guidance(g){
  if(g.stage>1 || !g.task || g.task.disabled || g.task.done || g.task.failed || g.boss)return
  const kind=g.stage===0?'pod':'ring'
  let target
  for(const a of g.drops){
    if(a.kind!==kind || a.z<0 || a.z>72 || (target && target.z<=a.z))continue
    target=a
  }
  if(!target)return
  const pilots=[]
  for(const p of g.team){
    if(p.hp<=0 || p.z>target.z+1.5)continue
    const dx=target.x-p.x,dy=target.y-p.y
    pilots.push({slot:p.slot,aligned:Math.hypot(dx,dy)<pickupRadius(kind),angle:Math.atan2(-dy,dx),gap:Math.max(0,target.z-p.z)})
  }
  if(pilots.length)return {target,pilots}
}
