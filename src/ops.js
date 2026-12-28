// Optional objectives run on the shared simulation clock. One payout per chapter.
export const objectives = [
  ['接回逃生舱', 2, '救援信标已上线，靠近绿色逃生舱'],
  ['穿越星门', 3, '穿过三道金门，接通门内的求救信号'],
  ['拦截重装舰', 4, '击破带有菱形标记的重装舰'],
  ['护送运输舰', 1, '截住紫色标记的追兵，保护运输舰'],
  ['完美规避', 2, '战机两侧亮蓝光时翻滚，突破时间封锁'],
]
export const introLength = 7.6
export function mission(g) {
  const [name, goal] = objectives[g.stage]
  g.task = { name, goal, value: 0, done: false, failed: false, brief: false, disabled: !!g.opts.mode }
  g.convoy = null
  if (!g.opts.mode && g.stage === 3) {
    const max = g.route?.includes('拦截重装舰') ? 5 : 4
    g.convoy = { x: -4.5, y: -1, z: 16, hp: max, max, flash: 0 }
  }
}
export function progress(g) {
  const m = g.task
  if (m.done || m.failed || m.disabled) return
  m.value++
  m.progressAt = g.timer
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
  // Missed capsules used to vanish for the entire last part of a run.
  // Keep one rescue opportunity per six waves after the opening group.
  if (s === 0 && !g.task.done && (w <= 6 ? w%2 === 0 : w%6 === 0)
      && !g.drops.some(a=>a.kind==='pod' && a.z>20))
    g.drop('pod', [-1.25, 3.6, -4.3, 1.65][(w / 2)%4], w % 4 ? 0.83 : -0.66, 97)
  if (s === 1 && w % (g.task.done?7:2) === 0) {
    for (let j = 0; j < 2; j++)
      g.drop('ring', Math.cos(w * 1.4 + j * 0.8) * 4, Math.sin(w * 0.79 + j * 0.73) * 2.4, 67 + j * 23)
  }
  if (s === 2 && !g.task.done && w % 2 === 1) {
    const a = g.actors.at(-Math.ceil(count / 2))
    Object.assign(a, { kind: 2, marked: true, hp: 18, max: 18, r: 1.28, pattern: 4 })
  }
  if (s === 3 && g.convoy && w % 9 === 3) {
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
export const pickupRadius = (kind,stage=1)=>kind==='ring'?(stage===1?2.1:1.85):2.25
// Rescue tractor locks only on a near pass. A gate is fixed architecture:
// grant a small crossing tolerance, never drag the gate across the flight path.
export function assistObjective(g,a,dt) {
  if (g.task.disabled || g.task.done || g.task.failed || a.z > 24 || a.z < 0) return
  if (g.stage !== 0 || a.kind !== 'pod') return
  let best, radius = 3.38
  for (const p of g.team) {
    if (p.hp <= 0 || p.z > a.z + 1.5) continue
    const d = Math.hypot(a.x-p.x,a.y-p.y)
    if (d < radius) {best=p;radius=d}
  }
  if (best) {
    const k=1-Math.exp(-dt*2.55)
    a.x+=(best.x-a.x)*k
    a.y+=(best.y-a.y)*k
  }
}
export function guidance(g,slot){
  if(g.stage>1 || !g.task || g.task.disabled || g.task.done || g.task.failed || g.boss)return
  const kind=g.stage===0?'pod':'ring'
  let target
  for(const a of g.drops){
    if(a.kind!==kind || a.z<0 || a.z>99 || (target && target.z<=a.z))continue
    if (!g.team.some(p=>p.hp>0 && (slot==null || slot===p.slot) && p.z<=a.z+1.5))continue
    target=a
  }
  if(!target)return
  const pilots=[]
  for(const p of g.team){
    if(p.hp<=0 || p.z>target.z+1.5 || (slot!=null && slot!==p.slot))continue
    const dx=target.x-p.x,dy=target.y-p.y
    pilots.push({slot:p.slot,aligned:Math.hypot(dx,dy)<pickupRadius(kind),angle:Math.atan2(-dy,dx),gap:Math.max(0,target.z-p.z)})
  }
  if(pilots.length)return {target,pilots}
}
