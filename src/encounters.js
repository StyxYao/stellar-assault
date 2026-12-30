import { reprise, voices } from './chorus29.js'
// Hazard geometry is shared by the flight simulation, the threat display and the 3-D renderer.
import { resetPilotCombat } from './arsenal.js'
const cap = (n, m) => Math.max(-m, Math.min(m, n))
export const names = ['轨道残骸', '晶簇放电', '熔岩陨群', '圣翼轮转', '航迹回响', '贯穿光束', '延时炸弹']
export const hints = [
  '残骸正在漂移，绕过碎石',
  '晶柱间即将放电，向两侧避让',
  '熔岩陨群来袭，穿过空隙',
  '留在光翼中央，或从翼尖外侧通过',
  '航迹被记录，离开刚才的位置',
]
export function danger(g, type, p, index = 0) {
  const add = (x, y, t, r, angle = 0) =>
    g.beams.push(g.uidFor({ type, x, y, t, r, angle, total: t, life: 0.13 }))
  const sign = index % 2 ? 1 : -1
  if (type === 0) add(cap(p.x, 6.1), p.y, 2.65, 1.23, sign)
  if (type === 1) add(cap(p.x + p.y * Math.tan(sign * 0.32), 7.5), 0, 2.5, 0.84, sign * 0.32)
  if (type === 2)
    for (let j = -1; j <= 1; j++)
      add(p.x + j * 3.55, cap(p.y + j * 1.25 * sign, 3.6), 2.25 + 0.21 * (j + 1), 0.99, j + 2)
  if (type === 3) add(cap(p.x - 2.6 * sign, 3.2), cap(p.y, 1.4), 3.2, 0.71, sign * 0.21)
  if (type === 4) {
    const list = g.traces?.[p.slot] || []
    const samples = [p, list.at(-3), list.at(-6)].filter(Boolean)
    samples.forEach((v, i) => add(v.x, v.y, 2.12 + 0.43 * i, 1.39, i))
  }
  g.event('warning', { text: hints[type], type, x: p.x, z: 12 })
}
export const specialNames = ['双轨交叉炮', '掠翼扫射', '孵化雷群', '圣羽裁断', '逆时刻印']
export function cast(g, a, p, minor = false) {
  const kind = g.stage,
    cycle = a.castCount || 0
  a.castCount = cycle + 1
  const speed = g.opts.difficulty === 0 ? 1.18 : 1
  let laserCharge = false
  const plan = (type, x, y, offset, wait, r, sweep = 0, emitter = a) => {
    if (type === 5) laserCharge = true
    const t = wait * speed
    g.beams.push(
      g.uidFor({
        type,
        x: cap(x, 7.8),
        y: cap(y, 3.72),
        t,
        total: t,
        life: type === 6 ? 0.28 : 0.54,
        r,
        angle: 0,
        sweep,
        offset,
        origin: [emitter.x + offset, emitter.y, emitter.z],
        minor,
        source: emitter.id,
      }),
    )
  }
  if (minor) {
    if (a.typeId === 11) plan(5, p.x, p.y, 0, 1.59, 0.49)
    else plan(6, p.x, p.y, 0, 1.95, 1.19)
    return
  }
  const sign = cycle % 2 ? -1 : 1
  if (kind === 0) {
    if (a.arrayMask === 0) return
    for (const s of [-1, 1]) {
      const gun = a.arrayMask !== undefined &&
        g.actors.find(o => o.arrayGun && o.hp > 0 && o.side === s)
      if (a.arrayMask !== undefined && !gun) continue
      plan(5, p.x - s * 1.16, p.y, gun ? 0 : s * 4.9, 1.27, 0.76, s * 1.28, gun || a)
    }
  }
  if (kind === 1)
    for (const s of [-1, 1])
      plan(5, p.x - 1.4 * sign, p.y + s * 0.98, s * 2.45, 1.32 + 0.29 * (1 + s), 0.77, 3.65 * sign)
  if (kind === 2)
    for (let j = -2; j <= 2; j++)
      plan(
        6,
        p.x + j * 2.55,
        p.y + 1.53 * Math.sin(j * 1.55 + cycle),
        j * 1.22,
        1.69 + 0.19 * (j + 2),
        1.49,
      )
  if (kind === 3)
    for (let j = -2; j <= 2; j++)
      if (j !== sign)
        plan(5, j * 3.2, p.y + sign * j * 0.58, j * 3.69, 1.42 + 0.13 * Math.abs(j), 1.08, -sign * j * 0.72)
  if (kind === 4) {
    const traces = g.traces[p.slot] || []
    for (let i = 0; i < 3; i++) {
      const pos = traces.at(-1 - i * 3) || p
      plan(6, pos.x, pos.y, 0, 1.38 + i * 0.52, 1.72)
    }
    plan(5, p.x - 2.9 * sign, p.y, 0, 2.15, 0.71, 5.8 * sign)
  }
  g.event('warning', {
    text:
      kind === 0 && (a.arrayMask === 1 || a.arrayMask === 2)
        ? arrayName(a.arrayMask) + '　避开光路'
        : specialNames[kind] +
      ['　离开交点', '　上下换位', '　避开爆炸圈', '　寻找翼间缺口', '　离开旧航迹'][kind],
    type: kind,
    laserCharge,
    z: 8,
    x: p.x,
  })
}
// The rendered ray and collision use the same world-space segment at player depth.
export function beamPoint(b, z, t = b.t) {
  const u = cap(Math.max(0, -t / b.life), 1)
  const x = b.x + b.sweep * u,
    k = Math.min(1, Math.max(0, z / b.origin[2]))
  const f = 1 + 0.023 * b.origin[2],
    target = 1 + 0.023 * z
  return {
    x: (x * (1 - k) + b.origin[0] * f * k) / target,
    y: (b.y * (1 - k) + b.origin[1] * f * k) / target,
  }
}
export function pose(b, t = b.t) {
  let { x, y, angle: a, type } = b
  if (type === 5) return { ...beamPoint(b, 0, t), a: 0, z: 0 }
  if (type === 6) {
    const u = Math.min(1, Math.max(0, t / b.total))
    return {
      x: x + (b.origin[0] - x) * u,
      y: y + (b.origin[1] - y) * u + Math.sin(u * Math.PI) * 2.25,
      a: 0,
      z: b.origin[2] * u,
    }
  }
  if (type === 0) {
    x += a * t * 1.45
    y -= Math.sin(t * 1.3) * 0.66
  }
  if (type === 2) y += t * 1.55
  if (type === 3) a += Math.sign(a) * t * 1.23
  return { x, y, a, z: t * 23 }
}
export function distance(b, p, t = b.t) {
  const { x, y, a } = pose(b, t),
    dx = p.x - x,
    dy = p.y - y
  if (b.type === 5) {
    const q = beamPoint(b, p.z, t)
    return Math.hypot(p.x - q.x, p.y - q.y) - b.r
  }
  if (b.type === 6) return Math.hypot(p.x - b.x, p.y - b.y, p.z * 0.38) - b.r
  if (b.type === 1) return Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) - b.r
  if (b.type === 3) {
    const u = Math.abs(dx * Math.cos(a) + dy * Math.sin(a)),
      v = dy * Math.cos(a) - dx * Math.sin(a)
    return Math.hypot(v, Math.max(0, 1.95 - u, u - 7.1)) - b.r
  }
  return Math.hypot(dx, dy) - b.r
}
export const during = (b, p) => (b.type >= 5 ? b.t : b.t - p.z / 23)
export function forecast(b, p) {
  if (b.type >= 5)
    return Math.min(distance(b, p, 0), distance(b, p, -b.life * 0.5), distance(b, p, -b.life)) < 0
  const t = p.z / 23
  return distance(b, p, t) < 0
}
export function logTrace(g, dt) {
  if ((g.traceDelay -= dt) > 0) return
  g.traceDelay = 0.18
  g.team.forEach((p, i) => {
    const a = g.traces[i]
    a.push({ x: p.x, y: p.y })
    if (a.length > 8) a.shift()
  })
}

export const lessons = [
  ['变向', '用 WASD 或方向键离开起点', '拖动战机离开起点', '左摇杆离开起点'],
  [
    '对准',
    '移向训练靶，让自动火力将它击破',
    '拖向训练靶，保持准星对齐直至击破',
    '移动至训练靶，保持准星对齐直至击破',
  ],
  ['翻滚', '按 Shift 翻滚，尝试躲过训练弹', '点「翻滚」，尝试躲过训练弹', '按 B 翻滚，尝试躲过训练弹'],
  ['纵深', '按 E 突进，观察右侧距离变化', '点「突进」接近目标', '按 X 突进，观察距离变化'],
  ['折时', '按 Q，观察来弹减速', '点「折时」，观察来弹减速', '按 Y，观察来弹减速'],
  ['炸弹', '按空格释放炸弹 / 净空 / 相位', '点「炸弹」释放炸弹 / 净空 / 相位', '按 A 释放炸弹 / 净空 / 相位'],
]
export function academy(g, i, dt) {
  const p = g.team[0],
    l = g.lesson
  l.age += dt
  if (l.pause > 0) {
    l.pause -= dt
    if (l.pause <= 0) {
      l.step++
      l.age = 0
      l.ready = false
      l.next = 0
      p.guard33 = false
      p.cool = p.reheat = p.dash = p.roll = p.z = 0
      resetPilotCombat(p)
      g.focus = 100
      g.slow = 0
      g.shots = []
      g.actors = []
      if (l.step === lessons.length) {
        g.phase = 'trained'
        g.event('trained')
      }
    }
    return
  }
  if (l.step === 1 && !l.ready) {
    const x = p.x > 0 ? -4 : 4,
      y = p.y > 0 ? -1.6 : 1.6
    g.actors.push(g.uidFor({ dummy: true, x, y, z: 31, kind: 2, t: 0, hp: 10, max: 10, r: 1.15, seed: 0 }))
    l.ready = true
  }
  if ((l.step === 2 || l.step === 4) && l.age >= l.next) {
    g.shoot({ x: p.x, y: p.y, z: 36 }, p.x, p.y, 18, 1)
    l.next = l.age + 2.4
  }
  const ok = [Math.hypot(p.x, p.y) > 2, g.kills > 0, p.roll > 0, p.z > 7, g.slow > 0, p.manual > 0]
  if (ok[l.step]) {
    l.pause = l.step === 4 ? 1.95 : 1.05
    g.event('lesson', { x: p.x })
  }
}
// The clock is a containment device. Each liberated memory carries its old signature.
export const riftDuration = 10
export function fracture(g) {
  g.phase = 'rift'
  g.warp = 0
  g.entry = 0
  g.slow = 0
  g.actors = []
  g.beams = []
  g.shots = []
  g.drops = []
  for (const p of g.team) {
    Object.assign(p, { roll: 0, z: 0, depth: 0, dash: 0, cloak: 0, vx: 0, vy: 0, beam: null, laserTick: 0 })
    p.clones = []
    p.odSpawned = false
  }
  g.event('rift', g.boss)
  if (g.opts.cinema === false) assemble(g)
}
export function echoPosition(i, t, b = { x: 0, y: 0, z: 37 }) {
  const a = i * Math.PI * 0.4 + Math.sin(t * 0.52) * 0.38 - 0.46
  return { x: b.x + 4.55 * Math.cos(a), y: b.y + 4.55 * Math.sin(a), z: b.z - 8 }
}
export function assemble(g, fused = !!g.merging) {
  g.merging = false
  g.allies = []
  g.combo = g.freeze = 0
  g.traces = g.team.map(() => [])
  g.traceDelay = 0
  g.anchorTime = g.timer
  g.phase = 'run'
  g.warp = riftDuration
  g.beyond = true
  for (const p of g.team) Object.assign(p, { beam: null, laserTick: 0 })
  const f = [0.72, 1, 1.26][g.opts.difficulty] * (g.team.length === 2 ? 1.62 : 1),
    rush = g.opts.mode === 1,
    // Real rush pilots carry upgraded loadouts through both rift fights.
    crystalHp = g.rush ? 4100 : rush ? 1700 : 4500,
    fusedHp = g.rush ? 4050 : rush ? 2175 : 4613,
    hp = Math.round((fused ? fusedHp : crystalHp) * f),
    shardHP = Math.round((rush ? 71 : 99) * f)
  for (const p of g.team) {
    const keepCloneHp = p.cloneHp
    Object.assign(p, {
      hp: p.hp > 0 ? p.max : 0,
      grace: 2,
      cool: 0,
      reheat: 0,
      x: g.team.length > 1 ? (p.slot ? 2 : -2) : 0,
      y: 0,
    })
    resetPilotCombat(p)
    if (keepCloneHp) p.cloneHp = Math.max(p.cloneHp || 0, keepCloneHp)
  }
  g.focus = 100
  for (const p of g.team)
    Object.assign(p, {
      depth: 0,
      z: 0,
      vx: 0,
      vy: 0,
      roll: 0,
      cloak: 0,
      dash: 0,
      regen: 0,
      fire: 0,
      charge: 0,
      rapid: 0,
      riposte: 0,
      perfect: 0,
    })
  g.boss = g.uidFor({
    x: 0,
    y: 0,
    z: 37,
    kind: 10,
    big: true,
    fractal: true,
    hp,
    max: hp,
    t: 0,
    r: fused ? 2.34 : 2.97,
    fire: fused ? 3.5 : 2.6,
    beam: 3,
    volley: 0,
    seed: 0,
    guard: fused ? 5 : 0,
    crystal: !fused,
    released: [null, null, null, null, null],
    deployed: true,
    cycle: 0,
  })
  g.actors = [g.boss]
  if (!fused) {
    g.event('beyond', g.boss)
    return
  }
  for (let i = 0; i < 5; i++)
    g.actors.push(
      g.uidFor({
        node: true,
        echo: i,
        kind: 9,
        hp: shardHP,
        max: shardHP,
        t: 0,
        seed: i,
        fire: 2 + i,
        r: 1.02,
        ...echoPosition(i, 0),
      }),
    )
  g.event('beyond', g.boss)
}
export function driveFractal(g, b, dt) {
  // Blend back into free flight from the exact position held during the salvo.
  const opening = !b.guard && !b.crystal ? Math.min(1,(b.open28 || 0) + dt/1.15) : 0
  b.open28 = opening
  const ease = opening * opening * (3 - 2 * opening)
  b.x = Math.sin(b.t * 0.76) * (b.crystal ? 2.31 : .42 + 3.13*ease)
  b.y = Math.sin(b.t * 1.15) * (b.crystal ? 1.65 : .22 + 1.43*ease)
  b.z = 36 + Math.sin(b.t * 0.87) * 2.6
  if (b.crystal) {
    if (b.windows)
      b.windows = b.windows.filter((w) => {
        w.eta -= dt
        // A pair is a single leak. Pilots claim it independently. Changing
        // side or leaving the plane cancels dwell, never a prior claim.
        w.taken37 ??= []
        w.hold37 ??= []
        w.side37 ??= []
        for (const p of g.team) {
          const id=p.slot
          if(w.taken37[id]) continue
          const side=p.hp>0 && p.z<1.5 && [-1,1].find(sign=>{
            const q=gap(w.angle,sign)
            return Math.hypot(q.x-p.x,q.y-p.y)<1.12
          })
          if(!side || w.side37[id]!==side) w.hold37[id]=0
          w.side37[id]=side || 0
          if(!side)continue
          w.hold37[id]=Math.min(.38,w.hold37[id]+dt)
          if(w.hold37[id]+1e-8<.38 && w.eta>0)continue
          w.taken37[id]=side
          p.resonance37={at:g.timer,side}
          g.gainOd(p,25)
          p.riposte=Math.max(p.riposte||0,3.15)
          if(side<0)p.rapid=Math.max(p.rapid,5)
          else p.grace=Math.max(p.grace,1.65)
          g.score+=250
          const recover=p.level<5
          if(recover){
            p.level++
            for(const clone of p.clones)clone.power=p.level
          }
          g.event('resonate',{slot:id,type:p.type,x:p.x,y:p.y,z:p.z,side,
            text:(side<0?'超频 5s':'护体 1.65s')+(recover?' · Lv.'+p.level:'')})
        }
        return w.eta>0
      })
    // This halo opens a corridor around the axis shown during the wind-up.
    if ((b.fire -= dt) <= 0) {
      const angle = aperture(b)
      // Two mirrored nine-round fans. At the short axis the full reward
      // circle still clears the collision spheres, including heavy shells.
      for (const side of [-1,1]) for (let i = 0; i < 9; i++) {
        const point = gap(angle + (40 + 12.5*i)*Math.PI/180, side)
        g.shoot(b, point.x, point.y, 19, i === 2 || i === 6 ? 1 : 0)
      }
      b.windows ??= []
      b.windows.push({ angle, eta: b.z / 19 })
      b.volley++
      b.fire = b.rage ? 2.18 : 2.64
    }
    return
  }
  if ((b.beam -= dt) <= 0) {
    const pilots = g.team.filter(p=>p.hp>0)
    const target = pilots[b.cycle % pilots.length]
    if (target) reprise(g,b,target)
    b.cycle++
    b.beam = (b.guard ? 3.65 : b.rage ? 3.28 : 3.52) * [1.14,1,.96][g.opts.difficulty]
  }
  if ((b.fire -= dt) <= 0) {
    const n = b.guard ? 7 : 12
    for (let j = 0; j < n; j++) {
      const u = (j * 2 * Math.PI) / n + b.volley * 0.53
      g.shoot(b, Math.cos(u) * 5.3, Math.sin(u) * 3.04, 18 + 2 * Math.cos(3 * u))
    }
    if (!b.guard) for (const p of g.team) if (p.hp > 0) g.shoot(b, p.x, p.y, 22, 1)
    b.volley++
    b.fire = (b.guard ? 2.23 : b.rage ? 1.19 : 1.74) * [1.3, 1, 0.9][g.opts.difficulty]
  }
}

export const gap = (angle, side) => ({ x: side * 5.7 * Math.cos(angle), y: side * 3.4 * Math.sin(angle) })
export const aperture = (b) => (b.volley * Math.PI) / 4
export function arrayName(mask) {
  return mask === 1 ? '左阵列扫射' : mask === 2 ? '右阵列扫射' : specialNames[0]
}
export const tell = (b) => !b.rage && b.arrayMask === 0 && !(b.special % 2) ? 0 : Math.max(0, 1 - Math.max(0, b.crystal ? b.fire : b.beam) / 1.55)
export const signatures = ['引力抛射', '双极放电', '地幔连落', '圣翼横扫', '航迹复写']
export function incoming(g, b) {
  if (!b.fractal) return g.stage
  if (b.crystal) return 5
  return voices(g,b)[0] ?? 4
}
export function timelineCode(code, index) {
  return (code + [1, 3, 6, 2, 4][index]) % 9
}
export function releasePilot(g, a) {
  const i = a.echo,
    b = g.boss, code = timelineCode(g.team[0].code, i)
  b.released[i] = g.timer
  g.allies.push(
    g.uidFor({
      echo: i,
      code, type: Math.floor(code / 3), slot: 0,
      timeline: true, level: 8, weapon: [0, 1, 2, 3, 0][i],
      x: a.x,
      y: a.y,
      z: a.z,
      age: 0,
      fire: 0.72,
      block: 1.1,
      fromZ: a.z,
      origin28: {x:b.x, y:b.y, z:b.z, t:a.t, angle:Math.atan2(a.y-b.y,a.x-b.x)},
      bank: 0,
    }),
  )
  g.event('join', { index: i, x: a.x, z: a.z })
}
export function flyEchoes(g, dt) {
  const core = g.boss
  const link = core?.fractal && !core.crystal && core.hp>0 && !core.guard && core.stun>0 && g.allies.length===5
  const age = link ? 2.7-core.stun : 0
  const aim = link ? Math.min(1,age*2.6,core.stun*1.8) : 0
  const fire = link && age >= 1.12 && !core.salvo28
  if(fire) {
    core.salvo28 = true
    g.event('converge28', {x:core.x,y:core.y,z:core.z})
  }
  // An ion pulse can free another pilot. Let them enter on the next tick.
  for (let j = 0, n = g.allies.length; j < n; j++) {
    const p = g.allies[j]
    p.age += dt
    p.muzzle37 = Math.max(0, (p.muzzle37 || 0) - dt)
    if (p.beam && (p.beamT -= dt) <= 0) p.beam = null
    const i = p.echo,
      side = i % 2 ? -1 : 1,
      t = p.age,
      arc = Math.min(t / 1.25, 1)
    const lead = g.team.find((q) => q.hp > 0) || g.team[0]
    const x = cap(lead.x * 0.23 + side * (3.55 + (i >> 1) * 1.55) + Math.sin(t * 1.55 + i) * 0.7, 7.65)
    const y = cap(lead.y * 0.32 + [-1.1, -1.3, 1, 1.36, 2.75][i] + 0.51 * Math.cos(t * 2.1), 3.7)
    // Five equidistant approach vectors. Keep a clear sightline to the exposed core.
    const angle = (i*2*Math.PI)/5 + 1.571
    const prev = p.x
    p.x += (x + (6.2*Math.cos(angle)-x)*aim - p.x) * Math.min(1, dt * 4)
    p.y += (y + (3.1*Math.sin(angle)-y)*aim - p.y) * Math.min(1, dt * 4)
    p.bank = cap(((prev - p.x) * 1.8) / Math.max(0.01, dt), 16) * 0.036
    p.z = (p.fromZ - 5) * Math.pow(1 - arc, 3) + 5 + 2 * Math.sin(t * 1.6 + i)
    if ((p.block -= dt) <= 0) {
      const threat = g.shots.find(
        (o) => o.hostile && !o.dead && o.z > p.z && o.z < p.z + 9 && Math.hypot(o.x - p.x, o.y - p.y) < 2.2,
      )
      if (threat) {
        threat.dead = true
        p.block = 2.7
        p.intercept = { x: threat.x, y: threat.y, z: threat.z }
        g.event('parry', p.intercept)
      }
    }
    // Each pilot covers the nearest live seal, then the exposed core.
    // Only seekers can update their heading after leaving a rack.
    if (!core || core.hp <= 0) continue
    let target = core
    if (core.guard) {
      let best = Infinity
      for (const a of g.actors) {
        if (a.echo == null || a.hp <= 0 || a.z <= p.z + 1) continue
        const d = (a.x-p.x)**2 + (a.y-p.y)**2
        if (d < best) { best = d; target = a }
      }
      if (target === core) continue
    }
    const reach = Math.max(6, target.z - p.z - 1)
    p.barrelX = (target.x - p.x) / reach
    p.barrelY = (target.y - p.y) / reach
    if (p.beam) {
      const seg = p.beam.segments[0]
      seg.x = p.x; seg.y = p.y; seg.z = p.z + 1
    }
    p.link28 = link ? Math.min(1, age/.96,Math.max(0,(1.33-age)/.21)) : 0
    if (link && !core.salvo28) continue
    if (!fire) {
      p.fire -= dt
      if (p.fire > 1e-8 || p.age < .7) continue
      // Preserve fractional cooldown at 30/60/120 Hz. Leave extra room
      // for each full seeker's eleven separate trails.
      p.fire += p.weapon === 3 ? .96 : .45 + i * .032
      g.echoSalvo37(p)
      continue
    }
    p.fire = .45 + i * .032
    g.shots.push(
      g.uidFor({
        x: p.x,
        y: p.y,
        z: p.z + 1,
        vx: 64 * p.barrelX,
        vy: 64 * p.barrelY,
        vz: 64,
        weapon: 0,
        kind: Math.floor(p.code / 3),
        timeline: true,
        salvo28: fire,
        launch28: p.z+1,
        charged: false,
        damage: 22,
        r: 0.28,
        owner: 0,
      }),
    )
  }
}
