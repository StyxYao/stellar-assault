import { badge } from './loot.js'
import { movements } from './sortie.js'
import { keyName, promptKeys } from './pilot.js'
import { spoken, radioTimes, riftLines, mergeLines, miniLine } from './story.js'
import { portrait } from './blackbox.js'
import {
  incoming,
  aperture,
  gap,
  tell,
  signatures,
  specialNames,
  names,
  lessons,
  pose,
  forecast,
  during,
} from './encounters.js'
import { project } from './world.js'
import { introLength, guidance } from './ops.js'
import { targets, realTime, approach, meters, sectors, chapters, titles, bosses, bombNames } from './sim.js'
import { BOMB_CAP, cloneCap, forceShieldMax } from './arsenal.js'
const el = document.querySelector('#hud'),
  c = el.getContext('2d'),
  cyan = '#74f4ff',
  amber = '#ffcb77',
  red = '#ff5461',
  white = '#f4faff'
// Two independent reads: OD and stock stay at fixed positions as the
// shield changes state or an entire formation of phantoms joins the player.
function resources(p, left, width) {
  const active = p.odT > 0, bright = p.slot ? amber : cyan
  const size = Math.max(14, Math.min(18, 11 / s))
  const bottom = h - 12 * s, y = bottom - 19 * s
  const od = 'OD ' + (active ? p.odT.toFixed(1) + 's' : Math.floor(p.od) + '%')
  const stock = ['炸弹', '弹仓', '相位'][p.type] + ' ' + p.bombs + '/' + BOMB_CAP[p.type]
  label(od, left, y, size, active ? amber : white, 'left', 'Raj', width * .46)
  label(stock, left+width, y, size, p.bombs ? white : red, 'right', 'Raj', width * .51)
  if (p.type === 1) {
    const broken = p.force === 'broken'
    const caption = broken ? '破盾' : p.force === 'detached' ? '离舰' : p.force === 'returning' ? '回收' : '护盾'
    const value = broken ? Math.max(0,p.forceT).toFixed(1)+'s' : Math.ceil(p.shield)+'/'+forceShieldMax(p)
    label(caption + '  ' + value, left, bottom, size, broken ? red : bright, 'left', 'Raj', width)
  }
  if (p.type === 2) {
    let odClones=0
    for(const clone of p.clones || []) if(clone.od) odClones++
    const n=(p.clones?.length || 0) - odClones
    const count='分身 '+n+'/'+cloneCap(p)+(odClones ? '+'+odClones : '')
    const detail=p.cloak>0?'潜行 '+p.cloak.toFixed(1)+'s':'HP '+p.cloneHp
    label(count, left, bottom, size, bright, 'left', 'Raj', width * .53)
    label(detail, left+width, bottom, size, p.cloak>0 ? amber : white, 'right', 'Raj', width * .45)
  }
}
let settings = {},
  shielded = false,
  stamps = [],
  tail = 1,
  lastBoss
export function setupHUD(options) {
  settings = options
}
export function clearHits() {
  stamps = []
  flash = 0
  left = 0
  tail = 1
  lastBoss = null
}
export function feedback(k, o) {
  if (o.orbit || !['impact', 'explode', 'perfect', 'crack', 'break'].includes(k)) return
  if (k === 'impact' && o.hp <= 0) return
  if (k === 'explode' && o.big) return
  stamps.push({
    k,
    echo: o.echo,
    x: o.x,
    y: o.y,
    z: o.z,
    guard: o.guarded,
    critical: o.critical,
    bonus: o.bounty,
    t: 0,
  })
  if (stamps.length > 20) stamps.shift()
}
function hits(dt) {
  stamps = stamps.filter((a) => {
    a.t += dt
    const u = a.t / (a.k === 'impact' ? 0.15 : 0.59)
    if (u >= 1) return false
    const [x, y] = project(a.x, a.y, a.z, a.echo),
      col = a.guard ? cyan : a.critical ? amber : white
    c.save()
    c.globalAlpha = 1 - u * u
    if (a.k === 'impact' || a.k === 'explode') {
      const r = (7 + 7 * u) * s
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          line(x + r * i, y + r * j, x + r * i * 1.7, y + r * j * 1.7, a.bonus ? amber : col, 2.1)
    }
    if (a.bonus || a.k === 'crack' || a.k === 'perfect') {
      const lift = (27 + (settings.calm ? 0 : 27 * u)) * s
      label(
        a.bonus ? '+' + a.bonus : a.k === 'crack' ? '破甲' : '完美',
        x + 18 * s,
        y - lift,
        a.bonus ? 15 : 17,
        a.bonus ? white : amber,
      )
    }
    c.restore()
    return true
  })
}
let w,
  h,
  s,
  notice = '',
  left = 0,
  flash = 0
export function say(text, d = 1.45) {
  notice = text
  left = d
}
export function hurt(shield = false) {
  shielded = shield
  flash = 0.36
}
function label(t, x, y, size, color = white, align = 'center', font = 'Raj', max = w) {
  c.fillStyle = settings.contrast && color === red ? '#fff260' : color
  c.font = 'bold ' + size * s + 'px ' + font + ', "PingFang SC", sans-serif'
  c.textAlign = align
  c.textBaseline = 'middle'
  if (settings.contrast) {
    c.lineWidth = 3 * s
    c.strokeStyle = '#000a'
    c.strokeText(t, x, y, max)
  }
  c.fillText(t, x, y, max)
}
function line(x, y, X, Y, col, weight = 1) {
  c.strokeStyle = col
  c.lineWidth = weight * s
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(X, Y)
  c.stroke()
}
function bar(x, y, width, val, col, ht = 4) {
  c.fillStyle = '#b4deff40'
  c.fillRect(x, y, width, ht * s)
  c.fillStyle = col
  c.fillRect(x, y, width * Math.max(0, Math.min(1, val)), ht * s)
}
function lock(x, y, r, color) {
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      line(x + i * r, y + j * r, x + i * r * 0.55, y + j * r, color, 1.6)
      line(x + i * r, y + j * r, x + i * r, y + j * r * 0.55, color, 1.6)
    }
}
export function hud(game, state, dt, t) {
  let ratio = Math.min(devicePixelRatio, 1.65)
  w = innerWidth
  h = innerHeight
  s = Math.min(w / 1100, h / 610)
  s = Math.max(s, w < h ? 0.75 : 0.54)
  if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) {
    el.width = Math.round(w * ratio)
    el.height = Math.round(h * ratio)
  }
  c.setTransform(ratio, 0, 0, ratio, 0, 0)
  c.clearRect(0, 0, w, h)
  if (!game || state !== 'play') return
  c.shadowColor = '#000b'
  c.shadowBlur = 4
  const narrow = w < h,
    x = 25 * s,
    y = 26 * s,
    edge = narrow ? Math.min(153 * s, w * 0.5 - x - 68 * s) : 196 * s,
    b = game.boss,
    minis = game.actors.filter((a) => a.mini && a.hp > 0)
  if (game.orbit) {
    orbitHUD(game)
    return
  }
  if (game.phase === 'rift') {
    riftHUD(game)
    return
  }
  if (game.entry > 0) {
    const u = 1 - game.entry / introLength
    c.fillStyle = '#02040b'
    c.fillRect(0, 0, w, h * 0.09)
    c.fillRect(0, h * 0.91, w, h * 0.09)
    const grad = c.createLinearGradient(0, 0, w * 0.65, 0)
    grad.addColorStop(0, '#000615d4')
    grad.addColorStop(1, '#02040d00')
    c.fillStyle = grad
    c.fillRect(0, h * 0.09, w, h * 0.82)
    c.globalAlpha = Math.min(1, u * 5, game.entry * 4)
    const X = w * (0.062 + 0.015 * (1 - u))
    line(X, h * 0.6, X + 55 * s, h * 0.6, red, 3)
    label('CONTACT   /   0' + (game.stage + 1), X, h * 0.566, 14, red, 'left', 'Orbit')
    label(titles[game.stage], X, h * 0.69, 52, white, 'left', 'Raj', w * 0.7)
    label(bosses[game.stage].name, X, h * 0.782, 20, cyan, 'left', 'Orbit', w * 0.8)
    label(navigator.maxTouchPoints ? '轻触跳过' : 'ENTER    跳过', w * 0.94, h * 0.952, 13, white, 'right')
    c.globalAlpha = 1
    if (game.entry < 0.26) {
      c.fillStyle = 'rgba(6,14,32,' + (1 - game.entry / 0.26) + ')'
      c.fillRect(0, 0, w, h)
    }
    return
  }
  if (game.slow > 0) {
    const radial = c.createRadialGradient(w * 0.5, h * 0.45, h * 0.2, w * 0.5, h * 0.45, w * 0.68)
    radial.addColorStop(0, '#6932ff00')
    radial.addColorStop(1, '#7638e693')
    c.fillStyle = radial
    c.fillRect(0, 0, w, h)
  }
  const shadow = c.createLinearGradient(0, 0, 0, h)
  shadow.addColorStop(0, '#000919c9')
  shadow.addColorStop(0.21, '#0000')
  shadow.addColorStop(0.79, '#0000')
  shadow.addColorStop(1, '#000919e8')
  c.fillStyle = shadow
  c.fillRect(0, 0, w, h)
  label(
    game.opts.range
      ? '06   /   光痕试飞'
      : game.lesson
        ? '00   /   试飞场'
        : game.beyond
          ? 'Ω   /   时空之外'
          : '0' + (game.stage + 1) + '   /   ' + sectors[game.stage],
    x,
    y,
    16,
    cyan,
    'left',
  )
  label(String(game.score).padStart(8, '0'), x, y + 26 * s, 21, white, 'left', 'Orbit')
  if (game.combo > 1) label('× ' + game.combo + '   CHAIN', x, y + 53 * s, 17, amber, 'left')
  if (b && b.hp > 0) {
    const yy = narrow ? 104 * s : 28 * s,
      ww = Math.min(w * 0.47, 435 * s)
    label(
      b.fractal
        ? b.crystal
          ? 'I    /    时 空 晶 核'
          : 'II    /    分 形 畸 体'
        : titles[game.stage] + '   /   ' + bosses[game.stage].name,
      w * 0.5,
      yy,
      16,
      white,
      'center',
      'Raj',
      ww,
    )
    if (lastBoss !== b.id) {
      tail = 1
      lastBoss = b.id
    }
    tail = Math.max(b.hp / b.max, tail - dt * 0.047)
    bar(w * 0.5 - ww / 2, yy + 16 * s, ww, tail, '#fff6cf', 6)
    bar(w * 0.5 - ww / 2, yy + 16 * s, ww, b.hp / b.max, b.guard ? cyan : b.rage ? amber : red, 6)
    if (!b.stun) {
      const wind = tell(b)
      if (wind > 0) {
        const num = incoming(game, b),
          time = b.crystal ? b.fire : b.beam
        const y = yy + (b.guard ? 56 : 39) * s
        const txt = b.crystal
          ? '脉冲星环　·　进青框充能'
          : !b.fractal && !(b.special % 2)
            ? specialNames[num]
            : signatures[num]
        label(
          '⚠　' + txt + '   ' + time.toFixed(1) + ' s',
          w / 2,
          y,
          15,
          wind > 0.7 ? red : amber,
          'center',
          'Raj',
          ww,
        )
      }
    }
    if (b.crystal) {
      const current = b.windows?.[0]
      if (current || tell(b) > 0)
        for (const dir of [-1, 1]) {
          const point = gap(current?.angle ?? aperture(b), dir)
          const [px, py] = project(point.x, point.y, 0)
          const u = current ? Math.max(0, current.eta / 2) : 1
          lock(px, py, (16 + 11 * u) * s, cyan)
          if (current) label(current.eta.toFixed(1) + ' s', px, py - 32 * s, 13, cyan)
        }
    }
    if (b.guard || b.stun > 0)
      label(
        b.guard
          ? b.fractal
            ? '先击碎回响　' + b.guard + ' / 5'
            : '护盾核心　' + b.guard + ' / 2'
          : '破盾增伤　' + b.stun.toFixed(1) + ' s',
        w * 0.5,
        yy + 37 * s,
        14,
        b.guard ? cyan : amber,
      )
  }
  if (!(b && b.hp > 0) && minis.length) {
    const pair = minis.length > 1
    const ww = Math.min(w * (narrow ? .435 : pair ? .231 : .36), 305*s)
    const yy = (narrow ? 161 : 26)*s
    for(const [i,m] of minis.slice(0,2).entries()){
      const accent = m.rage ? amber : red
      const mid=w/2+(pair ? (i-.5)*(ww+18*s) : 0)
      const left=mid-ww/2
      const remaining=Math.max(0,m.fire)+Math.max(0,1.05-m.t)
      const danger=remaining<.6
      const tag=['晶格','光矛','环射','雷阵','双螺旋','镜射'][m.miniType-9]
      c.fillStyle='#030b1ad6'
      c.fillRect(left-5*s,yy-14*s,ww+10*s,42*s)
      label((m.rage?'▲ ':'')+tag+'  /  '+m.name,left,yy,14,m.rage?amber:white,'left','Raj',ww-45*s)
      label(remaining.toFixed(1)+' s',mid+ww/2,yy,14,danger?amber:cyan,'right')
      bar(left,yy+12*s,ww,m.hp/m.max,accent,5)
      bar(left,yy+21*s,ww,1-remaining/2,danger?amber:cyan,2)
    }
  } else if (
    !(b && b.hp > 0) &&
    !minis.length &&
    !narrow &&
    !game.lesson &&
    !game.opts.range && !(game.drill>=0) &&
    !radioLive(game)
  ) {
    const remain = Math.max(0, Math.ceil(game.spawnTime - game.timer))
    label(
      game.opts.mode
        ? chapters[game.stage]
        : movements[Math.max(0, game.movement)] +
            '   /   ' +
            Math.floor(remain / 60) +
            ':' +
            String(remain % 60).padStart(2, '0'),
      w / 2,
      y,
      14,
      white,
    )
    bar(w / 2 - 100 * s, y + 16 * s, 200 * s, game.timer / game.spawnTime, cyan, 2)
  }
  const m = game.task
  const approachGuide = game.timer > 1.55 && game.phase === 'run' ? guidance(game) : null
  if (m && !m.disabled && !b && game.timer > 1.55) {
    const Y = y + 85 * s
    label(
      (m.done ? '✓  ' : m.failed ? '×  ' : '') +
        m.name +
        '    ' +
        (game.convoy ? '◆ ' + game.convoy.hp + ' / 4' : m.value + ' / ' + m.goal),
      x,
      Y,
      14,
      m.done ? '#75ffce' : m.failed ? red : cyan,
      'left',
    )
    bar(x, Y + 12 * s, 137 * s, game.convoy ? game.convoy.hp / 4 : m.value / m.goal, '#65e5c5', 2)
  }
  if (approachGuide) {
    for (const [index,guide] of approachGuide.pilots.entries()) {
      const yy=y+(120+index*28)*s, xx=x+13*s
      const ink=guide.aligned?'#92ffbc':guide.slot?amber:cyan
      c.save()
      c.translate(xx,yy)
      c.scale(s,s)
      c.fillStyle='#031020dc'
      c.fillRect(-13,-12,137,24)
      c.strokeStyle=ink
      c.lineWidth=2.3
      c.beginPath()
      if(guide.aligned){
        c.moveTo(-6,-1)
        c.lineTo(-1,4)
        c.lineTo(6,-5)
      }else{
        c.rotate(guide.angle)
        c.moveTo(-7,0)
        c.lineTo(7,0)
        c.moveTo(1,-6)
        c.lineTo(7,0)
        c.lineTo(1,6)
      }
      c.stroke()
      c.restore()
      const caption=(game.team.length>1?'P'+(guide.slot+1)+'  ':'')+(guide.aligned?'对准':'修正')
      label(caption,xx+14*s,yy,15,ink,'left')
      label(Math.round(guide.gap*meters)+' m',xx+116*s,yy,15,white,'right')
    }
  }
  if (game.convoy) {
    const a = game.convoy,
      [u, v] = project(a.x, a.y, a.z, a.echo)
    label('运输舰', u, v - 53 * s, 12, a.flash ? red : '#66fede')
    bar(u - 27 * s, v - 44 * s, 54 * s, a.hp / 4, cyan, 2)
  }
  if (game.phase === 'run') {
    const X = w * 0.5,
      Y = h - (narrow ? 34 : 22) * s
    label(
      game.slow
        ? '折时　' + game.slow.toFixed(1) + ' s'
        : (navigator.maxTouchPoints ? '' : keyName(settings.binds, 'KeyQ') + '   ') +
            '折时    ' +
            Math.floor(game.focus) +
            '%',
      X,
      Y - 6 * s,
      13,
      game.focus >= 100 ? '#e4c5ff' : white,
    )
    bar(X - 58 * s, Y + 7 * s, 116 * s, game.slow ? game.slow / 2.35 : game.focus / 100, '#cf90ff', 3)
  }
  const locks = game.team.map((p) => (p.hp > 0 ? targets(game, p) : []))
  for (let a of game.actors) {
    if (a.flank && a.t < 0.95) {
      let sign = a.flank,
        xx = sign === 1 ? w * 0.894 : w * 0.106,
        yy = h * 0.5
      const slide = (a.t % 0.46) / 0.46
      for (let j = 0; j < 3; j++) {
        let i = xx + sign * (j - slide) * 11 * s
        for (let d of [-1, 1]) line(i, yy, i + sign * 6 * s, yy + d * 9 * s, amber, 1.7)
      }
      label('侧翼', xx, yy + 22 * s, 11, amber)
    }
    if (a.z < 2 || a.z > 100) continue
    const [u, v] = project(a.x, a.y, a.z, a.echo),
      r = Math.abs(project(a.x + a.r, a.y, a.z, a.echo)[0] - u)
    if (a.echo !== undefined) {
      const col = ['#ff9578', '#ddabff', '#ffb668', '#ffdf88', '#92f8ff'][a.echo]
      const sy = Math.max(90 * s, v - r - 21 * s)
      c.fillStyle = '#050919de'
      c.fillRect(u - 37 * s, sy - 8 * s, 74 * s, 16 * s)
      label(titles[a.echo], u, sy, 12, col)
      if (!locks.some((l) => l.includes(a))) bar(u - 16 * s, v - r - 10 * s, 32 * s, a.hp / a.max, col, 2)
    }
    if (!a.big && a.fire > 0 && a.fire < 0.44 && a.z > 12 && a.z < 75 && !a.dummy && !a.node) {
      c.beginPath()
      c.arc(u, v, Math.max(r, 11 * s) + 8 * s, -Math.PI * 0.5, Math.PI * (1.5 - a.fire * 4.54))
      c.strokeStyle = settings.contrast ? '#ffef5e' : red
      c.lineWidth = 2.3 * s
      c.stroke()
    }
    if (a.scout && a.z < 55 && !a.marked)
      line(u - 7 * s, v + r + 5 * s, u + 7 * s, v + r + 5 * s, '#cb8aff', 2)
    if (a.dummy) label('训练靶', u, v - r - 22 * s, 16, cyan)
    if (a.hunter || a.marked) {
      const col = a.hunter ? '#fb79ff' : amber
      for (let j of [-1, 1])
        for (let k of [-1, 1]) line(u + j * (r + 8 * s), v, u, v + k * (r + 8 * s), col, 1.65)
    }
    let focus = locks.some((list) => list.includes(a))
    if (focus) {
      lock(u, v, Math.max(15 * s, r * 1.13), amber)
      if (!a.big) bar(u - 15 * s, v - r - 7 * s, 30 * s, a.hp / a.max, amber, 2)
    } else if (a.node) {
      lock(u, v, Math.max(16 * s, r * 1.2), cyan)
    } else if (!a.big) {
      line(u - 4 * s, v - r - 6 * s, u, v - r - 2 * s, red, 2)
      line(u, v - r - 2 * s, u + 4 * s, v - r - 6 * s, red, 2)
    }
  }
  const primary = locks[0]?.[0] || locks[1]?.[0]
  if (!narrow && game.phase === 'run') depthGauge(game, primary)
  for (let p of game.team) {
    if (p.hp <= 0) continue
    let imminent = null
    for (let o of game.shots) {
      if (!o.hostile || o.z > p.z + 24) continue
      let a = approach(p, o, game.slow)
      if (!a || a.t > 0.82 || a.d > 1.6 || a.t >= (imminent?.t ?? 1)) continue
      imminent = a
    }
    if (imminent) {
      const a = imminent,
        [u, v] = project(a.x, a.y, a.z, a.echo),
        danger = a.t < 0.26,
        col = danger ? amber : red
      c.strokeStyle = col
      c.lineWidth = 2 * s
      c.beginPath()
      c.arc(u, v, (13 + a.t * 28) * s, 0, Math.PI * 2)
      c.stroke()
      c.beginPath()
      c.arc(u, v, (18 + a.t * 28) * s, -Math.PI / 2, -Math.PI / 2 + a.t * 7.66)
      c.stroke()
      label(danger ? '翻滚' : a.t.toFixed(2) + ' s', u, v - (32 + a.t * 28) * s, 12, col)
    }
  }
  for (const b of game.beams) {
    const pos = pose(b),
      [u, v] = project(pos.x, pos.y, pos.z)
    const col = ['#ffdb94', '#e4aaff', '#ffad67', '#ffe991', '#88faff', '#ff4874', '#ffc062'][b.type]
    for (const p of game.team) {
      if (p.hp <= 0) continue
      const eta = realTime(during(b, p), game.slow)
      if (eta <= 0 || eta > 1.5 || !forecast(b, p)) continue
      const [px, py] = project(p.x, p.y, p.z)
      const a = eta < 0.26 ? amber : col
      c.strokeStyle = a
      c.lineWidth = 2 * s
      c.beginPath()
      c.arc(px, py, 42 * s, -Math.PI * 0.5, -Math.PI * 0.5 + (eta / 1.5) * Math.PI * 2)
      c.stroke()
      label(eta < 0.26 ? '翻滚' : names[b.type] + '  ' + eta.toFixed(1) + ' s', px, py - 56 * s, 13, a)
    }
    if (b.type >= 5) {
      const [cx, cy] = project(b.x, b.y, 0),
        rr = Math.max(8, Math.abs(project(b.x + b.r, b.y, 0)[0] - cx))
      c.save()
      c.strokeStyle = col
      c.lineWidth = 2 * s
      c.setLineDash([5 * s, 5 * s])
      c.beginPath()
      c.arc(cx, cy, rr, 0, Math.PI * 2)
      c.stroke()
      c.setLineDash([])
      if (b.type === 5 && b.sweep) {
        const [ex, ey] = project(b.x + b.sweep, b.y, 0)
        line(cx, cy, ex, ey, col, 1.3)
      }
      c.beginPath()
      c.arc(cx, cy, rr * 0.83, -Math.PI * 0.5, Math.PI * (1.5 - 2 * Math.max(0, b.t / b.total)))
      c.stroke()
      c.restore()
      continue
    }
    if (b.t > 1.03 && (b.type !== 2 || b.angle === 2) && (b.type !== 4 || !b.angle)) {
      label(names[b.type], u, v - 33 * s, 12, col)
    }
  }
  for (let a of game.drops) {
    let [u, v] = project(a.x, a.y, a.z, a.echo)
    const top = project(a.x, a.y + (a.kind === 'ring' ? 2.1 : 0.92), a.z)[1]
    if (a === approachGuide?.target) {
      const col=approachGuide.pilots.some(p=>p.aligned)?'#92ffbc':a.kind==='ring'?amber:cyan
      const r=Math.max(Math.abs(top-v)+6*s,19*s)
      for(const side of [-1,1]){
        line(u+side*r,v,u+side*(r+6*s),v-6*s,col,2)
        line(u+side*r,v,u+side*(r+6*s),v+6*s,col,2)
      }
    }
    badge(c, a.kind, u, v, a.z, s, narrow, settings.calm ? 0 : t, Math.abs(top - v))
  }
  for (const a of game.allies || []) {
    if (game.phase !== 'run') continue
    const [x, y] = project(a.x, a.y, a.z, a.echo)
    const r = Math.max(12 * s, Math.abs(y - project(a.x, a.y + 0.64, a.z)[1]))
    line(x - 6 * s, y - r - 6 * s, x, y - r, cyan, 2)
    line(x, y - r, x + 6 * s, y - r - 6 * s, cyan, 2)
    if (!narrow || a.age < 2)
      label('07 · ' + ['α', 'β', 'γ', 'δ', 'ε'][a.echo], x, y - r - 16 * s, 12, cyan)
  }
  if (game.allies?.length) {
    label('友机  ' + game.allies.length + ' / 5', x, y + (game.combo > 1 ? 76 : 54) * s, 14, cyan, 'left')
  }
  for (let p of game.team) {
    if (p.hp > 0) {
      const target = locks[p.slot][0],
        z =
          target?.z ??
          Math.max(p.z + 9, Math.min(55, ...game.actors.filter((a) => a.z > p.z + 2).map((a) => a.z)))
      let [u, v] = project(p.x, p.y, z),
        [px, py] = project(p.x, p.y, p.z)
      if (target) {
        const [x0, y0] = project(target.x, target.y, target.z, target.echo)
        const r = Math.abs(project(target.x + target.r, target.y, target.z, target.echo)[0] - x0)
        const dir = x0 > w * 0.74 ? -1 : 1,
          bx = x0 + dir * (r + 18 * s),
          by = y0 - r * 0.64 - 10 * s
        if (target === primary && (!p.slot || !locks[0]?.[0])) {
          line(x0 + dir * r, y0 - r * 0.64, bx, by, amber, 1)
          line(bx, by, bx + dir * 49 * s, by, amber, 1)
          label(Math.round((z - p.z) * meters) + ' M', bx + dir * 24 * s, by - 9 * s, 13, amber)
        }
      }
      if (!narrow) {
        for (let i = 0; i < 3; i++) {
          const q = p.z + (z - p.z) * (0.14 + 0.16 * i)
          const [x, y] = project(p.x, p.y, q)
          c.fillStyle = p.slot ? '#ffd08c99' : '#91f5ff9c'
          c.fillRect(x - s, y - s, 2 * s, 2 * s)
        }
      }
      c.strokeStyle = p.slot ? amber : cyan
      c.lineWidth = 1.3 * s
      c.beginPath()
      c.arc(u, v, 12 * s, 0, Math.PI * 2)
      c.stroke()
      line(u - 19 * s, v, u - 7 * s, v, c.strokeStyle, 1.6)
      line(u + 19 * s, v, u + 7 * s, v, c.strokeStyle, 1.6)
      line(u, v - 18 * s, u, v - 7 * s, c.strokeStyle, 1.6)
      line(u - 1, v, u + 1, v, white, 2.4)
      if (p.riposte) label('反击', px, py - 64 * s, 12, amber)
      if (game.team.length > 1) label('P' + (p.slot + 1), px, py - 46 * s, 12, p.slot ? amber : cyan)
      if (p.type === 1 && p.charge > 0) {
        const loaded=p.charge>=1
        bar(px-29*s,py+36*s,58*s,p.charge,loaded?white:amber,4)
        label(loaded?'满蓄力':Math.floor(p.charge*100)+'%',px,py+51*s,13,loaded?white:amber)
      }
    }
    let l = p.slot && (narrow || navigator.maxTouchPoints) ? w - x - edge : x + p.slot * (edge + 30 * s),
      bot = h - 25 * s
    label(
      'P' +
        (p.slot + 1) +
        '   ' +
        (p.hp > 0
          ? (p.weapon
              ? ['', '散射', '光束', '追踪'][p.weapon]
              : ['VECTOR', 'AEGIS', 'PHANTOM'][p.type]) +
            '   LV.0' +
            p.level
          : '离线'),
      l,
      bot - 51 * s,
      15,
      p.slot ? amber : cyan,
      'left',
      'Raj',
      edge,
    )
    for (let n = 0; n < p.max; n++) {
      c.fillStyle = n < p.hp ? (p.hp < 2 ? red : white) : '#ffffff40'
      c.fillRect(l + (n * edge) / p.max, bot - 37 * s, edge / p.max - 3, 6 * s)
    }
    bar(l, bot - 24 * s, edge, p.odT > 0 ? p.odT / 5 : p.od / 100, p.odT > 0 ? amber : cyan)
    resources(p, l, edge)
  }
  if (!narrow && navigator.maxTouchPoints === 0) {
    let p = game.team[0]
    label(
      keyName(settings.binds, 'KeyE') + '   ' + (p.reheat ? '突进  ' + p.reheat.toFixed(1) : '突进就绪'),
      w - x,
      h - 74 * s,
      14,
      cyan,
      'right',
    )
    label(
      keyName(settings.binds, 'ShiftLeft') + '   ' + (p.cool ? '翻滚  ' + p.cool.toFixed(1) : '翻滚就绪'),
      w - x,
      h - 49 * s,
      15,
      white,
      'right',
    )
    if (!game.lesson)
      label(
        promptKeys('R / F   纵深   ', settings.binds) + Math.round(p.depth * 4) + ' M',
        w - x,
        h - 99 * s,
        13,
        white,
        'right',
      )
    label(keyName(settings.binds, 'Space') + '   ' + bombNames[p.type], w - x, h - 25 * s, 16, amber, 'right')
  }
  hits(dt)
  const over = game.team.find((p) => p.odT > 0)
  if (over && game.phase === 'run') {
    const X = 26 * s,
      Y = 144 * s
    label('OVERDRIVE   /   ' + over.odT.toFixed(1) + ' s', X, Y, 17, amber, 'left')
    bar(X, Y + 13 * s, 137 * s, over.odT / 5, amber, 3)
  }
  if (game.lesson) {
    const l = game.lesson,
      q = lessons[l.step]
    if (q)
      caption(
        '0' + (l.step + 1) + '  /  06     ' + q[0],
        l.pause > 0
          ? '✓  通过'
          : q[
              navigator.maxTouchPoints
                ? 2
                : Array.from(navigator.getGamepads?.() || []).some(Boolean)
                  ? 3
                  : 1
            ],
        h * 0.188,
        1,
      )
  } else if (!game.opts.mode && !game.opts.practice && !b && game.phase === 'run') radio(game)
  if (game.drill>=0) {
    label('SIM  0'+(game.drill+1)+'   /   '+game.drillTime.toFixed(2)+' s',x,y+87*s,15,amber,'left')
  } else if (!game.opts.range && !game.lesson && game.timer < 1.55 && !b) {
    label(sectors[game.stage], w / 2, h * 0.235, 30, white)
    label('S E C T O R    0' + (game.stage + 1), w / 2, h * 0.235 - 29 * s, 14, cyan)
  }
  if (left > 0 && !game.lesson) {
    left -= dt
    label(
      notice,
      w * 0.5,
      h * (game.timer < 1.55 && !b ? 0.136 : 0.185),
      19,
      amber,
      'center',
      'Raj',
      w * 0.78,
    )
  }
  if (game.phase === 'exit' && game.outro < 1.35) {
    if (game.beyond) {
      c.fillStyle = 'rgba(1,3,12,' + 0.86 * Math.min(1, (1.35 - game.outro) * 1.68) + ')'
      c.fillRect(0, 0, w, h)
      label('时 间 解 封', w * 0.5, h * 0.46, 39, white)
      label('00  :  00  :  01     /     HOME', w * 0.5, h * 0.56, 16, amber, 'center', 'Orbit', w * 0.86)
    } else label('航 道 肃 清', w * 0.5, h * 0.38, 39, white)
  }
  if (flash > 0) {
    flash -= dt
    c.strokeStyle =
      (shielded ? 'rgba(65,221,255,' : 'rgba(255,46,33,') + flash * (settings.calm ? 0.7 : 2) + ')'
    c.lineWidth = 29 * s
    c.strokeRect(0, 0, w, h)
  }
}

function depthGauge(g, focus) {
  const x = w - 32 * s - (document.querySelector('.trimTouch.padRight') ? Math.max(64, w * 0.082) : 0),
    base = h * 0.695,
    L = h * 0.4,
    y = (z) => base - z * 0.01 * L
  c.save()
  c.shadowBlur = 1
  const shade = c.createLinearGradient(x - 70 * s, 0, w, 0)
  shade.addColorStop(0, '#00122500')
  shade.addColorStop(1, '#02091ac4')
  c.fillStyle = shade
  c.fillRect(x - 70 * s, y(110), 102 * s, L * 1.26)
  line(x, y(100), x, base, '#bfd9ed88')
  label('距离 / M', x + 9 * s, y(100) - 18 * s, 10, '#b5cedc', 'right')
  for (let j = 0; j <= 20; j++) {
    let v = y(j * 5)
    line(x, v, x - (j % 5 ? 3 : 7) * s, v, '#bed4e9b3')
    if (!(j % 5)) label(j * 20, x - 11 * s, v, 11, '#b7c8db', 'right')
  }
  for (let a of g.actors) {
    const v = y(a.z)
    if (a.z < 0) continue
    if (a === focus || a.big) lock(x + 8 * s, v, 5 * s, amber)
    c.fillStyle = a === focus ? amber : red
    c.fillRect(x + 5 * s, v - 1.5 * s, 6 * s, 3 * s)
  }
  for (let a of g.drops) line(x + 1, y(a.z), x + 4 * s, y(a.z), cyan, 2)
  for (let p of g.team)
    if (p.hp > 0) {
      let col = p.slot ? amber : cyan,
        v = y(p.z)
      line(x - 6 * s, v, x + 14 * s, v, col, 2)
      if (p.z > 1) label('+' + Math.round(p.z * meters), x + 9 * s, base + 15 * s, 12, col, 'right')
    }
  c.restore()
}

function caption(by, text, y, alpha) {
  c.save()
  const width = Math.min(w * 0.86, 525 * s)
  const bg = c.createLinearGradient(w / 2 - width / 2, 0, w / 2 + width / 2, 0)
  for (const [i, col] of [
    [0, '#01061500'],
    [0.19, '#010615d7'],
    [0.81, '#010615d7'],
    [1, '#01061500'],
  ])
    bg.addColorStop(i, col)
  c.fillStyle = bg
  c.globalAlpha = alpha
  c.fillRect(w / 2 - width / 2, y - 31 * s, width, 60 * s)
  label(by, w * 0.5, y - 15 * s, 12, cyan)
  label(
    promptKeys(text, settings.binds),
    w * 0.5,
    y + 8 * s,
    settings.large ? 22 : 17,
    white,
    'center',
    'Raj',
    width * 0.9,
  )
  c.restore()
}
const cast = new Image()
cast.src = ASSETS.cast
function transmission(by, text, y, alpha, age, duration) {
  if (!settings.faces || !cast.naturalWidth) return caption(by, text, y, alpha)
  const role = portrait(by)
  const col = ['#63edff', '#ffcc86', '#d3abff', '#ff996b'][role]
  const unit = Math.min(Math.max(s, .78), w / 502),
    box = unit * (settings.large ? 492 : 462),
    height = unit * 78
  c.save()
  c.globalAlpha *= Math.max(0, alpha)
  c.translate((w - box) / 2 - (settings.calm ? 0 : 16 * unit * (1 - alpha) ** 2), y - height / 2)
  const r = height - 4 * unit
  const back = c.createLinearGradient(0, 0, box, 0)
  back.addColorStop(0, '#020813fd')
  back.addColorStop(0.75, '#051224e8')
  back.addColorStop(1, '#061120aa')
  c.fillStyle = back
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(box - 13 * unit, 0)
  c.lineTo(box, 13 * unit)
  c.lineTo(box, height)
  c.lineTo(0, height)
  c.fill()
  const size = cast.naturalWidth / 2
  c.shadowBlur = 0
  c.drawImage(
    cast,
    (role % 2) * size + 1,
    Math.floor(role / 2) * size + 1,
    size - 2,
    size - 2,
    2 * unit,
    2 * unit,
    r,
    r,
  )
  c.fillStyle = '#00162c25'
  for (let j = 2; j < 76; j += 3) c.fillRect(2 * unit, j * unit, r, unit * 0.72)
  c.fillStyle = col
  c.fillRect(0, 0, unit * 2, height)
  c.fillRect(0, height - unit * 1.4, box * (1 - age / duration), unit * 1.4)
  const x = height + 13 * unit,
    ratio = unit / s
  label(by, x, 22 * unit, 14 * ratio, col, 'left', 'Raj', box * 0.45)
  label(text, x, 51 * unit, (settings.large ? 21 : 17) * ratio, white, 'left', 'Raj', box - x - 11 * unit)
  label(
    ['CONTROL', 'PILOT 07', 'ECHO', 'ARK'][role],
    box - 46 * unit,
    22 * unit,
    9 * ratio,
    col,
    'right',
    'Orbit',
    box * 0.24,
  )
  for (let j = 0; j < 4; j++)
    c.fillRect(box - (38 - j * 5) * unit, (26 - 2 * j) * unit, 3 * unit, (4 + 2 * j) * unit)
  c.restore()
}
function debrief(g) {
  const cue=g.sceneCue
  if (cue?.kind !== 'miniClear' || cue.stage!==g.stage) return null
  const age=g.timer-cue.at-.65
  return age>=0 && age<4.1 ? [age,miniLine(g.stage,cue.group)] : null
}
function radioLive(g) {
  return (
    !g.lesson &&
    !g.opts.mode &&
    !g.opts.practice &&
    !g.boss &&
    g.phase === 'run' &&
    (debrief(g) || radioTimes(g).some((at) => g.timer > at && g.timer < at + 4.1))
  )
}
function radio(g) {
  const cue = radioTimes(g)
  const rx=debrief(g)
  const y=w<h ? h*.73 : g.actors.some(a=>a.mini && a.hp>0) ? 102*s : 47*s
  if (rx && !cue.some(at=>g.timer>at && g.timer<at+4.1)) {
    const [d,row]=rx
    return transmission(...row,y,Math.min(1,d*5,(4.1-d)*5),d,4.1)
  }
  cue.forEach((at, i) => {
    const d = g.timer - at
    if (d > 0 && d < 4.1)
      transmission(...spoken(g, i), y, Math.min(1, d * 5, (4.1 - d) * 5), d, 4.1)
  })
}
function riftHUD(g) {
  const t = g.warp,
    fade = Math.min(1, t * 3, (10 - t) * 2)
  c.fillStyle = '#010208'
  c.fillRect(0, 0, w, 0.097 * h)
  c.fillRect(0, 0.903 * h, w, h * 0.097)
  c.globalAlpha = fade
  label(
    g.merging ? '02    /    CONVERGENCE' : '01    /    BEYOND THE LAST SECOND',
    w * 0.05,
    h * 0.05,
    12,
    cyan,
    'left',
    'Orbit',
    w * 0.64,
  )
  label(navigator.maxTouchPoints ? '轻触跳过' : 'ENTER   跳过', w * 0.95, h * 0.95, 13, white, 'right')
  if (t < 7) {
    const i = t < 2.8 ? 0 : t < 5.5 ? 1 : 2
    const age = t - [0, 2.8, 5.5][i],
      len = [2.8, 2.7, 1.5][i]
    transmission(
      ...(g.merging ? mergeLines : riftLines)[i],
      h * 0.816,
      Math.min(1, age * 8, (len - age) * 7),
      age,
      len,
    )
  } else {
    const X = w * 0.058
    line(X, h * 0.625, X + 64 * s, h * 0.625, amber, 3)
    label(
      g.merging ? 'II    /    THE FRACTAL ANOMALY' : 'I    /    THE WITNESS',
      X,
      h * 0.586,
      14,
      amber,
      'left',
      'Orbit',
      w * 0.75,
    )
    label(g.merging ? '分形畸体' : '时空晶核', X, h * 0.71, 53, white, 'left', 'Raj', w * 0.7)
    label(
      g.merging ? '解开五重花环，让另一条航线的你归队' : '它在注视你　 /　 回到零纵深，穿过青框充能',
      X,
      h * 0.806,
      16,
      cyan,
      'left',
      'Raj',
      w * 0.85,
    )
  }
  c.globalAlpha = 1
}

function orbitHUD(g) {
  const { cos, sin } = Math
  const o = g.orbit,
    p = g.team[0]
  const bg = c.createLinearGradient(0, 0, 0, h)
  for (const [x, col] of [
    [0, '#030818ee'],
    [0.26, '#02061700'],
    [0.69, '#00000000'],
    [1, '#030917dc'],
  ])
    bg.addColorStop(x, col)
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  for (const a of o.points || []) {
    const x = a.x * w,
      y = a.y * h,
      active = a.id === o.lock,
      b = a.name
    const col = b ? (a.id === 102 ? amber : cyan) : active ? amber : red
    if (!a.visible) {
      if (!b) continue
      c.save()
      c.translate(x, y)
      c.rotate(a.angle)
      for (let j of [-1, 1]) line(0, 0, -10 * s, j * 7 * s, col, 2)
      c.restore()
    } else if (!b) {
      if (active) {
        lock(x, y, 19 * s, col)
        bar(x - 17 * s, y - 24 * s, 34 * s, a.hp / 7, col, 2)
      } else {
        line(x - 5 * s, y - 12 * s, x, y - 7 * s, col, 2)
        line(x + 5 * s, y - 12 * s, x, y - 7 * s, col, 2)
      }
    } else {
      c.beginPath()
      c.arc(x, y, 18 * s, 0, 2 * Math.PI)
      c.strokeStyle = col
      c.lineWidth = 1.2 * s
      c.stroke()
      if (a.capture) {
        c.beginPath()
        c.arc(x, y, 24 * s, -Math.PI / 2, Math.PI * (2 * a.capture - 0.5))
        c.lineWidth = 4 * s
        c.stroke()
      }
    }
    if (b)
      label(a.name + '  ' + a.d + ' M', x, y + (a.visible ? -30 : 17) * s, a.id === o.to ? 14 : 12, col)
  }
  label('日冕航线　/　' + o.collected + ' · 03', 26 * s, 29 * s, 16, cyan, 'left')
  label(('000000' + g.score).slice(-7), 26 * s, 55 * s, 19, white, 'left', 'Orbit')
  const mid = w / 2
  if (w > h) {
    const yaw = (o.yaw * 180) / Math.PI
    for (let j = -7; j <= 7; j++) {
      const v = (j + Math.floor(yaw / 5)) * 5,
        u = mid + (v - yaw) * 4 * s
      line(u, 22 * s, u, (v % 15 ? 26 : 31) * s, cyan)
      if (!(v % 15)) label(((v % 360) + 360) % 360, u, 42 * s, 11, white)
    }
    label('▼', mid, 14 * s, 11, amber)
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    line(
      mid + 9 * s * cos(a),
      h * 0.512 + 9 * s * sin(a),
      mid + 17 * s * cos(a),
      h * 0.512 + 17 * s * sin(a),
      o.lock ? amber : cyan,
      1.7,
    )
  }
  label(
    o.threat
      ? '来弹接近　/　翻滚'
      : o.hold
        ? o.notice
        : o.mode
          ? '选择撤离点　·　金色出口 +5500'
          : o.time < 5
            ? '左右转向　上下俯仰　靠近圆环同步'
            : '同步三座信标',
    mid,
    h * 0.158,
    17,
    o.threat ? red : o.hold ? amber : white,
    'center',
    'Raj',
    w * 0.74,
  )
  const left = 26 * s,
    bottom = h - 24 * s
  label(
    'P1   /   ' +
      Math.round(o.speed * 4) +
      ' M/S   ·   ' +
      (p.type === 1 && p.force !== 'broken'
        ? 'Force ' + Math.ceil(p.shield) + '/' + forceShieldMax(p) + (p.force !== 'attached' ? ' ' + p.force : '')
        : 'HULL'),
    left,
    bottom - 48 * s,
    15,
    white,
    'left',
  )
  bar(left, bottom - 33 * s, 165 * s, p.hp / p.max, cyan, 6)
  label(
    '脉冲　' + Math.floor(o.energy) + '%　　折时　' + Math.floor(g.focus) + '%',
    left,
    bottom - 9 * s,
    13,
    amber,
    'left',
  )
  if (!navigator.maxTouchPoints && w > h) {
    label(
      promptKeys('R 加速　 F 刹停　 E 突进　 Shift 翻滚', settings.binds),
      w - left,
      bottom - 30 * s,
      14,
      cyan,
      'right',
    )
    label(
      promptKeys('Q 折时　 空格 近程脉冲', settings.binds),
      w - left,
      bottom - 8 * s,
      14,
      white,
      'right',
    )
  }
  if (o.flash) {
    c.strokeStyle = 'rgba(255,84,35,' + o.flash + ')'
    c.lineWidth = 46 * s
    c.strokeRect(0, 0, w, h)
  }
}
