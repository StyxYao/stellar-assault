import {detouring431,lead431,lock431} from './detour431.js'
import {fieldRadio43} from './splice43.js'
import { witnessHud } from './witness41.js'
import { drawPair37, uptake37 } from './leak37.js'
import { tag33 } from './labels33.js'
import { clearOptics32 } from './optical32.js'
import { timingCaption, warningLead, rollGate } from './timing28.js'
import { pilotArc, rollSignal, objectivePanel, rendezvous, bearing } from './guide27.js'
import { crossingHud25 } from './crossing25.js'
import { gateStatus, ribbon } from './cues30.js'
import { star31, gain31 } from './star31.js'
import { furyOrdnance, furyName, furyFootprint, furyOrder, furyCycle } from './fury29.js'
import { guest, hosting } from './link.js'
import { canLock, positionSwitch, pilotLocks } from './switch.js'
import { canTake, swapsWeapon } from './pickup.js'
import { RUSH_INTERVAL, RUSH_PACKS } from './arsenal.js'
import { refrain, voices } from './chorus29.js'
import { badge } from './loot.js'
import { movements } from './sortie.js'
import { keyName, promptKeys } from './pilot.js'
import { radioPair, callDuration, riftLines, mergeLines, miniLine, debriefDelay } from './story.js'
import { portrait } from './blackbox.js'
import {
  incoming,
  aperture,
  gap,
  tell,
  signatures,
  specialNames,
  arrayName,
  names,
  lessons,
  pose,
} from './encounters.js'
import { project, pilotProject28, coreProject31 } from './world.js'
import { introLength, guidance } from './ops.js'
import { flightPoint, realTime, meters, sectors, chapters, titles, bosses, bombNames } from './sim.js'
import { BOMB_CAP, cloneCap, forceShieldMax, aegisAction, aegisProgress, aegisReady, aegisChargeSeconds, AEGIS_HOLD_MIN } from './arsenal.js'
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
  const stock = ['炸弹', p.force === 'broken' ? '修盾' : '净空', '相位'][p.type] + ' ' + p.bombs + '/' + BOMB_CAP[p.type]
  label(od, left, y, size, active ? amber : white, 'left', 'Raj', width * .46)
  label(stock, left+width, y, size, p.bombs ? white : red, 'right', 'Raj', width * .51)
  const charge = document.getElementById('charge19-' + p.slot)
  if (charge) charge.hidden = p.type !== 1 || p.hp <= 0 || active
  if (p.type === 1) {
    const broken = p.force === 'broken'
    const caption = broken ? '破盾' : '护盾'
    const value = broken ? Math.max(0,p.forceT).toFixed(1)+'s' : Math.ceil(p.shield)+'/'+forceShieldMax(p)
    label(caption + '  ' + value, left, bottom, size, broken ? red : bright, 'left', 'Raj', width * .55)
    const key = p.slot && !guest ? '/' : keyName(settings.binds, 'KeyC')
    const action = active ? '自动蓄力' : aegisAction(p)
    const text = (!charge || active || navigator.maxTouchPoints ? '' : key + ' ') + action
    const x = left + width * .58, w = width * .42, h0 = 17 * s
    if (charge && !charge.hidden) {
      const box = [x, bottom, w, h0].join(',')
      if (charge.dataset.box !== box) {
        charge.dataset.box = box
        Object.assign(charge.style, {
          left: x+'px', top: bottom+'px', width: w+'px', height: Math.max(h0, 20)+'px',
        })
      }
    }
    const ready = p.charging && aegisReady(p)
    c.fillStyle = ready ? '#9a5b13ec' : '#294862ba'
    c.fillRect(x,bottom-h0/2,w,h0)
    if (!active && (p.charging || p.aegisCool > 0)) {
      const y0 = bottom + h0 / 2
      c.fillStyle = ready || p.chargeQueued ? amber : cyan
      c.fillRect(x, y0 - 2*s, w * aegisProgress(p), 2*s)
      if (p.charging) {
        c.fillStyle = white
        c.fillRect(x + w * AEGIS_HOLD_MIN / aegisChargeSeconds(p), y0 - 4*s, s, 4*s)
      }
    }
    label(text,x+w/2,bottom,size,p.chargeQueued||active?amber:white,'center','Raj',w-4*s)
  }
  if (p.type === 2) {
    let odClones=0, remaining=Infinity
    for(const clone of p.clones || []) {
      if(clone.od) odClones++
      else remaining=Math.min(remaining,clone.life-clone.age)
    }
    const n=(p.clones?.length || 0) - odClones
    const count='分身 '+n+'/'+cloneCap(p)+(odClones ? '+'+odClones : '')
    const detail=p.cloak>0?'潜行 '+p.cloak.toFixed(1)+'s':n?'余 '+Math.max(0,remaining).toFixed(1)+'s':'HP '+p.cloneHp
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
const received = [null, null]
export function clearHits() {
  received.fill(null)
  stamps = []
  flash = 0
  left = 0
  tail = 1
  lastBoss = null
}
export function feedback(k, o) {
  if (k === 'pickup' && !o.orbit && (o.slot === 0 || o.slot === 1)) {
    const message = {
      power: o.capped ? '满级补能' : '火力提升',
      rail: '磁轨弹', spread: '散射', laser: '光束', missile: '追踪',
      repair: '维修', flux: '充能', ring: '穿环加速', pod: '接回逃生舱',
    }[o.kind]
    if (message) received[o.slot] = {
      text: message + (['rail','laser','spread','missile','power'].includes(o.kind) ? '  LV.0' + o.level : ''),
      ttl: 1.35,
    }
  }
  if (o.orbit || !['impact', 'explode', 'crack', 'break'].includes(k)) return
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
    if (a.bonus || a.k === 'crack') {
      const lift = (27 + (settings.calm ? 0 : 27 * u)) * s
      label(
        a.bonus ? '+' + a.bonus : '破甲',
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
// The next telegraph can already be live when a wave arrives. Keep
// the outgoing pair for a brief afterimage independently from the new one.
// Angles survive LAN snapshot replacement, unlike boss object identity.
let gatePair, gateAsh
function gateTransition(angle, t) {
  if (t < (gatePair?.start ?? 0) || t < (gateAsh?.start ?? 0))
    gatePair = gateAsh = undefined
  if (angle !== gatePair?.angle) {
    if (gatePair) gateAsh = { angle: gatePair.angle, start: t }
    gatePair = angle == null ? undefined : { angle, start: t }
  }
  if (gateAsh && t - gateAsh.start >= .33) gateAsh = undefined
}
function lock(x, y, r, color) {
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      line(x + i * r, y + j * r, x + i * r * 0.55, y + j * r, color, 1.6)
      line(x + i * r, y + j * r, x + i * r, y + j * r * 0.55, color, 1.6)
    }
}
// Keep a prompt on the same side through the roll, including LAN snapshots.
const promptSide = [0, 0]
export function hud(game, state, dt, t) {
  if (!game || state !== 'play') promptSide.fill(0)
  if (!game?.boss?.crystal || game.phase !== 'run') gatePair = gateAsh = undefined
  clearOptics32()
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
  const touchSignals = []
  if (navigator.maxTouchPoints) {
    const active = state==='play' && game?.phase==='run' && !game.orbit && !game.witness41 && !game.entry && !game.shift25 && !game.cross25
    for(const btn of document.querySelectorAll('[data-do="roll"],[data-do="p2roll"]')){
      const i=guest||btn.dataset.do==='p2roll'?1:0
      const ship=game?.team?.[i]
      const signal=active&&ship?rollSignal(game,ship):null
      touchSignals[i]=signal
      const stateName=signal?.state||''
      if(btn.dataset.evasion!==stateName)btn.dataset.evasion=stateName
      const tone=signal?.warning && stateName==='track' ? String(ship.type) : ''
      if(btn.dataset.chime!==tone)btn.dataset.chime=tone
    }
  }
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
  if (game.witness41 > 0) return witnessHud(c,w,h,game,!guest && !game.album)
  if (game.field45) return radio(game,h*.8)
  if (game.cross25 > 0) return crossingHud25(c, w, h, game, s, !guest && !game.album)
  if (game.entry || game.shift25) {
    const i = game.stage, shift = !!game.shift25
    const left = shift ? game.shift25 : game.entry
    const age = (shift ? 2.8 : introLength) - left
    const ramp = x => Math.min(1, Math.max(0, x))
    const edge = ramp(Math.min(age, left) / 0.38)
    const accent = [amber, '#e5a4ff', '#ff915d', '#8afaff', '#ffdb8b'][i]
    const bar = h * 0.09 * edge
    c.save()
    c.fillStyle = '#02050c'
    c.fillRect(0, 0, w, bar)
    c.fillRect(0, h - bar, w, bar)
    c.globalAlpha = edge
    label((shift ? 'OVERLOAD' : 'CONTACT') + '    /    0' + (i + 1), w * 0.052, h * 0.046, 14, accent, 'left', 'Orbit')
    if (!guest && !game.album) label(navigator.maxTouchPoints ? '轻触跳过' : 'ENTER    跳过', w * 0.96 - Math.max(68,58*s), h * 0.046, 14, white, 'right')
    const signal = [
      '陆遥　绿舱还挂在站上。看，两侧的炮口转过来了。',
      '沈砚　晶体的电流全汇到那架机体上了。',
      '零七　记录舰下方有东西。它张嘴了。',
      '陆遥　那对光翼挡在救援艇前面。零七，交给你了。',
      '零七　我听见了两次钟响。指针只走了一格。',
    ][i]
    const order = furyOrder(i, furyCycle(b))
    c.globalAlpha = edge * (shift ? 1 : ramp((3.64 - age) / 0.31))
    label(shift ? order : signal, w * 0.5, h * 0.956, 20, white, 'center', 'Raj', w * 0.93)
    const reveal = shift ? age - 0.43 : age - 3.54
    const alpha = ramp(reveal / 0.45) * ramp((left - (shift ? 0.35 : 0.99)) / 0.44)
    const X = w * (0.055 + 0.018 * (1 - alpha))
    c.globalAlpha = alpha
    if (alpha) {
      const grad = c.createLinearGradient(0, 0, w * 0.52, 0)
      grad.addColorStop(0, '#000516ef')
      grad.addColorStop(1, '#02040d00')
      c.fillStyle = grad
      c.fillRect(0, bar, w * 0.52, h - bar * 2)
      label(shift ? 'PHASE    /    II' : bosses[i].name, X, h * 0.592, 16, accent, 'left', 'Orbit', w * 0.6)
      line(X, h * 0.637, X + (36 + 72 * ramp(reveal)) * s, h * 0.637, accent, 2)
      label(shift ? furyName(i, furyCycle(b)) : titles[i], X, h * 0.715, shift ? 39 : 54, white, 'left', 'Raj', w * 0.52)
    }
    c.restore()
    return
  }
  if (game.slow > 0) {
    const radial = c.createRadialGradient(w * 0.5, h * 0.45, h * 0.2, w * 0.5, h * 0.45, w * 0.68)
    radial.addColorStop(0, '#6932ff00')
    radial.addColorStop(1, '#7638e693')
    c.fillStyle = radial
    c.fillRect(0, 0, w, h)
  }
  const localSlot = guest ? 1 : hosting ? 0 : undefined
  const uiScale = Math.max(s,.76)
  // Draw the optical elements under the readouts, and cut their luminance out
  // of the bottom shading only. The vignette can no longer grey out a flare.
  c.save()
  c.shadowBlur=0
  const shadow = c.createLinearGradient(0, 0, 0, h)
  shadow.addColorStop(0, '#000919c9')
  shadow.addColorStop(0.21, '#0000')
  shadow.addColorStop(0.79, '#0000')
  shadow.addColorStop(1, '#000919e8')
  c.fillStyle = shadow
  c.fillRect(0, 0, w, h)
  if (!game.opts.range) {
    for(const ship of game.team){
      if(ship.hp<=0 || (localSlot!=null && localSlot!==ship.slot))continue
      const signal=touchSignals[ship.slot]??=rollSignal(game,ship)
      if(!(signal?.warning || signal?.state==='perfect'))continue
      const [cx,cy]=coreProject31(ship)
      const radius=uiScale*(settings.calm?62:138)
      const clear=c.createRadialGradient(cx,cy,0,cx,cy,radius)
      clear.addColorStop(0,'#fff')
      clear.addColorStop(.35,'#fffffff0')
      clear.addColorStop(1,'#ffffff00')
      c.globalCompositeOperation='destination-out'
      c.globalAlpha=signal.state==='perfect'?Math.min(1,ship.perfect/.38):1
      c.fillStyle=clear
      c.fillRect(cx-radius,cy-radius,radius*2,radius*2)
    }
  }
  c.restore()
  label(
    game.opts.range
      ? (game.rangeTargets ? '命中靶数  /  1 秒' : '06   /   光痕试飞')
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
  const scoreText = game.rangeTargets
    ? game.actors.filter(a => a.calibration && game.timer - a.lastHit <= 1).length + ' / 11'
    : String(game.score).padStart(8, '0')
  label(scoreText, x, y + 26 * s, 21, white, 'left', 'Orbit')
  if (game.combo > 1) label('× ' + game.combo + '   CHAIN', x, y + 53 * s, 17, amber, 'left')
  if (game.rush && b?.hp > 0 && b.deliveries && b.deliveries < RUSH_PACKS && !(narrow && game.allies?.length)) {
    const next = Math.max(0, b.deliveries * RUSH_INTERVAL - b.t)
    const offset = (game.combo > 1 ? 1 : 0) + (game.allies?.length ? 1 : 0)
    const eta = realTime(next,game.slow)
    const bay = y + (54 + offset * 23)*s
    const col = eta < 1 ? amber : cyan
    label('空投   ' + eta.toFixed(1) + ' s',x,bay,Math.max(14,10/s),col,'left','Raj',118*s)
    bar(x,bay+11*s,95*s,1-next/RUSH_INTERVAL,col,2)
  }
  const small = narrow || h < 520
  const cueWidth = narrow ? w*.94 : w*.55
  const onAir=radioLive(game)
  const comms=onAir && radioBounds(minis.length)
  let warningBottom = 0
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
        const txt = b.fractal ? refrain(game,b)
          : !b.fractal && b.rage ? furyName(num, furyCycle(b))
          : !b.fractal && !(b.special % 2)
            ? num === 0 ? arrayName(b.arrayMask) : specialNames[num]
            : signatures[num]
        if (!b.crystal) {
          const lineY = yy + (b.guard ? 37*s + 24*uiScale : 42*uiScale)
          ribbon(c,w/2,lineY,cueWidth,txt,realTime(time,game.slow),1-wind,
            wind > .7 && !settings.contrast ? '#ff8e88' : amber,s)
          warningBottom=lineY+14*uiScale
        }
      }
    }
    const gating=b.crystal && (b.windows?.length || tell(b)>0)
    gateTransition(gating ? (b.windows?.[0]?.angle ?? aperture(b)) : undefined,game.timer)
    if (b.crystal && gateAsh) {
      const fading = [-1,1].map(side=>gap(gateAsh.angle,side))
      drawPair37(c,game,fading,project,null,game.timer-gateAsh.start,0,true,s,settings)
    }
    if (b.crystal) uptake37(c,game,coreProject31,s,settings)
    if (gating) {
      const current=b.windows?.[0]
      const points=[-1,1].map(dir=>gap(current?.angle??aperture(b),dir))
      const u=current ? Math.min(1,current.eta*19/b.z) : 1
      drawPair37(c,game,points,project,current,game.timer-gatePair.start,u,false,s,settings)
      const primary=gateStatus(game.team,localSlot,points,current)
      const claimed=current?.taken37?.[localSlot??0]
      const msg=current?(claimed && (localSlot!=null||game.team.length===1)?(claimed<0?'已接入 · 超频':'已接入 · 护体'):primary):'晶体渗流　青环超频 · 金环护体'
      const lineY=yy+42*uiScale
      ribbon(c,w/2,lineY,cueWidth,msg,realTime(current?.eta??b.fire,game.slow),
        current?u:1-tell(b),msg.includes('退回') || msg.endsWith('· 护体') ? amber : cyan,s)
      warningBottom=lineY+14*uiScale
    }
    if (b.guard || b.stun > 0)
      label(
        b.guard
          ? b.fractal
            ? game.timer - b.cutAt28 < 1.24
              ? '打断成功　·　友机接入'
              : '击碎回响　' + b.guard + ' / 5'
            : (b.arrayMask !== undefined ? '激光阵列　' : '护盾核心　') + b.guard + ' / 2'
          : (b.fractal ? '第七秒　全队增伤 +45%　' : b.arrayMask === 0 ? '增伤 +45%　' : '破盾增伤　') + b.stun.toFixed(1) + ' s',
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
    !onAir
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
  const noticeY = game.opts.range
    ? (narrow ? Math.max(h * .085, 57) + 81 : Math.max(w <= 580 ? 66 : 46, h * .135))
    : Math.max(warningBottom+15*uiScale, h*(game.timer<1.55&&!b ? .136 : .185),
          comms && !narrow ? comms.y+comms.halfH+17*uiScale : 0)
  const tagCeiling = Math.max(54*s,warningBottom,left>0 ? noticeY+12*uiScale : 0)
  const charging28 = b?.fractal && b.guard && tell(b) > 0 ? voices(game,b) : []
  const showObjective = game.task && !game.task.disabled && game.phase === 'run' && game.timer > 1.55 &&
    (!b || (game.stage === 4 && !game.task.done && !game.beyond && !narrow))
  const approachGuide = showObjective ? guidance(game,localSlot) : null
  let odLine = 144*s
  if (showObjective) {
    const top = y + (narrow && minis.length ? 183 : 72)*s
    odLine = Math.max(odLine,objectivePanel(c,game,approachGuide,x,top,s,settings.calm))
  }
  if (game.convoy) {
    const a = game.convoy,
      [u, v] = project(a.x, a.y, a.z, a.echo)
    label('运输舰', u, v - 53 * s, 12, a.flash ? red : '#66fede')
    bar(u - 27 * s, v - 44 * s, 54 * s, a.hp / (a.max || 4), cyan, 2)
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
  // Show committed tracks, not the entire seeker field. The LAN guest receives IDs.
  const tracks = game.team.map(() => new Map())
  for (const m of game.shots) {
    if (m.weapon !== 3 || m.hostile || !m.target || m.dead) continue
    const id = m.target.id ?? m.target, map = tracks[m.owner]
    if (map) map.set(id, (map.get(id) || 0) + 1)
  }
  const locks = tracks.map((map) => game.actors.filter(a => map.has(a.id)))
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
      const winding = charging28.includes(a.echo)
      const radius = Math.max(14*s, r + 6*s)
      const top = v - radius - 15*s
      const ceiling = Math.max(warningBottom+12*uiScale,(narrow ? 178 : 108)*s)
      const sy = top < ceiling ? v + radius + 16*s : top
      const sx = Math.min(w-40*s,Math.max(40*s,u))
      if (winding) {
        c.save()
        c.lineCap='round'
        for (const [end,width,tint] of [[1,5,'#200e0ee6'],[b.beam/1.55,3,'#ffd25c']]) {
          c.beginPath()
          c.arc(u,v,radius,-Math.PI/2,(2*end-.5)*Math.PI)
          c.strokeStyle=tint
          c.lineWidth=width*s
          c.stroke()
        }
        c.restore()
      }
      // Keep quiet seals unlabelled during a call. Gold numerals match the
      // order of attacks in the ribbon, and either seal interrupts the duet.
      const condensed=small || charging28.length>0
      const tag=winding ? (charging28.length>1?(charging28.indexOf(a.echo)+1)+' ':'')+'打断' : titles[a.echo]
      if (winding || !condensed) {
        const unit=winding?uiScale:s, half=(winding?25:40)*unit
        const anchor=Math.min(w-half-3,Math.max(half+3,sx))
        c.fillStyle=winding?'#562304f5':'#050919de'
        c.fillRect(anchor-half,sy-9*unit,half*2,18*unit)
        label(tag,anchor,sy,13*unit/s,winding?'#fff4b4':col,'center','Raj',2*half-4*unit)
      }
      if (!locks.some((l)=>l.includes(a))) bar(sx-16*s,condensed&&!winding?v+radius+3*s:sy+9*uiScale,32*s,a.hp/a.max,col,2)
    }
    if (!a.big && a.fire > 0 && a.fire < 0.44 && a.z > 12 && a.z < 75 && !a.dummy && !a.node) {
      c.beginPath()
      c.arc(u, v, Math.max(r, 11 * s) + 8 * s, -Math.PI * 0.5, Math.PI * (1.5 - a.fire * 4.54))
      c.strokeStyle = settings.contrast ? '#ffef5e' : red
      c.lineWidth = 2.3 * s
      c.stroke()
    }
    // A split reticle tracks only live laser emitters. Dropped mines
    // cannot be cancelled, so their floor countdown is the only marking.
    if (a.raid && a.i < 2 && a.hp > 0) {
      const ray = game.beams.find(b => b.source === a.id && b.type === 5 && b.t > 0)
      if (ray) {
        const progress = 1 - ray.t / ray.total
        const R = Math.max(14*s, r + 5*s) + (1-progress)*6*s
        const tint = settings.contrast ? '#fff354' : '#ffc270'
        c.save()
        c.lineWidth = 2.35*s
        c.strokeStyle = tint
        c.shadowColor = '#271205'
        c.shadowBlur = 3*s
        for (const side of [0,Math.PI]) {
          const d = .22 + .95*progress
          c.beginPath()
          c.arc(u,v,R,side-d,side+d)
          c.stroke()
        }
        const yy = v-R-10*s
        if (yy>75*s && !a.marked && !a.hunter) {
          c.fillStyle = '#130f1aca'
          c.fillRect(u-25*s,yy-8*s,50*s,16*s)
          label('可打断',u,yy,12,tint)
        }
        c.restore()
      }
    }
    if (a.scout && a.z < 55 && !a.marked)
      line(u - 7 * s, v + r + 5 * s, u + 7 * s, v + r + 5 * s, '#cb8aff', 2)
    if (a.dummy && !a.calibration) label('训练靶', u, v - r - 22 * s, 16, cyan)
    if ((a.hunter && game.convoy) || (a.marked && !game.task?.done)) {
      const gap = a.hunter && game.convoy ? a.z - game.convoy.z : Infinity
      const col = a.hunter ? (gap < 13 ? red : '#fb79ff') : amber
      if (a.hp > 0 && !game.task?.failed && !game.task?.done && a.z > 1 &&
          ((gap > 1 && gap < 72) || (a.marked && a.z < 82))) {
        const y = a.hunter ? Math.min(v - r - 22*s, v - 78*s) : v - r - 25*s
        if (y > Math.max(76*s,tagCeiling+13*s) && u > 46*s && u < w-46*s &&
            !(comms && Math.abs(y-comms.y)<comms.halfH+13*s && Math.abs(u-w/2)<comms.halfW+46*s)) {
          c.fillStyle='#080c18df'
          c.fillRect(u-44*s,y-11*s,88*s,22*s)
          label(a.hunter ? '拦截  ' + Math.round(gap * meters) + ' m' : '支线  /  重舰',
            u,y,14,col,'center','Raj',83*s)
          bar(u-44*s,y+10*s,88*s,a.hp/a.max,col,2)
        }
      }
      for (let j of [-1, 1])
        for (let k of [-1, 1]) line(u + j * (r + 8 * s), v, u, v + k * (r + 8 * s), col, 1.65)
    }
    // A launched seeker keeps its track even when its pilot changes course or ammo.
    const count = (tracks[0].get(a.id) || 0) + (tracks[1]?.get(a.id) || 0)
    const focus = count > 0 || locks.some((list) => list.includes(a))
    if (focus && !a.arrayGun) {
      if (count) {
        const radius = Math.max(15*s,r*1.13), n = Math.min(count,4)
        // Up to four short, inward ticks under the target leave its silhouette clear.
        const bottom = v + radius + 4*s
        for (let j=0; j<n; j++) {
          const left = u + (j-(n-1)/2)*5*s
          line(left-s,bottom+3*s,left+s,bottom,cyan,2*s)
        }
      }
    }
    if (a.arrayGun) {
      const beam = game.beams.find(o => o.source === a.id && o.type === 5)
      const rad = Math.max(16*s, r*1.16), col = beam ? red : focus ? amber : cyan
      lock(u, v, rad, col)
      const y = v-rad-4*s
      c.fillStyle = '#020816d9'
      c.fillRect(u-21*s, y-18*s, 42*s, 22*s)
      bar(u-20*s, y, 40*s, a.hp/a.max, col, 3)
      const side = a.side < 0 ? 'L' : 'R'
      label(beam ? side + ' ' + Math.max(0,beam.t).toFixed(1) : side, u, y-9*s, 13, col)
      if (beam && beam.t > 0) {
        c.beginPath()
        c.arc(u,v,rad+4*s,-Math.PI/2, Math.PI*(1.5-2*beam.t/beam.total))
        c.strokeStyle = col
        c.lineWidth = 2*s
        c.stroke()
      }
    } else if (focus) {
      lock(u, v, Math.max(15 * s, r * 1.13), amber)
      if (!a.big && !a.calibration) bar(u - 15 * s, v - r - 7 * s, 30 * s, a.hp / a.max, amber, 2)
    } else if (a.node && a.echo == null) {
      lock(u, v, Math.max(16 * s, r * 1.2), cyan)
    } else if (!a.big) {
      line(u - 4 * s, v - r - 6 * s, u, v - r - 2 * s, red, 2)
      line(u, v - r - 2 * s, u + 4 * s, v - r - 6 * s, red, 2)
    }
  }
  const primary = locks[0]?.[0] || locks[1]?.[0]
  if (!narrow && game.phase === 'run') depthGauge(game, primary)
  for (const b of game.beams) {
    const pos = pose(b),
      [u, v] = project(pos.x, pos.y, pos.z)
    const col = ['#ffdb94', '#e4aaff', '#ffad67', '#ffe991', '#88faff', '#ff4874', '#ffc062'][b.type]
    if (b.fury29 && b.type >= 5) {
      const z = (guest || hosting || game.team.length === 1) ? (game.team[guest ? 1 : 0]?.z || 0) : 0
      furyOrdnance(c,project,z,b,col,s,settings.calm)
      continue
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
    if (b.fury29) {
      const z = (guest || hosting || game.team.length === 1) ? game.team[guest ? 1 : 0]?.z || 0 : 0
      furyFootprint(c, project, pose(b, z / 23), b, col, s, settings.calm)
    } else if (b.t > 1.03 && (b.type !== 2 || b.angle === 2) && (b.type !== 4 || !b.angle)) {
      label(names[b.type], u, v - 33 * s, 12, col)
    }
  }
  for (let a of game.drops) {
    let [u, v] = project(a.x, a.y, a.z, a.echo)
    const top = project(a.x, a.y + (a.kind === 'ring' ? 2.1 : 0.92), a.z)[1]
    if (a === approachGuide?.target) {
      const aligned=approachGuide.pilots.some(p=>p.aligned)
      const pod=a.kind==='pod'
      rendezvous(c,u,v,Math.abs(top-v),s,aligned,pod,settings.calm,t)
      const tag=tag33(u,v,Math.abs(top-v),s,w,h,tagCeiling,comms,odLine)
      if(!tag)continue
      const [px,py]=tag
      c.fillStyle='#021322eb'
      c.fillRect(px-45*s,py-10*s,90*s,21*s)
      label(pod?'支线  /  救援':'支线  /  星门',px,py,14,aligned||pod?'#97ffca':amber,'center','Raj',84*s)
      continue
    }
    const local = game.team[guest ? 1 : 0]
    const both = !guest && !hosting && game.team.length === 2
    const blocked = both ? game.team.every(p => !canTake(p,a)) : !canTake(local,a)
    const owner = game.team.length > 1 && a.supplySlot != null ? 'P' + (a.supplySlot + 1) + ' ' : ''
    badge(c, a.kind, u, v, a.z, s, narrow, settings.calm ? 0 : t, Math.abs(top - v),
      owner, blocked, !both && !blocked && swapsWeapon(local,a))
  }
  for (const a of game.allies || []) {
    if (game.phase !== 'run') continue
    const [x, y] = pilotProject28(a)
    const r = Math.max(12 * s, Math.abs(y - pilotProject28(a, .64)[1]))
    line(x - 6 * s, y - r - 6 * s, x, y - r, cyan, 2)
    line(x, y - r, x + 6 * s, y - r - 6 * s, cyan, 2)
    if (a.block > 2.39 && a.intercept)
      label('拦截', x, y-r-16*s, 13, '#aaffcf')
    else if (!small && !warningBottom && a.age > .21)
      label('07 · ' + ['α', 'β', 'γ', 'δ', 'ε'][a.echo], x, y - r - 16 * s, 12, cyan)
  }
  if (game.allies?.length) {
    label('友机  ' + game.allies.length + ' / 5', x, y + (game.combo > 1 ? 76 : 54) * s, 14, cyan, 'left')
  }
  if (detouring431(game) && game.timer<lock431+.7) {
    c.save()
    const selected=game.detour431||lead431(game)
    const y=h*(w<h?.256:.269)
    const unit=Math.max(.82,s)
    const fade=Math.min(1,(game.timer-126)*4,(lock431+.7-game.timer)*3)
    for(const dir of [-1,1]){
      if(game.detour431 && dir!==selected)continue
      const active=dir===selected
      const color=dir<0?'#79efff':'#ffd291'
      c.globalAlpha=fade*(active?1:.86)
      c.shadowBlur=6
      c.shadowColor='#020813'
      const x=w*.5+dir*Math.min(.27*w,200*unit)
      const pad=Math.min(70*unit,.19*w)
      c.fillStyle=active?'#03101add':'#050813bc'
      c.fillRect(x-pad,y-16*unit,pad*2,32*unit)
      label(dir<0?'◀  左 · 晶谷':'高线 · 右  ▶',x,y,(active?19:16)*unit/s,color,'center','Raj',w*.36)
      if(active) {
        const length=Math.min(.14*w,65*s)
        line(x-length,y+15*unit,x-length+2*length*Math.min(1,(game.timer-126)/(lock431-126)),y+15*unit,color,2)
      }
    }
    const cueY=w<h?y-29*unit:y
    c.globalAlpha=fade
    label(game.detour431?'航向锁定':(game.team.length>1?'长机左右移动选择航线':'左右移动选择航线'),w*.5,cueY,15*unit/s,white,'center','Raj',w*(w<h?.74:.29))
    c.restore()
  }
  const duo = game.team.length===2 && game.team.every(p=>p.hp>0)
  const locations=duo?game.team.map(p=>project(p.x,p.y,p.z)):[]
  const overlap=duo && Math.abs(locations[0][0]-locations[1][0])<142*uiScale &&
    Math.abs(locations[0][1]-locations[1][1])<96*uiScale
  const together=overlap && localSlot==null
  for (let p of game.team) {
    if (p.hp > 0) {
      const target = locks[p.slot][0],
        z = (b?.fractal && b.guard ? b.z - 8 : target?.z) ?? (p.beam?.segments?.find(seg => !seg.wing && seg.targetId)?.tz || 48)
      const aim = flightPoint(game, p, z)
      let [u, v] = project(aim.x, aim.y, z, 'lane'),
        [px, py] = project(p.x, p.y, p.z)
      if (target) {
        const [x0, y0] = project(target.x, target.y, target.z, target.echo)
        const r = Math.abs(project(target.x + target.r, target.y, target.z, target.echo)[0] - x0)
        const dir = x0 > w * 0.74 ? -1 : 1,
          bx = x0 + dir * (r + 18 * s),
          by = y0 - r * 0.64 - 10 * s
        if (target === primary && !charging28.length && (!p.slot || !locks[0]?.[0])) {
          line(x0 + dir * r, y0 - r * 0.64, bx, by, amber, 1)
          line(bx, by, bx + dir * 49 * s, by, amber, 1)
          label(Math.round((z - p.z) * meters) + ' M', bx + dir * 24 * s, by - 9 * s, 13, amber)
        }
      }
      if (!narrow) {
        for (let i = 0; i < 3; i++) {
          const q = p.z + (z - p.z) * (0.14 + 0.16 * i)
          const d = flightPoint(game, p, q)
          const [x, y] = project(d.x, d.y, q, 'lane')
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
      const signal=localSlot==null || localSlot===p.slot ? (touchSignals[p.slot] ?? rollSignal(game,p)) : null
      if (signal) {
        const key=signal.state!=='now'||navigator.maxTouchPoints?'':navigator.getGamepads?.()[p.slot]?'B':
          p.slot&&!guest?'右 SHIFT':keyName(settings.binds,'ShiftLeft')
        if(approachGuide && !signal.threat && (signal.state==='ready'||signal.state==='cool')) {
          const pilot=approachGuide.pilots.find(q=>q.slot===p.slot)
          bearing(c,px,py,s,pilot,approachGuide.target.kind==='pod',settings.calm,t)
        }
        if((signal.warning || p.perfect) && !game.entry && !game.shift25 && !game.cross25 && !game.opts?.range) {
          const [cx,cy]=coreProject31(p)
          star31(c,cx,cy,uiScale,p,signal,settings.calm,together)
        }
        if (together) {
          const urgent=signal.state==='now'
          const title=urgent?(key?key+' ':'')+'翻滚':signal.state==='perfect'?'完美规避':
            signal.guarded?'无敌 '+(Math.ceil(p.cool*10)/10).toFixed(1)+'s':signal.state==='cool'?(p.riposte&&!signal.threat?'反击 '+p.riposte.toFixed(1)+'s':'冷却 '+p.cool.toFixed(1)):signal.warning?'准备翻滚':signal.threat?'来袭':''
          const half=56*uiScale
          const mid=Math.max(2*half+5,Math.min(w-2*half-5,(locations[0][0]+locations[1][0])/2))
          // Place identifiers above the corresponding ship even after crossing.
          const left = locations[0][0] <= locations[1][0] ? 0 : 1
          const dx=mid+(p.slot===left?-1:1)*(half+2)
          const dy=Math.max(14*uiScale,Math.min(...locations.map(q=>q[1]))-66*uiScale)
          c.fillStyle=urgent?'#0742acfa':'#020c1ce8'
          if (title) {
            c.fillRect(dx-half,dy-11*uiScale,2*half,22*uiScale)
            // At crossing distances the wing arcs would merge. Give each
            // pilot an independent pair of converging rails under their key.
            if (signal.warning || signal.state==='perfect') {
              const ratio=urgent ? signal.threat.contact/rollGate :
                signal.warning ? (warningLead-signal.threat.contact)/(warningLead-rollGate) : p.perfect/.52
              const span=half * (settings.calm ? 1 : Math.min(1,Math.max(.08,ratio)))
              c.fillStyle=signal.state==='perfect'?'#86ffd7':urgent?white:p.slot?amber:cyan
              const edge=signal.warning&&!urgent?half-span:0
              c.fillRect(dx-edge-span,dy+10*uiScale,span,2.5*uiScale)
              c.fillRect(dx+edge,dy+10*uiScale,span,2.5*uiScale)
            }
          }
          label('P'+(p.slot+1)+' '+title,dx,dy,15*uiScale/s,urgent?white:p.slot?amber:cyan,'center','Raj',2*half-6)
        } else {
          if (!signal.threat && signal.state!=='perfect') promptSide[p.slot]=0
          const side = duo || settings.calm || (!signal.threat && signal.state!=='perfect') ? 0 :
            (promptSide[p.slot] ||= (px < 158*uiScale ? 1 : px > w-158*uiScale ? -1 : u > px ? -1 : 1))
          pilotArc(c,px,py,uiScale,p,signal,key,settings.calm,w,side)
        }
      }
      if (!together && p.riposte && (!signal || (signal.state==='cool' && !signal.threat) || signal.state==='ready'))
        gain31(c,px,py,uiScale,p,w)
      if (game.team.length > 1 && !together && (!overlap || localSlot===p.slot)) label('P' + (p.slot + 1), px, py - 46 * s, 12, p.slot ? amber : cyan)
      if (p.type === 1 && p.charge > 0) {
        const loaded=p.charge>=1, ready=aegisReady(p)
        bar(px-29*s,py+36*s,58*s,p.charge,loaded?white:ready?amber:cyan,4)
        label(loaded?'满蓄力':(ready?'可发射 ':'')+Math.floor(p.charge*100)+'%',px,py+51*s,13,loaded?white:ready?amber:cyan)
      }
    }
    let l = p.slot && (narrow || navigator.maxTouchPoints) ? w - x - edge : x + p.slot * (edge + 30 * s),
      bot = h - 25 * s
    const local = guest ? p.slot === 1 : !hosting || !p.slot
    const locked = local ? pilotLocks[guest ? 0 : p.slot] : p.weaponLock
    const size = Math.max(15, 10.5 / s)
    const ready = canLock(game) && p.hp > 0
    const color = p.slot ? amber : cyan
    const compact = edge < 134
    const key = p.slot && !guest ? '；' : keyName(settings.binds,'KeyX')
    const hint = !ready ? '' : locked ? '已锁' : !local ? '' : navigator.maxTouchPoints ? '锁弹' : key + ' 锁弹'
    const plate = hint ? Math.min(edge * .34, (compact || navigator.maxTouchPoints || locked ? 42 : 55)*s) : 0
    const cy = bot - 53*s
    const mode = ['磁轨', '散射', '光束', '追踪'][p.weapon] || (compact ? '标准' : ['VECTOR', 'AEGIS', 'PHANTOM'][p.type])
    const range = edge - plate - 4*s
    const receipt = received[p.slot]
    if (receipt && (receipt.ttl -= dt) > 0 && p.hp > 0) {
      c.save()
      c.globalAlpha=Math.min(1,receipt.ttl*3.5)
      const rise = settings.calm ? 0 : 6*s*Math.min(1,(1.35-receipt.ttl)*6)
      const y0 = cy-23*s-rise
      const start = l
      c.fillStyle='#02141ede'
      c.fillRect(start,y0-11*s,edge,22*s)
      c.fillStyle=color
      c.fillRect(start,y0-11*s,2*s,22*s)
      label(receipt.text,start+6*s,y0,size,white,'left','Raj',edge-9*s)
      c.restore()
    }
    if (local && canLock(game)) positionSwitch(p.slot,l,cy,edge,s)
    if (ready) {
      c.fillStyle='#03111dbc'
      c.fillRect(l,cy-15*s,edge,27*s)
      for(let i=0;i<8;i++){
        c.fillStyle = i<p.level ? color : '#55708777'
        c.fillRect(l+i*range/8, cy+8*s, range/8-2*s, 2.5*s)
      }
      if (hint) {
        const start = l + edge - plate
        c.fillStyle = locked ? color : '#2e536999'
        c.fillRect(start,cy-14*s,plate,25*s)
        label(hint,start+plate/2,cy-s,size*.95,locked?'#001220':white,'center','Raj',plate-3*s)
      }
    }
    label('P'+(p.slot+1)+'  '+(p.hp>0 ? mode+'   LV.0'+p.level : '离线'),
      l+2*s,cy-3*s,size,color,'left','Raj',range-4*s)
    const lives=!game.lesson && !game.opts.range && !game.orbit && !(game.drill>=0)
    const inset=lives?32*s:0
    if(lives)label('×'+(p.hp>0?(p.spare37?2:1):0),l,bot-34*s,14,p.recall37>0?cyan:p.spare37?white:amber,'left','Raj',28*s)
    for (let n = 0; n < p.max; n++) {
      c.fillStyle = n < p.hp ? (p.hp < 2 ? red : white) : '#ffffff40'
      c.fillRect(l + inset + (n * (edge-inset)) / p.max, bot - 37 * s, (edge-inset) / p.max - 3, 6 * s)
    }
    bar(l, bot - 24 * s, edge, p.odT > 0 ? p.odT / 5 : p.od / 100, p.odT > 0 ? amber : cyan)
    resources(p, l, edge)
  }
  if (!narrow && navigator.maxTouchPoints === 0) {
    let p = game.team[guest ? 1 : 0]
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
      Y = odLine
    label('OVERDRIVE   /   ' + over.odT.toFixed(1) + ' s', X, Y, 17, amber, 'left')
    bar(X, Y + 13 * s, 137 * s, over.odT / 5, amber, 3)
  }
  if (game.lesson) {
    const l = game.lesson,
      q = lessons[l.step]
    if (l.timing) {
      const key = navigator.maxTouchPoints ? '「翻滚」' :
        Array.from(navigator.getGamepads?.() || []).some(Boolean) ? ' B' : ' '+keyName(settings.binds,'ShiftLeft')
      caption(...timingCaption(l,key),h*.194,1)
    } else if (q)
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
  } else if (onAir) radio(game,comms.y)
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
      noticeY,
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
    box = Math.min(w*.96,unit * (settings.large ? 578 : 514)),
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
  const limit = box-x-11*unit
  const px=(settings.large?21:17)*unit
  const split=text.length*px>limit*1.055
  const mid=Math.ceil(text.length/2)
  const i=split?Array.from(text).reduce((best,ch,j)=>'？。，！。'.includes(ch)&&Math.abs(j+1-mid)<Math.abs(best-mid)&&j>=mid-4&&j<mid+4?j+1:best,0)||mid:0
  if(i)label(text.slice(0,i),x,41*unit, (settings.large?19:16)*ratio,white,'left','Raj',limit)
  label(text.slice(i),x,(i?60:51)*unit,(i?(settings.large?19:16):(settings.large?21:17))*ratio,white,'left','Raj',limit)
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
  const cue=g.miniRun?.lastClear ?? g.sceneCue
  if (cue?.kind !== 'miniClear' || cue.stage!==g.stage) return null
  const age=g.timer-cue.at-debriefDelay(cue.group)
  return age>=0 && age<4.1 ? [age,miniLine(g.stage,cue.group)] : null
}
function radioLive(g) {
  return (
    !g.lesson &&
    !g.opts.mode &&
    !g.opts.practice &&
    !g.boss &&
    g.phase === 'run' &&
    (debrief(g) || radioPair(g) || fieldRadio43(g))
  )
}
function radioBounds(minis) {
  const y=w<h ? h*.73 : minis ? 109*s : Math.max(49*s,34)
  if (!settings.faces || !cast.naturalWidth) return {y,halfW:Math.min(w*.43,262.5*s),halfH:31*s}
  const unit=Math.min(Math.max(s,.78),w/502)
  return {y,halfW:Math.min(w*.48,unit*(settings.large?289:257))+16*unit,halfH:39*unit}
}
function radio(g,y) {
  const pair=radioPair(g)
  const rx=pair || debrief(g) || fieldRadio43(g)
  if (!rx) return
  const [age,line]=rx
  const span=pair?callDuration:rx[2]??4.1
  transmission(...line,y,Math.min(1,age*7,(span-age)*7),age,span)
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
      g.merging ? '击碎蓄能中的金色封印　 /　 打断合奏，救回友机' : '退回零纵深，停留 0.38 秒　 /　 青环超频 · 金环护体',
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
        ? '护盾 ' + Math.ceil(p.shield) + '/' + forceShieldMax(p)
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
