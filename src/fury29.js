import { beamPoint, distance } from './encounters.js'

// Phase II. Reuse the flight hazards so rolling, depth, enemy projectiles,
// shield effects, LAN and cinematic slow time all see one collision clock.
const moves = [
  [
    ['坠轨封锁', '避开残骸，离开原位'],
    ['磁轨闸门', '从两列雷之间穿过'],
    ['天梯崩落', '向上下脱离'],
  ],
  [
    ['双极雷狱', '横移避开闪电'],
    ['雷翼折返', '从光束之间穿过'],
    ['暴风眼', '靠近两道雷墙之间'],
  ],
  [
    ['裂颚', '从两排獠牙间穿过'],
    ['熔脊', '沿斜向空隙穿行'],
    ['吞星', '撤出包围圈'],
  ],
  [
    ['六翼裁决', '翼根留有空隙'],
    ['落羽', '避开两侧扇面'],
    ['日蚀', '离开光翼交点'],
  ],
  [
    ['逆时钟摆', '离开旧航迹'],
    ['分针追刻', '远离双针交点'],
    ['零时回放', '沿新方向脱离'],
  ],
]
export const furyName = (stage, cycle = 0) => moves[stage][cycle % 3][0]
const orders = [
  ['陆遥　它在撕自己的升降轨！当心残骸。','陆遥　轨道两侧全是磁雷。走中间！','陆遥　升降轨整段倒下来了，上下避让！'],
  ['沈砚　双翼在引雷。看准电弧，横向脱离。','沈砚　扫射到头还会折返。留在两束光之间。','沈砚　两道雷墙在收拢，飞进风眼！'],
  ['零七　它冲过来了！两排獠牙中间有道缝。','零七　熔岩沿斜线喷出来了，找空隙穿过去。','零七　它想把我围在里面。趁合拢前冲出去！'],
  ['陆遥　六片光翼都展开了，翼根有缺口。','陆遥　它在向两侧撒光羽。贴中线飞！','陆遥　两翼交点在蓄能，快离开那里！'],
  ['它在重放你的航迹。别走回头路。','沈砚　两根指针会在中间相撞。避开交点！','沈砚　它把航迹倒放了一遍。换个方向走！'],
]
export const furyOrder = (stage, cycle = 0) => orders[stage][cycle % 3]
// Keep cast count independent from the opening so co-op targeting, recovery
// windows and campaign statistics retain their original meaning.
export const furyCycle = (b) => (b?.opening30 || 0) + (b?.fury29 || 0)
const cap = (n, m) => Math.max(-m, Math.min(m, n))

// A full attack comes from the hull, even after the orbital guns are lost.
// Echoes copy just the identifying stroke; the rift director owns their callout.
export function furyCast(g, b, p, stage, cycle, echo = false) {
  const step = cycle % 3,
    turn = cycle % 2 ? -1 : 1
  const [title, hint] = moves[stage][step]
  const slow = [1.18, 1, 0.94][g.opts.difficulty] * (echo ? 1.09 : 1)
  let laserCharge = false
  const deploy = (type, x, y, delay, r, angle = 0, offset = 0, sweep = 0) => {
    const t = delay * slow
    const o = { type, x, y, t, total: t, angle, r, life: 0.13, fury29: stage + 1 }
    if (type >= 5) {
      o.life = type === 6 ? 0.25 : 0.64
      o.origin = [b.x + offset, b.y, b.z]
      o.source = b.id
      o.offset = offset
      o.sweep = sweep
      if (type === 5) laserCharge = true
    }
    g.beams.push(g.uidFor(o))
  }
  const x = cap(p.x, 4.3),
    y = cap(p.y, 1.85)
  const sides = [-1, 1]
  const mine = (dx, dy, delay, r) => deploy(6, dx, dy, delay, r, 0, cap(dx * 0.34, 2.1))
  const ray = (dx, dy, delay, sweep, port, r = 0.76) => deploy(5, dx, dy, delay, r, 0, port, sweep)
  // No destroyed array fires again. The station tears apart its own elevator.
  if (stage === 0) {
    if (step === 0) {
      for (const d of sides)
        for (const j of echo ? [0] : [-1, 1])
          deploy(0, x * 0.65 + d * 2.46, y + j * 1.42, 1.55 + 0.18 * j, 1.33, d)
      mine(p.x, p.y, 2.03, 1.68)
    } else if (step === 1) {
      const gap = cap(p.x + turn * 1.8, 3.8)
      for (const d of sides)
        for (const j of echo ? [0] : [-1, 0, 1]) mine(gap + d * 2.56, j * 2.56, 1.69 + turn * j * 0.21, 1.56)
    } else {
      for (let i = -2; i <= 2; i += echo ? 2 : 1)
        deploy(0, i * 2.85, y + i * turn * 0.32, 1.84 + i * turn * 0.22, 1.52, turn)
      if (!echo) for (const d of sides) mine(d * 3.4, y, 2.51, 2.04)
    }
  }
  // The first discharge is oblique, the second closes the flight lane.
  if (stage === 1) {
    if (step === 0) {
      const center = cap(p.x + p.y * Math.tan(0.4 * turn), 7.3)
      deploy(1, center, 0, 1.62, 0.84, 0.4 * turn)
      if (!echo) deploy(1, x - turn * 2.5, 0, 2.27, 0.84, -0.4 * turn)
      ray(x - turn * 2.85, y, 1.42, 5.7 * turn, 2.32 * turn)
    } else if (step === 1) {
      for (const d of sides) {
        ray(-d * 6.5, y + d * 1.65, 1.34, d * 8.2, -d * 2.48)
        if (!echo) ray(d * 1.7, y + d * 1.65, 1.98, -d * 8.2, d * 2.48)
      }
    } else {
      for (const d of sides) {
        deploy(1, x * 0.64 + d * 3.12, 0, 1.53, 0.84, d * 0.25)
        if (!echo) deploy(1, x * 0.64 + d * 2.26, 0, 2.32, 0.84, -d * 0.2)
      }
    }
  }
  if (stage === 2) {
    if (step === 0) {
      for (const d of sides)
        for (const j of echo ? [0] : [-1, 0, 1])
          mine(x + j * 2.72, 0.54 * y + d * (2.55 - 0.47 * Math.abs(j)), 1.82 - j * turn * 0.24, 1.53)
    } else if (step === 1) {
      for (let i = -2; i <= 2; i += echo ? 2 : 1)
        deploy(2, i * 2.81, turn * i * 1.28, 1.79 + turn * i * 0.24, 1.34, 2 + i)
      if (!echo) mine(p.x, p.y, 2.54, 1.76)
    } else {
      for (let i = 0; i < 6; i += echo ? 3 : 1) {
        const a = (i * Math.PI) / 3
        mine(0.8 * x + 3.1 * Math.cos(a), 0.6 * y + 2.7 * Math.sin(a), 1.52 + i * 0.096, 1.39)
      }
      mine(0.8 * x, 0.6 * y, 2.58, 2.31)
    }
  }
  if (stage === 3) {
    if (step === 0) {
      for (const d of sides) {
        deploy(3, 0.7 * x, 0.6 * y, 1.62, 0.71, d * 0.54)
        if (!echo) ray(0.7 * x + d * 4.32, 0.6 * y, 1.87, -d * 2.25, d * 3.58)
      }
      if (!echo) deploy(3, 0.7 * x, 0.6 * y, 2.35, 0.71, turn * 0.025)
    } else if (step === 1) {
      for (const d of sides)
        for (const j of echo ? [0] : [-1, 0, 1])
          ray(d * (2.1 + j * 0.22), y * 0.45 + j * 2.2, 1.6 + j * turn * 0.22, d * 4.8, d * (3.65 - 0.68 * j))
    } else {
      deploy(3, x, y, 1.46, 0.71, turn * 0.84)
      deploy(3, x, y, 1.98, 0.71, -turn * 0.84)
      ray(x, y, 1.94, 0, 0, 1.6)
    }
  }
  if (stage === 4) {
    const traces = g.traces?.[p.slot] || []
    if (step === 0) {
      const past = traces.at(-6) || p
      for (const [i, pos] of [past, p].entries()) deploy(4, pos.x, pos.y, 1.51 + 0.76 * i, 1.6, i)
      if (!echo) ray(x - turn * 3.2, y, 1.58, turn * 6.4, 0)
    } else if (step === 1) {
      for (const d of sides) {
        ray(d * 6.25, y, d === turn ? 1.42 : 1.91, -d * 6.25, d * 1.85)
        if (!echo) deploy(4, 0, y + d * 1.55, 2.34, 1.38, 1)
      }
    } else {
      const path = [p, traces.at(-4) || p, traces.at(-8) || p]
      const order = echo ? [0, 2, 0] : [0, 1, 2, 1, 0]
      order.forEach((idx, i) => {
        const pos = path[idx]
        if (idx === 2) mine(pos.x, pos.y, 1.42 + i * 0.29, 1.91)
        else deploy(4, pos.x, pos.y, 1.42 + i * 0.29, 1.55, i)
      })
    }
  }
  if (!echo) g.event('warning', { type: stage, laserCharge, text: title + '　' + hint, x: p.x, z: 8 })
  return title
}

// Phase and recoil are functions of sim time, not frame count. A lunge never
// crosses the actors' protected approach depth or snaps back at cast release.
export function furyPose(b, stage) {
  const age = b.t - b.release29
  if (!(age >= 0 && age < 2.1)) return
  const swell = Math.sin((Math.PI * age) / 2.1) ** 2
  const side = furyCycle(b) % 2 ? 1 : -1
  b.z -= swell * [4, 7, 11, 5, 6][stage]
  if (stage === 0) b.y -= 1.12 * swell
  if (stage === 1) b.x += side * 1.88 * swell
  if (stage === 2) b.x *= 1 - 0.68 * swell
  if (stage === 3) b.y += 1.46 * swell
  if (stage === 4) {
    const angle = (2 * Math.PI * age) / 2.1
    b.x += 1.9 * side * Math.sin(angle) * swell
    b.y += 1.24 * Math.cos(angle) * swell
  }
}

// A lightning wall, two rounded blades, and a disc all reduce to capsules.
// Reproject their outline at pilot depth so a wing turning in flight shows
// the collision angle it will have at contact, even during a dive.
const rim = Array.from({ length: 11 }, (_, i) => {
  const a = Math.PI * (i / 10 - 0.5)
  return [Math.cos(a), Math.sin(a)]
})
export function furyFootprint(c, project, { x, y, z, a }, b, col, scale, calm) {
  const time = b.t - z / 23
  if (time <= 0) return
  const fill = Math.max(0, 1 - time / b.total)
  c.save()
  c.shadowBlur = 0
  c.fillStyle = col + '21'
  c.strokeStyle = col
  c.lineWidth = Math.max(1, 1.65 * scale)
  c.globalAlpha = (0.27 + fill * 0.62) * Math.min(1, time / 0.17)
  c.setLineDash([7 * scale, 4 * scale])
  c.lineDashOffset = calm ? 0 : -fill * 36 * scale
  const dx = Math.cos(a),
    dy = Math.sin(a)
  const strip = (start, end, nx, ny) => capsule(c, project, x, y, z, b.r, start, end, nx, ny)
  if (b.type === 1) strip(-9, 9, -dy, dx)
  else if (b.type === 3) {
    strip(-7.1, -1.95, dx, dy)
    strip(1.95, 7.1, dx, dy)
  } else strip(0, 0, 1, 0)
  c.restore()
}

function capsule(c, project, x, y, z, radius, start, end, nx, ny) {
  c.beginPath()
  for (const side of [1, -1])
    for (const [u, v] of rim) {
      const along = (side > 0 ? end : start) + side * radius * u
      const across = side * radius * v
      c.lineTo(...project(x + along * nx - across * ny, y + along * ny + across * nx, z))
    }
  c.closePath()
  c.fill()
  c.stroke()
}

// For rays, only the as-yet unswept portion is dangerous. Recompute both
// ends as the gun moves, including when the pilot moves along the Z axis.
// For a depth charge, slice its collision ellipsoid at this same plane.
export function furyOrdnance(c, project, z, b, col, scale, calm) {
  if (b.t <= -b.life) return
  const ray = b.type === 5
  const start = ray ? beamPoint(b,z,b.t) : b
  const end = ray && b.sweep ? beamPoint(b,z,-b.life) : start
  const span = end.x-start.x
  const dz = ray ? 0 : distance(b, {x:b.x, y:b.y, z}) + b.r
  const r = Math.sqrt(Math.max(0,b.r*b.r-dz*dz))
  if (!r) return
  const firing = b.t <= 0
  const charge = firing ? 1 : 1-b.t/b.total
  const warm = Math.min(1,Math.max(0,1-b.t/1.15))
  const dir = Math.sign(span) || 1
  c.save()
  c.shadowBlur = 0
  c.lineJoin = 'round'
  c.lineWidth = Math.max(1,scale*(firing?2.1:1.7))
  c.globalAlpha = firing ? .96 : .41 + .43*warm
  c.fillStyle = col + (firing ? '25' : '17')
  c.strokeStyle = col
  if (!firing) {
    c.setLineDash([6*scale,4*scale])
    if (!calm) c.lineDashOffset = -charge*scale*26
  }
  capsule(c,project,start.x,start.y,z,r,0,Math.abs(span),dir,0)
  c.setLineDash([])
  if (Math.abs(span)>1.25*r) {
    // Direction follows the physical sweep even on a mirrored return pass.
    const tip = end.x-dir*.1*r
    const back = tip-dir*.56*r
    c.beginPath()
    c.moveTo(...project(back,start.y-.49*r,z))
    c.lineTo(...project(tip,start.y,z))
    c.lineTo(...project(back,start.y+.49*r,z))
    c.stroke()
  }
  // The inner arc fills from the top. At ignition it follows the moving
  // emitter so the pilot can immediately re-enter the cleared side.
  const [cx,cy] = project(start.x,start.y,z)
  const [px,py] = project(start.x+r,start.y,z)
  const size = Math.hypot(px-cx,py-cy)
  if (size>2 && (ray || !firing)) {
    c.strokeStyle = firing ? '#fff1d9' : col
    c.beginPath()
    c.arc(cx,cy,.73*size,-Math.PI/2,Math.PI*(2*charge-.5))
    c.stroke()
  }
  c.restore()
}
