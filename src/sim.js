import { wave, slot, fly, assault, bossPattern } from './sortie.js'
import {
  danger,
  cast,
  names,
  during,
  distance,
  forecast,
  logTrace,
  academy,
  fracture,
  assemble,
  riftDuration,
  echoPosition,
  driveFractal,
  releasePilot,
  flyEchoes,
} from './encounters.js'
import { radioTick } from './story.js'
import {
  createMiniRun,
  driveMini,
  miniAlive,
  drillStage,
  miniAttack,
  miniDropKind,
  updateMiniSchedule,
} from './miniboss.js'
import { beginOrbit, flyOrbit } from './orbit.js'
import { SHIP_SKINS, BOSSES, clamp, lerp, setRngSeed, rand } from './heritage.js'
import {
  OD_MAX,
  OD_TIME,
  OD_FIRE,
  SCREEN_BOMB_DAMAGE,
  SCREEN_BOMB_GRACE,
  FORCE_SHIELD_COST,
  FORCE_REGEN_DELAY,
  FORCE_REGEN,
  FORCE_BREAK_TIME,
  FORCE_DAMAGE,
  FORCE_SPEED,
  AEGIS_CHARGE_MAX,
  AEGIS_AUTO_RELEASE,
  AEGIS_CHARGE_COOLDOWN,
  AEGIS_CHARGE_BASE_DAMAGE,
  AEGIS_CHARGE_PROFILES,
  CLONE_DAMAGE,
  CLONE_LIFE,
  CLONE_INVULN,
  OD_CLONES,
  CLONE_FIRE,
  CLONE_HP_MAX,
  aoeScale,
  aegisPower,
  aegisChargeSeconds,
  bombCap,
  cloneCap,
  cloakDuration,
  forceShieldMax,
  forceRadius,
  pilotDamage,
  resetPilotCombat,
} from './arsenal.js'
export const ships = Object.keys(SHIP_SKINS),
  skins = Object.values(SHIP_SKINS),
  bosses = BOSSES
export const sectors = ['晨曦轨道', '雷暴星云', '破碎地幔', '天穹圣域', '时间奇点']
export const chapters = ['DAWNBREAK', 'VIOLET STORM', 'FAULT LINE', 'ELYSIUM', 'EVENT HORIZON']
export const titles = ['虚空君王', '深渊吞噬者', '星辰巨兽', '炽天之翼', '时钟回响']
export const bombNames = ['屏幕炸弹', 'Force 指令', '相位潜行']
export const bombShort = ['炸弹', 'Force', '相位']
export const boostNames = ['火控升级', '纳米修复', '过载核心']
export const colours = [0x42eaff, 0xffbd4e, 0xe486ff]
export const scaleAt = (z) => 1 + z * 0.023
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
// Single source for wingmen visibility and their world-space attach points.
// Both the simulation's firing ports and world.js's models use these helpers.
export function wingCount(p) {
  return p.type === 0 ? Math.min(4, 2 * Math.floor((p.level + 1) / 3)) : 0
}
export function wingOffset(j) {
  return (j % 2 ? -1 : 1) * (1.93 + Math.floor(j / 2) * 1.16)
}
import { introLength, chapter, progress, pickupRadius, environment, mission, hunt, finishConvoy } from './ops.js'
const tau = 2 * Math.PI
export const meters = 4
export function targets(game, p) {
  const cone = [2.4, 1.36, 0.92][game.opts.difficulty] + (p.cloak > 0 ? 2 : 0)
  return game.actors
    .filter(
      (a) =>
        a.hp > 0 &&
        !(a.fractal && a.guard) &&
        a.z > p.z + 1 &&
        a.z < 100 &&
        !(a.big && a.z > 60) &&
        dist(p, a) < a.r + cone,
    )
    .sort((a, b) => Number(!!b.node) - Number(!!a.node) || dist(p, a) - dist(p, b) + (a.z - b.z) * 0.013)
}
export function thrust(t) {
  if (t <= 0) return 0
  const u = clamp(Math.min((1.8 - t) / 0.34, t / 0.86), 0, 1)
  return 9 * u * u * (3 - 2 * u)
}
const missionTime = (t, left) => t - 0.68 * Math.min(t, left)
export const realTime = (t, left) => t + 0.68 * Math.min(t / 0.32, left)
// Manual trim is measured along the flight path. A dash always returns to the chosen depth.
export const depthAt = (p, t = 0) => {
  const base = p.depth || 0
  return base + ((9 - base) * thrust(p.dash - t)) / 9
}
function bendAt(o, z) {
  const u = clamp(1 - z / o.startZ, 0, 1),
    r = Math.sin(u * Math.PI) * o.bend
  return [r * Math.cos(u * tau), r * Math.sin(u * tau)]
}
export function approach(p, o, slow = 0) {
  if (o.z <= p.z) return null
  let t = realTime((o.z - p.z) / -o.vz, slow)
  if (p.dash) {
    const diff = (at) => o.z + missionTime(at, slow) * o.vz - depthAt(p, at)
    let l = 0,
      h = realTime(o.z / -o.vz, slow)
    for (let a = 0.033; a < Math.min(h, p.dash); a += 0.033) {
      if (diff(a) <= 0) {
        h = a
        break
      }
      l = a
    }
    for (let j = 0; j < 11; j++) {
      const a = (l + h) * 0.5
      if (diff(a) > 0) l = a
      else h = a
    }
    t = h
  }
  const age = missionTime(t, slow),
    [dx, dy] = o.bend ? bendAt(o, o.z + age * o.vz) : [0, 0],
    x = o.x + o.vx * age + dx - (o.bx || 0),
    y = o.y + o.vy * age + dy - (o.by || 0)
  return { t, x, y, z: depthAt(p, t), d: Math.hypot(x - p.x, y - p.y) }
}
const cloneOffset = (slot) => (slot % 2 ? 1 : -1) * (1.05 + 1.1 * Math.floor(slot / 2))
function pilot(slot, code) {
  const type = Math.floor(code / 3),
    variant = code % 3,
    skin = skins[type][variant],
    max = type === 0 ? skin.maxHp + 2 : 5
  return resetPilotCombat({
    slot,
    code,
    type,
    variant,
    skin,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    hp: max,
    max,
    level: 1,
    grace: 1,
    roll: 0,
    cool: 0,
    fire: 0,
    rapid: 0,
    drive: 1,
    weapon: 0,
    beam: null,
    laserTick: 0,
  })
}
export class Flight {
  constructor(opts, notify = () => {}) {
    this.opts = { stage: 0, codes: [0], mode: 0, difficulty: 1, ...opts }
    this.notify = notify
    this.team = this.opts.codes.map((k, i) => pilot(i, k))
    this.score = 0
    this.kills = 0
    this.damage = 0
    this.maxChain = 0
    this.time = 0
    this.uid = 0
    this.medals = []
    const o = this.opts
    this.drill = o.practice === true && !o.training && !o.range && !o.orbit && drillStage(o.drill) >= 0
      ? o.drill : -1
    if (this.drill >= 0) o.stage = drillStage(this.drill)
    this.begin(o.stage)
    if (this.opts.orbit) beginOrbit(this)
  }
  begin(s, keepWeapon = false, restored = false) {
    const weapons = keepWeapon ? this.team.map((p) => p.weapon || 0) : null
    const previousMini = this.keepMini ? this.miniRun : null
    this.stage = s
    this.lastBurst = -1
    this.cause = ''
    this.freeze = 0
    this.route = this.medals.filter((m) => m.task?.done).map((m) => m.task.name)
    this.lift = this.route.includes('护送运输舰') && s === 4
    this.rescued = this.route.includes('接回逃生舱')
    this.stamp = 0
    this.merging = false
    this.allies = []
    this.beyond = false
    this.warp = 0
    this.anchor = null
    this.traceDelay = 0
    this.traces = this.team.map(() => [])
    this.lesson = this.opts.training ? { step: 0, pause: 0, age: 0, next: 0 } : null
    setRngSeed(787 + s * 147 + this.opts.mode)
    this.timer = 0
    this.speed = 35
    this.travel = 0
    this.wave = 0
    this.evades = 0
    mission(this)
    this.entry = 0
    this.focus = 100
    this.slow = 0
    this.nextWave = 1.3
    this.rally = null
    this.movement = -1
    this.spawnTime = this.opts.mode === 1 ? 1.5 : [461, 458, 458, 454, 425][s]
    if (this.lesson) {
      this.spawnTime = this.nextWave = Infinity
      this.task.disabled = true
    }
    this.actors = []
    this.shots = []
    this.drops = []
    this.beams = []
    this.boss = null
    this.phase = 'run'
    this.outro = 0
    this.combo = 0
    this.peak = 0
    this.comboTime = 0
    this.base = [this.score, this.damage, this.kills]
    this.team.forEach((p, i) => {
      Object.assign(p, {
        x: this.team.length === 1 ? 0 : i ? 2 : -2,
        y: 0,
        vx: 0,
        vy: 0,
        grace: 2,
        z: 0,
        dash: 0,
        depth: 0,
        reheat: 0,
        riposte: 0,
        perfect: 0,
        roll: 0,
        cool: 0,
        hp: Math.min(p.max, Math.max(3, p.hp) + (!restored && this.rescued && s === 1 ? 1 : 0)),
        lockId: 0,
        lockDelay: 0,
        fire: 0,
        rapid: 0,
        weapon: 0,
        beam: null,
        laserTick: 0,
      })
      resetPilotCombat(p)
    })
    if (weapons) this.team.forEach((p, i) => (p.weapon = weapons[i] || 0))
    if (this.lift) this.drop('flux', 0, 0, 44)
    if (this.opts.range) {
      this.task.disabled = true
      this.spawnTime = Infinity
      this.nextWave = 0.35
      this.team[0].level = 5
      this.team[0].drive = 3.4
    }
    if (this.drill >= 0) {
      this.task.disabled = true
      this.convoy = null
      this.spawnTime = this.nextWave = Infinity
    }
    this.miniRun = createMiniRun(this, this.drill >= 0 ? null : previousMini)
    this.keepMini = false
    this.checkpoint = JSON.parse(
      JSON.stringify({
        team: this.team,
        score: this.score,
        kills: this.kills,
        damage: this.damage,
        time: this.time,
        medals: this.medals,
        maxChain: this.maxChain,
      }),
    )
  }
  retry() {
    if (this.orbit) {
      this.begin(0)
      beginOrbit(this)
      return
    }
    if (this.beyond && this.anchor) {
      Object.assign(this, JSON.parse(JSON.stringify(this.anchor)))
      this.shots = []
      this.beams = []
      this.drops = []
      this.combo = this.freeze = 0
      this.cause = ''
      this.slow = 0
      this.traces = this.team.map(() => [])
      for (const p of this.team) {
        Object.assign(p, { weapon: 0 })
        resetPilotCombat(p)
      }
      assemble(this, !!this.anchor.fused)
      return
    }
    if (this.rally) {
      Object.assign(this, structuredClone(this.rally))
      Object.assign(this, {
        shots: [],
        beams: [],
        actors: [],
        drops: [],
        boss: null,
        entry: 0,
        phase: 'run',
        combo: 0,
        freeze: 0,
        cause: '',
        slow: 0,
        focus: 100,
        beyond: false,
        warp: 0,
        anchor: null,
        outro: 0,
        traces: this.team.map(() => []),
      })
      for (const p of this.team) {
        Object.assign(p, {
          hp: Math.max(3, p.hp),
          grace: 3,
          x: 0,
          y: 0,
          z: 0,
          dash: 0,
          roll: 0,
          depth: 0,
          weapon: 0,
        })
        resetPilotCombat(p)
      }
      return
    }
    Object.assign(this, JSON.parse(JSON.stringify(this.checkpoint)))
    // A checkpoint retry restarts the stage but must not replay mini progress
    // that was already cleared (cleared mini groups live in miniRun).
    this.keepMini = true
    this.begin(this.stage, false, true)
  }
  next(n) {
    for (let p of this.team) {
      if (!n) {
        if (p.level >= 8) p.over = (p.over || 1) + 0.12
        else p.level++
      } else if (n === 1) {
        p.max++
        p.hp = p.max
      } else if (n === 3) p.coil = (p.coil || 0) + 1
      else p.drive += 0.33
    }
    this.begin(this.stage + 1, true)
  }
  event(k, obj = {}) {
    this.notify(k, obj)
  }
  uidFor(o) {
    o.id = ++this.uid
    return o
  }
  saveRally() {
    const o = {}
    for (const k of [
      'team',
      'timer',
      'travel',
      'time',
      'nextWave',
      'wave',
      'task',
      'convoy',
      'movement',
      'damage',
      'kills',
      'score',
      'peak',
      'maxChain',
      'evades',
      'uid',
      'lastBurst',
    ])
      o[k] = this[k]
    this.rally = structuredClone(o)
  }
  addWave() {
    if (
      !this.opts.mode &&
      !this.opts.practice &&
      !this.opts.range &&
      this.timer >= (this.spawnTime * (this.movement + 1)) / 6 &&
      this.movement >= 0
    ) {
      this.saveRally()
      if (this.opts.difficulty < 2)
        for (const p of this.team) if (p.hp > 0) p.hp = Math.min(p.max, p.hp + 1)
    }
    const w = this.wave++,
      plan = wave(this, w),
      s = this.stage
    for (let i = 0; i < plan.size; i++) this.actors.push(this.uidFor(slot(this, plan, w, i, plan.size)))
    chapter(this, w, plan.size)
    for (const a of this.actors.slice(-plan.size))
      if (a.marked) {
        a.heavy = true
        a.typeId = 3
      }
    if (w % 7 === 2) {
      const dir = w % 2 ? -1 : 1
      this.actors.push(
        this.uidFor({
          ...slot(this, { ...plan, type: 5 }, 0, 0, 1),
          flank: dir,
          ax: 3.7 * dir,
          ay: 1.5 * dir,
          x: 12 * dir,
          y: 1.5 * dir,
          z: -4,
          hp: 7,
          max: 7,
        }),
      )
      this.event('flank', { x: dir * 7 })
    }
    if (w % 6 === 4 && s !== 1) this.drop('ring', 3.3 * Math.sin(w), 1.6 * Math.cos(w), 86)
    if (w % 5 === 1)
      this.drop(
        ['spread', 'laser', 'missile'][Math.floor(w / 5) % 3],
        2.3 * Math.sin(w * 0.8),
        1.45 * Math.sin(w),
        80,
      )
    if (w % 8 === 7) this.drop('repair', 0, 0, 76)
    if (w > 0 && w % 4 === 2 && !this.opts.mode && !this.opts.range)
      danger(this, s, this.team.find((p) => p.hp > 0) || this.team[0], w)
    this.nextWave += this.opts.range ? 2.24 : plan.interval
  }
  drop(kind, x, y, z) {
    this.drops.push(this.uidFor({ kind, x, y, z, age: 0 }))
  }
  spawnBoss() {
    // D1: a live mini boss owns the encounter slot and must be cleared first.
    if (this.drill >= 0 || miniAlive(this)) return
    // Campaign pilots usually arrive with fully upgraded firepower. Rush skips the pickup waves.
    const b = BOSSES[this.stage],
      endurance = this.opts.mode === 1 ? [1.86,1.91,1.46,1.38,1.33] : [6.0,4.6,3.5,2.9,2.35],
      hp = Math.round(b.hp * 0.22 * endurance[this.stage] *
        (this.team.length === 2 ? 1.63 : 1) * [0.75, 1, 1.3][this.opts.difficulty])
    this.boss = this.uidFor({
      kind: 4 + this.stage,
      big: true,
      x: 0,
      y: 0,
      z: 100,
      t: 0,
      hp,
      max: hp,
      r: 2.15,
      fire: 3,
      beam: 5.8,
      seed: 0,
      volley: 0,
      rage: false,
    })
    finishConvoy(this)
    this.entry = this.opts.cinema ? introLength : 0
    this.shots = []
    this.beams = []
    this.drops = []
    this.actors = []
    this.actors.push(this.boss)
    this.event('boss', this.boss)
  }
  shoot(a, x, y, speed, type = 0) {
    if (
      this.shots.reduce((n, o) => n + Number(!!o.hostile && !o.dead), 0) >=
      (this.boss ? [40, 57, 74] : [18, 26, 34])[this.opts.difficulty]
    )
      return
    const life = Math.max(0.08, a.z / speed)
    const bend = a.typeId === 7 || a.typeId === 13 ? (type === 5 ? 1.18 : -1.18) * (a.side || 1) : 0
    this.shots.push(
      this.uidFor({
        hostile: true,
        bend,
        startZ: a.z,
        kind: type,
        x: a.x,
        y: a.y,
        z: a.z,
        vx: (x - a.x) / life,
        vy: (y - a.y) / life,
        vz: -speed,
        r: type === 1 ? 0.5 : 0.32,
      }),
    )
  }
  attack(a) {
    let s = this.stage,
      p = this.team.filter((p) => p.hp > 0).sort((l, r) => dist(a, l) - dist(a, r))[0]
    if (!p) return
    let x = p.x,
      y = p.y
    if (p.type === 2 && p.cloak > 0) x += Math.sin(this.timer * 3) * 4
    if (!a.big) {
      if (a.typeId !== undefined) return assault(this, a, { ...p, x, y })
      this.shoot(a, x, y, 17 + s * 1.5)
      a.fire = 2.7
      return
    }
    bossPattern(this, a, x, y)
  }
  openGuard(b) {
    b.deployed = true
    b.guard = 2
    const hp = (12 + this.stage * 3) * (this.team.length > 1 ? 1.4 : 1)
    for (let side of [-1, 1]) {
      const node = this.uidFor({
        node: true,
        kind: 9,
        side,
        z: b.z - 13,
        t: 0,
        x: b.x + side * 3,
        y: b.y,
        hp,
        max: hp,
        fire: 1.85 + side * 0.42,
        r: 1.02,
        seed: side,
      })
      this.actors.push(node)
    }
    this.event('guard', b)
  }
  swapPilot(type) {
    if (!this.opts.range || ![0, 1, 2].includes(type)) return
    const p = this.team[0]
    const next = pilot(0, type * 3 + (this.opts.codes[0] % 3))
    Object.assign(p, next, {
      level: 5,
      drive: 3.4,
      x: p.x,
      y: p.y,
      vx: p.vx,
      vy: p.vy,
      grace: 0,
      beam: null,
      laserTick: 0,
    })
    resetPilotCombat(p)
    this.shots = this.shots.filter((s) => s.hostile)
  }
  hurt(p, source = '碰撞') {
    if (
      this.opts.range ||
      this.lesson ||
      p.hp <= 0 ||
      p.grace > 0 ||
      p.roll > 0 ||
      p.odT > 0 ||
      p.cloak > 0
    )
      return
    // D4: AEGIS Force absorbs any direct hit while attached and charged.
    if (p.type === 1 && p.force === 'attached' && p.shield > 0) {
      p.shield = Math.max(0, p.shield - FORCE_SHIELD_COST)
      p.regen = FORCE_REGEN_DELAY
      p.grace = Math.max(p.grace, 0.18)
      this.event('shieldHit', p)
      if (p.shield <= 0) {
        p.shield = 0
        p.force = 'broken'
        p.forceT = FORCE_BREAK_TIME
        p.grace = Math.max(p.grace, 1.2)
        this.event('shieldBreak', p)
      }
      return
    }
    p.hp--
    this.damage++
    p.grace = 1.45
    this.comboTime = 0
    this.combo = 0
    this.cause = source
    this.event('hurt', p)
    if (p.hp <= 0) {
      p.clones = []
      p.odSpawned = false
      p.cloak = 0
      p.od = p.odT = 0
      p.beam = null
    }
    if (!this.team.some((x) => x.hp > 0)) {
      this.phase = 'lost'
      for (const q of this.team) q.beam = null
      this.event('lost')
    }
  }
  hit(a, d, shot) {
    if (a.node && !this.actors.includes(a)) return
    if (this.phase !== 'run' || (a.fractal && a.guard) || a.hp <= 0 || (a.big && a.z > 60)) return
    if (a.echo !== undefined && this.boss?.guard) d *= 0.83
    if (a.big && a.guard) d *= 0.24
    if (a.big && a.stun > 0) d *= 1.45
    if (shot?.timeline && a.big) d = Math.min(d, Math.max(0, a.hp - 1))
    const before = a.hp
    a.hp -= d
    a.guarded = !!a.guard
    a.critical = !!(a.stun > 0 || shot?.charged)
    if (!a.flash || a.hp <= 0) {
      this.event('impact', {
        ...a,
        x: shot?.x ?? a.x,
        y: shot?.y ?? a.y,
        z: shot?.z ?? a.z,
        round: shot?.kind,
        damage: Math.min(before, d),
      })
    }
    if (a.heavy && !a.cracked && a.hp > 0 && a.hp <= a.max * 0.5) {
      a.cracked = true
      if (!this.opts.calm) this.freeze = 0.047
      this.event('crack', a)
    }
    a.flash = 0.075
    if (a.hp > 0) {
      if (a.mini) {
        if (!a.rage && a.hp < a.max * 0.5) {
          a.rage = true
          this.event('miniRage', a)
        }
        return
      }
      if (a.big && !a.deployed && a.hp < a.max * 0.72) this.openGuard(a)
      if (a.big && a.hp < a.max * 0.5 && !a.rage) {
        a.rage = true
        a.enrageTime = a.t
        this.event('rage', a)
      }
      return
    }
    if (a.crystal) {
      this.merging = true
      this.anchor = JSON.parse(
        JSON.stringify({
          fused: true,
          team: this.team,
          score: this.score,
          kills: this.kills,
          damage: this.damage,
          time: this.time,
          timer: this.timer,
          peak: this.peak,
          maxChain: this.maxChain,
          evades: this.evades,
          task: this.task,
        }),
      )
      fracture(this)
      return
    }
    this.combo++
    this.comboTime = 3.6
    this.peak = Math.max(this.peak, this.combo)
    this.maxChain = Math.max(this.maxChain, this.combo)
    this.kills++
    if (a.marked) progress(this)
    this.focus = Math.min(100, this.focus + 3.5)
    a.bounty = Math.round(
      (a.mini ? a.bountyBase || 1800 : a.big ? 5000 : 120 + 60 * a.kind) *
        (1 + Math.min(4, this.combo * 0.12)),
    )
    this.score += a.bounty
    a.combo = this.combo
    a.silentTail = this.timer - this.lastBurst < 0.045
    if (!a.silentTail) this.lastBurst = this.timer
    if (!a.big && !this.lesson && this.combo % 5 === 0) {
      for (const p of this.team) {
        if (p.hp > 0) this.gainOd(p, 12)
        if (p.coil) {
          this.focus = Math.min(100, this.focus + p.coil * 7)
          p.reheat = Math.max(0, p.reheat - 0.5 * p.coil)
        }
      }
    }
    if (!a.big && (a.heavy || a.node) && !this.opts.calm) this.freeze = 0.062
    this.event('explode', a)
    if (a.big) {
      this.entry = 0
      this.slow = 0
      this.drops = []
      if (this.stage === 4 && !a.fractal) {
        this.anchor = JSON.parse(
          JSON.stringify({
            team: this.team,
            score: this.score,
            kills: this.kills,
            damage: this.damage,
            time: this.time,
            timer: this.timer,
            peak: this.peak,
            maxChain: this.maxChain,
            evades: this.evades,
            task: this.task,
          }),
        )
        fracture(this)
        return
      }
      if (a.fractal) this.event('answer')
      this.outro = 2.2
      this.phase = 'exit'
      this.shots = []
      this.beams = []
      this.actors = []
      for (const p of this.team) {
        p.beam = null
        p.clones = []
        p.odSpawned = false
        p.cloak = 0
      }
      return
    }
    if (a.mini) {
      this.event('miniDown', a)
      this.drop(miniDropKind(a.miniType), clamp(a.x, -6.6, 6.6), clamp(a.y, -3, 3), Math.max(a.z, 24))
      const remaining = this.actors.some(
        (x) => x !== a && x.mini && x.miniGroup === a.miniGroup && x.hp > 0,
      )
      if (!remaining && this.miniRun?.stage === this.stage && this.miniRun.cleared <= a.miniGroup) {
        this.miniRun.cleared = a.miniGroup + 1
        // Old wave deadlines expire during a duel. Never replay the backlog
        // in successive frames, or drown the reward in the next formation.
        this.nextWave = Math.max(this.nextWave, this.timer + 2.4)
        if (this.drill >= 0) {
          this.outro = 1.5
          this.slow = this.freeze = 0
          this.shots = []
          this.beams = []
          this.drops = []
          this.actors = []
          for (const p of this.team) {
            p.beam = null
            p.clones = []
            p.odLinks = null
          }
        }
        this.event('miniClear', {
          stage: this.stage,
          group: a.miniGroup,
          miniTypes: this.miniRun.schedule[a.miniGroup]?.types || [],
          cleared: this.miniRun.cleared,
        })
      }
    }
    if (a.node && this.boss?.hp > 0) {
      if (a.echo !== undefined) releasePilot(this, a)
      if (a.echo !== undefined) this.event('sever', { index: a.echo, x: a.x })
      if (!--this.boss.guard) {
        if (!this.opts.calm) this.freeze = 0.085
        this.boss.stun = 2.7
        this.boss.beam = 3.6
        this.beams = []
        // The current shot iterator still holds the old array.
        for (const o of this.shots) if (o.hostile) o.dead = true
        this.shots = this.shots.filter((o) => !o.hostile)
        this.score += 850
        this.event('break', this.boss)
      }
      return
    }
    if (this.kills % 5 === 0)
      this.drop(
        ['power', 'flux', 'repair'][(this.kills / 5 - 1) % 3],
        clamp(a.x, -6.6, 6.6),
        clamp(a.y, -3, 3),
        Math.max(a.z, 24),
      )
  }
  // D2: OD is per pilot and fills from combo/kill, graze, perfect dodge and pickups.
  gainOd(p, n) {
    if (p.hp <= 0 || !n) return false
    n *= p.drive || 1
    if (p.odT > 0) {
      p.odT = Math.min(OD_TIME, p.odT + n * 0.02)
      return false
    }
    p.od = Math.min(OD_MAX, p.od + n)
    if (p.od >= OD_MAX) {
      p.od = 0
      p.odT = OD_TIME
      this.event('overdrive', p)
      return true
    }
    return false
  }
  // D3-D5: the old bomb / Force / phase key. One rising edge is one press.
  useBomb(p) {
    if (p.hp <= 0) return false
    if (p.type === 0) {
      if (p.bombs <= 0) return false
      p.bombs--
      p.manual = (p.manual || 0) + 1
      p.grace = Math.max(p.grace, SCREEN_BOMB_GRACE)
      this.shots = this.shots.filter((o) => !o.hostile)
      this.beams = []
      for (const a of [...this.actors])
        this.hit(a, SCREEN_BOMB_DAMAGE * aoeScale(a), {
          x: a.x,
          y: a.y,
          z: a.z,
          kind: p.type,
          owner: p.slot,
          charged: true,
        })
      this.event('bomb', p)
      return true
    }
    if (p.type === 1) {
      if (p.force === 'broken') {
        if (p.bombs <= 0) return false
        p.bombs--
        p.manual = (p.manual || 0) + 1
        p.force = 'attached'
        p.shield = forceShieldMax(p)
        p.forceT = 0
        p.forceX = p.x
        p.forceY = p.y
        p.forceZ = p.z
        p.grace = Math.max(p.grace, 1.5)
        this.event('force', p)
        return true
      }
      if (p.force === 'attached') {
        if (p.bombs <= 0) return false
        p.bombs--
        p.manual = (p.manual || 0) + 1
        p.charging = false
        p.charge = 0
        p.chargeAuto = 0
        p.force = 'detached'
        p.forceX = p.x
        p.forceY = p.y
        p.forceZ = p.z + 2
        p.forceHits = []
        this.aegisLaneHit(p)
        this.event('force', p)
        return true
      }
      if (p.force === 'detached') {
        p.manual = (p.manual || 0) + 1
        p.force = 'returning'
        this.event('force', p)
        return true
      }
      return false
    }
    if (p.type === 2) {
      if (p.bombs <= 0) return false
      p.bombs--
      p.manual = (p.manual || 0) + 1
      const duration = cloakDuration(p)
      p.cloak = duration
      p.grace = Math.max(p.grace, duration + 0.2)
      this.phantomClones(p, p.variant === 2 ? 2 : 1)
      this.event('phase', p)
      return true
    }
    return false
  }
  aegisLaneHit(p) {
    const lane = forceRadius(p)
    this.shots = this.shots.filter(
      (o) => !(o.hostile && o.z > p.z - 1 && Math.hypot(o.x - p.x, o.y - p.y) < lane + o.r),
    )
    for (const a of [...this.actors]) {
      if (a.z <= p.z - 1 || Math.hypot(a.x - p.x, a.y - p.y) > lane + a.r * 0.45) continue
      this.hit(a, FORCE_DAMAGE * aoeScale(a), {
        x: a.x,
        y: a.y,
        z: a.z,
        kind: p.type,
        owner: p.slot,
        charged: true,
        weapon: 1,
      })
    }
  }
  aegisForceCollide(p) {
    const rad = forceRadius(p)
    this.shots = this.shots.filter(
      (o) =>
        !(
          o.hostile &&
          Math.abs(o.z - p.forceZ) < 2.2 &&
          Math.hypot(o.x - p.forceX, o.y - p.forceY) < rad + o.r
        ),
    )
    for (const a of [...this.actors]) {
      if (a.hp <= 0 || p.forceHits.includes(a.id)) continue
      if (Math.hypot(a.x - p.forceX, a.y - p.forceY) > rad + a.r * 0.35) continue
      if (Math.abs(a.z - p.forceZ) > (a.big ? 4.5 : 2.2)) continue
      p.forceHits.push(a.id)
      this.hit(a, FORCE_DAMAGE * aoeScale(a), {
        x: a.x,
        y: a.y,
        z: a.z,
        kind: p.type,
        owner: p.slot,
        charged: true,
        weapon: 1,
      })
    }
  }
  updateAegis(p, i, dt) {
    if (p.force === 'broken') {
      p.forceT = Math.max(0, p.forceT - dt)
      if (p.forceT <= 0) {
        p.force = 'attached'
        p.shield = Math.max(20, Math.round(forceShieldMax(p) * 0.5))
        p.forceX = p.x
        p.forceY = p.y
        p.forceZ = p.z
        p.grace = Math.max(p.grace, 1.2)
        this.event('shieldRestore', p)
      }
    } else if (p.force === 'attached') {
      p.forceX = p.x
      p.forceY = p.y
      p.forceZ = p.z
      const max = forceShieldMax(p)
      if (p.shield < max && p.regen <= 0) p.shield = Math.min(max, p.shield + FORCE_REGEN * dt)
      const rad = forceRadius(p) * 0.85
      let blocked = 0
      for (const o of this.shots) {
        if (!o.hostile || o.dead || Math.abs(o.z - p.z) > 1.3) continue
        if (Math.hypot(o.x - p.x, o.y - p.y) < rad + o.r) {
          o.dead = true
          blocked++
        }
      }
      if (blocked > 0 && p.shield > 0) {
        p.shield = Math.max(0, p.shield - FORCE_SHIELD_COST * blocked)
        p.regen = FORCE_REGEN_DELAY
        p.grace = Math.max(p.grace, 0.18)
        this.event('shieldHit', p)
        if (p.shield <= 0) {
          p.shield = 0
          p.force = 'broken'
          p.forceT = FORCE_BREAK_TIME
          p.grace = Math.max(p.grace, 1.2)
          this.event('shieldBreak', p)
        }
      }
    } else if (p.force === 'detached') {
      p.forceZ += FORCE_SPEED * dt
      this.aegisForceCollide(p)
      if (p.forceZ > 80) p.force = 'returning'
    } else if (p.force === 'returning') {
      const dx = p.x - p.forceX,
        dy = p.y - p.forceY,
        dz = p.z - p.forceZ,
        d = Math.hypot(dx, dy, dz)
      if (d < 0.5) {
        p.force = 'attached'
        p.forceX = p.x
        p.forceY = p.y
        p.forceZ = p.z
      } else {
        const step = Math.min(d, FORCE_SPEED * dt)
        p.forceX += (dx / d) * step
        p.forceY += (dy / d) * step
        p.forceZ += (dz / d) * step
      }
    }
    if (p.aegisCool > 0) p.aegisCool = Math.max(0, p.aegisCool - dt)
    const pressed = !!i.charge
    if (p.odT > 0) {
      if (p.charging) {
        p.charging = false
        p.charge = 0
        p.chargeAuto = 0
      }
      p.odShotT = (p.odShotT || 0) - dt
      if (p.odShotT <= 0) {
        p.odShotT = 0.5
        this.aegisAutoCharge(p)
      }
    } else {
      if (pressed && !p.chargeHeld && p.aegisCool <= 0) {
        if (!p.charging) {
          p.charging = true
          p.charge = 0
          p.chargeAuto = 0
        } else if (p.charge * aegisChargeSeconds(p) >= 0.35) this.aegisRelease(p)
        else {
          p.charging = false
          p.charge = 0
          p.chargeAuto = 0
        }
      }
      if (p.charging) {
        p.charge = Math.min(1, p.charge + dt / aegisChargeSeconds(p))
        if (p.charge >= 1) {
          p.chargeAuto += dt
          if (p.chargeAuto >= AEGIS_AUTO_RELEASE) this.aegisRelease(p)
        } else p.chargeAuto = 0
      }
    }
    p.chargeHeld = pressed
    if (p.nBurstLeft > 0) {
      p.nBurstT -= dt
      while (p.nBurstT <= 0 && p.nBurstLeft > 0) {
        p.nBurstLeft--
        p.nBurstT += 0.03
        this.aegisFireNBurst(p)
      }
    }
  }
  aegisNormalDps(p) {
    const tier = Math.min(3, Math.floor(p.level / 2)),
      base = 2 + tier,
      lvl = 1 + p.level * 0.1,
      mode = p.weapon || 0
    if (mode === 1) return (base * 1.2 * lvl) / (0.16 * 0.69 * 1.08)
    if (mode === 2) return (base * 0.455 * lvl * (p.skin?.laserRate?.[tier] || 1)) / 0.08
    if (mode === 3) return (base * 2.12 * lvl) / (0.16 * 1.67 * 1.08)
    return (base * lvl) / (0.16 * 1.08)
  }
  aegisAutoCharge(p) {
    const power = aegisPower(p)
    const baseT = power <= 1 ? 0.35 : power === 2 ? 0.8 : 1.3
    const sec = Math.max(0.36, baseT * (aegisChargeSeconds(p) / AEGIS_CHARGE_MAX))
    p.charge = Math.min(1, sec / aegisChargeSeconds(p))
    this.aegisRelease(p, true)
  }
  aegisFireNBurst(p) {
    const count = Math.max(2, p.nBurstCount || 4),
      dmg = (p.nBurstDamage || 0) / count,
      lock = targets(this, p)
    for (let n = 0; n < count; n++)
      this.shots.push(
        this.uidFor({
          x: p.x + (n - (count - 1) / 2) * 0.32,
          y: p.y,
          z: p.z + 1,
          vx: 0,
          vy: 0,
          vz: 115,
          weapon: 0,
          kind: p.type,
          owner: p.slot,
          charged: true,
          target: lock.length ? lock[n % lock.length] : null,
          damage: dmg,
          r: 0.3,
        }),
      )
  }
  aegisRelease(p, auto = false) {
    const prof =
      AEGIS_CHARGE_PROFILES[['normal', 'spread', 'laser', 'missile'][p.weapon || 0]] ||
      AEGIS_CHARGE_PROFILES.normal
    const power = aegisPower(p)
    const seconds = Math.max(0.35, p.charge * aegisChargeSeconds(p))
    const total =
      this.aegisNormalDps(p) *
      seconds *
      1.35 *
      AEGIS_CHARGE_BASE_DAMAGE *
      (p.skin?.chargeDamageMult || 1) *
      (p.odT > 0 ? 1.2 : 1) *
      (p.postOd > 0 ? 1 + (p.skin?.postOdBuff || 0) : 1)
    const lock = targets(this, p)
    if (prof.kind === 'fan') {
      const count = (3 + power * 2) * 2,
        per = total / count
      for (let i = 0; i < count; i++) {
        const a = (i - (count - 1) / 2) * 0.0475
        this.shots.push(
          this.uidFor({
            x: p.x,
            y: p.y,
            z: p.z + 1,
            vx: Math.sin(a) * 90,
            vy: 0,
            vz: Math.cos(a) * 90,
            weapon: 1,
            kind: p.type,
            owner: p.slot,
            charged: true,
            target: lock.length ? lock[i % lock.length] : null,
            damage: per,
            r: 0.36,
          }),
        )
      }
    } else if (prof.kind === 'beam') {
      const half = 1.4 + (power - 1) * 0.25
      for (const a of [...this.actors]) {
        if (a.hp <= 0 || a.z <= p.z - 1) continue
        if (Math.abs(a.x - p.x) > half + a.r * 0.3) continue
        this.hit(a, total, {
          x: a.x,
          y: a.y,
          z: a.z,
          kind: p.type,
          owner: p.slot,
          charged: true,
          weapon: 2,
        })
      }
    } else if (prof.kind === 'swarm') {
      const per = total / 10
      for (let m = 0; m < 10; m++)
        this.shots.push(
          this.uidFor({
            x: -5.5 + 11 * (m / 9),
            y: p.y,
            z: p.z + 1,
            vx: 0,
            vy: 0,
            vz: 62,
            weapon: 3,
            kind: p.type,
            owner: p.slot,
            charged: true,
            target: lock.length ? lock[m % lock.length] : null,
            damage: per,
            r: 0.54,
          }),
        )
    } else {
      const baseN = [2, 3, 4, 5][power - 1] || 2
      p.nBurstLeft = 3
      p.nBurstT = 0
      p.nBurstDamage = total / 3
      p.nBurstCount = baseN * 2
    }
    p.charging = false
    p.charge = 0
    p.chargeAuto = 0
    p.aegisCool = auto ? 0 : AEGIS_CHARGE_COOLDOWN
    this.event('lance', p)
  }
  phantomClones(p, n) {
    const cap = cloneCap(p)
    const slots = new Set(p.clones.filter((c) => !c.od).map((c) => c.slot))
    for (let i = 0; i < n; i++) {
      if (slots.size >= cap) break
      let slot = 0
      while (slots.has(slot)) slot++
      slots.add(slot)
      const off = cloneOffset(slot),
        hp = p.cloneHp
      const c = this.uidFor({
        od: false,
        x: clamp(p.x + off, -7.4, 7.4),
        y: p.y - 0.45,
        z: p.z + 0.4,
        hp,
        maxHp: hp,
        invuln: 0,
        weapon: p.weapon,
        power: p.level,
        damageMult: CLONE_DAMAGE,
        fire: 0.12 + rand(0, 0.06),
        age: 0,
        life: CLONE_LIFE,
        slot,
        spawn: 0.24,
        targetId: 0,
        retarget: 0,
        beam: null,
        beamT: 0,
        code: p.code,
        owner: p.slot,
      })
      p.clones.push(c)
      this.event('clone', c)
    }
  }
  findCloneTarget(p, c) {
    let best = null,
      bd = Infinity
    for (const a of this.actors) {
      if (!a || a.hp <= 0 || (a.fractal && a.guard) || (a.big && a.z > 60)) continue
      const dz = a.z - c.z
      if (dz < -2) continue
      const d = Math.hypot(a.x - c.x, a.y - c.y, dz)
      if (d < bd) {
        bd = d
        best = a
      }
    }
    return best
  }
  fireClone(p, c) {
    const power = c.power || 1,
      tier = Math.min(3, Math.floor(power / 2)),
      base = 2 + tier,
      mode = c.weapon || 0,
      target = this.findCloneTarget(p, c),
      mult = 1 + power * 0.1
    if (mode === 2) {
      if (!target) return
      const dmg = base * 0.455 * (c.damageMult || CLONE_DAMAGE) * mult
      this.hit(target, dmg * (target.big ? 0.7 : 1), {
        x: target.x,
        y: target.y,
        z: target.z,
        kind: p.type,
        owner: p.slot,
        charged: false,
        weapon: 2,
        clone: c.id,
      })
      c.beam = { tx: target.x, ty: target.y, tz: target.z, echo: target.echo }
      c.beamT = 0.14
      return
    }
    const n = Math.max(1, mode === 1 ? base + 4 : mode === 3 ? Math.ceil(base / 2) : base),
      shape = [1, 1.2, 0.91, 2.12][mode] || 1,
      total = base * shape * mult * (c.damageMult || CLONE_DAMAGE),
      per = total / n
    for (let j = 0; j < n; j++) {
      const off = j - (n - 1) / 2
      this.shots.push(
        this.uidFor({
          x: c.x + off * (mode === 3 ? 0.36 : 0.32),
          y: c.y,
          z: c.z + 1,
          vx: mode === 1 ? off * 4.5 : mode === 3 ? off * 4 : 0,
          vy: mode === 3 ? Math.cos(j * 2.44) * 3 : 0,
          vz: [91, 83, 144, 62][mode],
          weapon: mode,
          kind: p.type,
          owner: p.slot,
          charged: false,
          target,
          damage: per,
          r: mode === 3 ? 0.54 : mode === 1 ? 0.36 : 0.24,
          clone: c.id,
        }),
      )
    }
  }
  updateClones(p, dt) {
    if (p.odT > 0 && !p.odSpawned) {
      p.odSpawned = true
      for (let i = 0; i < OD_CLONES; i++) {
        const c = this.uidFor({
          od: true,
          x: -6.4 + i * 3.2,
          y: clamp(p.y, -3.2, 3.2),
          z: p.z,
          hp: 999999,
          maxHp: 999999,
          invuln: 0,
          weapon: Math.floor(rand(0, 4)),
          power: p.level,
          damageMult: CLONE_DAMAGE,
          fire: 0.1 + i * 0.045,
          age: 0,
          life: 1e9,
          slot: i,
          spawn: 0.3,
          targetId: 0,
          retarget: 0,
          beam: null,
          beamT: 0,
          code: p.code,
          owner: p.slot,
        })
        p.clones.push(c)
      }
      this.event('odClones', p)
    } else if (p.odT <= 0 && p.odSpawned) {
      p.odSpawned = false
      p.clones = p.clones.filter((c) => !c.od)
      this.event('odClonesEnd', p)
    }
    // A clone shot can kill the boss and run the exit cleanup, which replaces
    // p.clones while this loop is running. Keep the launched array local.
    const clones = p.clones
    for (let i = clones.length - 1; i >= 0; i--) {
      // Exit/death cleanup may have already replaced the roster pointer.
      if (p.clones !== clones) break
      const c = clones[i]
      if (!c) continue
      c.age += dt
      if (c.invuln > 0) c.invuln = Math.max(0, c.invuln - dt)
      if (c.spawn > 0) c.spawn = Math.max(0, c.spawn - dt)
      if (c.beamT > 0) {
        c.beamT -= dt
        if (c.beamT <= 0) c.beam = null
      }
      if (!c.od && (c.hp <= 0 || c.age > c.life)) {
        clones.splice(i, 1)
        this.event('cloneDown', c)
        continue
      }
      if (!c.od) {
        c.retarget -= dt
        let target = c.targetId
          ? this.actors.find((a) => a.id === c.targetId && a.hp > 0)
          : null
        if (!target || c.retarget <= 0) {
          target = this.findCloneTarget(p, c)
          c.targetId = target?.id || 0
          c.retarget = 0.45
        }
        // Keep pairs separated when every clone acquires the same enemy.
        const tx = clamp(clamp(target?.x ?? p.x, -5.2, 5.2) + cloneOffset(c.slot), -7.4, 7.4),
          ty = clamp(p.y - 0.45 - c.slot * 0.28, -3.4, 3.4),
          tz = Math.max(-0.5, p.z + 0.4)
        const dx = tx - c.x,
          dy = ty - c.y,
          dz = tz - c.z
        c.x += Math.sign(dx) * Math.min(Math.abs(dx), 4.2 * dt)
        c.y += Math.sign(dy) * Math.min(Math.abs(dy), 2.4 * dt)
        c.z += Math.sign(dz) * Math.min(Math.abs(dz), 2.4 * dt)
      }
      c.fire -= dt
      if (c.fire <= 0 && c.spawn <= 0) {
        c.fire = CLONE_FIRE[c.weapon] || CLONE_FIRE[0]
        this.fireClone(p, c)
      }
    }
  }
  firePort(p, j, wings, main, mode, unit, lock) {
    const target = lock.length ? lock[j % lock.length] : undefined
    let origin, off
    if (j < wings) {
      origin = wingOffset(j)
      off = (j - (wings - 1) * 0.5) * 0.45
    } else {
      const k = j - wings
      off = (k - (main - 1) * 0.5) * 0.45
      origin = off
    }
    this.shots.push(
      this.uidFor({
        x: p.x + origin,
        y: p.y,
        z: p.z + 1,
        vx: mode === 1 ? off * 10.2 : mode === 3 ? off * 11 : off * 0.7,
        vy: mode === 3 ? Math.cos(j * 2.44) * 6 : 0,
        vz: [91, 83, 144, 62][mode],
        weapon: mode,
        delay: mode === 1 ? 0.22 : mode === 3 ? 0.27 : 0,
        kind: p.type,
        owner: p.slot,
        charged: !!(p.riposte || p.odT > 0),
        target,
        damage: unit,
        r: mode === 3 ? 0.54 : mode === 1 ? 0.36 : 0.24,
      }),
    )
  }
  // VECTOR OD volleys keep the normal wing shots and replace the main guns
  // with the old 2D special shapes. The main-gun damage budget is preserved
  // and gets the shared x1.2 OD factor, so the visible shape changes without
  // silently multiplying the whole volley's damage.
  vectorOdPattern(p, mode, base, total, main, unit, lock) {
    const pick = (j) => (lock.length ? lock[j % lock.length] : null)
    const budget = main * unit
    const push = (x, y, props) =>
      this.shots.push(
        this.uidFor({
          x,
          y,
          z: p.z + 1,
          kind: p.type,
          owner: p.slot,
          charged: true,
          r: mode === 3 ? 0.54 : mode === 1 ? 0.36 : 0.24,
          ...props,
        }),
      )
    if (mode === 0) {
      const sum = 15 + 3,
        per = budget / sum
      for (let row = 0; row < 3; row++)
        for (let i = -2; i <= 2; i++)
          push(p.x + i * 0.45, p.y - row * 0.28, {
            vx: 0,
            vy: 0,
            vz: 96,
            weapon: 0,
            damage: per,
            target: pick(row * 5 + i + 2),
          })
      push(p.x - 1.1, p.y - 0.1, {
        vx: -10,
        vy: 0,
        vz: 90,
        weapon: 0,
        damage: per * 1.5,
        target: pick(0),
      })
      push(p.x + 1.1, p.y - 0.1, {
        vx: 10,
        vy: 0,
        vz: 90,
        weapon: 0,
        damage: per * 1.5,
        target: pick(1),
      })
    } else if (mode === 1) {
      const n = 18,
        per = budget / n
      for (let i = 0; i < n; i++) {
        const a = (i / n) * tau + this.timer * 0.6
        push(p.x, p.y, {
          vx: Math.cos(a) * 16,
          vy: Math.sin(a) * 11,
          vz: 86,
          weapon: 1,
          damage: per,
          target: pick(i),
        })
      }
    } else if (mode === 3) {
      const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ],
        per = budget / 12
      for (let g = 0; g < 4; g++)
        for (let j = -1; j <= 1; j++) {
          const d = dirs[g]
          push(p.x + (d[0] !== 0 ? j * 0.36 : j * 0.2), p.y + (d[1] !== 0 ? j * 0.2 : j * 0.36), {
            vx: d[0] * 10,
            vy: d[1] * 10,
            vz: 62,
            weapon: 3,
            damage: per,
            target: pick(g * 3 + j + 1),
            delay: 0.08,
          })
        }
    }
  }
  laserOdChain(p, primaries, tick) {
    if (p.type !== 0 || p.odT <= 0) return
    const seen = new Set(primaries.map((o) => o.actor.id)),
      links = [],
      first = []
    const pick = (src) =>
      this.actors
        .filter(
          (a) =>
            a.hp > 0 &&
            !a.big &&
            !(a.fractal && a.guard) &&
            !seen.has(a.id) &&
            Math.hypot(a.x - src.x, a.y - src.y) < 6 &&
            Math.abs(a.z - src.z) < 10,
        )
        .sort(
          (l, r) =>
            Math.hypot(l.x - src.x, l.y - src.y) - Math.hypot(r.x - src.x, r.y - src.y),
        )
    for (const { actor: src } of primaries.slice(0, 4))
      for (const a of pick(src).slice(0, 3)) {
        seen.add(a.id)
        first.push({ actor: a, from: src })
        this.hit(a, tick * 0.5, {
          x: a.x,
          y: a.y,
          z: a.z,
          kind: p.type,
          owner: p.slot,
          charged: true,
          weapon: 2,
        })
        links.push({ x1: src.x, y1: src.y, z1: src.z, x2: a.x, y2: a.y, z2: a.z, e1: src.echo, e2: a.echo })
      }
    for (const { actor: src } of first.slice(0, 8))
      for (const a of pick(src).slice(0, 2)) {
        seen.add(a.id)
        this.hit(a, tick * 0.25, {
          x: a.x,
          y: a.y,
          z: a.z,
          kind: p.type,
          owner: p.slot,
          charged: true,
          weapon: 2,
        })
        links.push({ x1: src.x, y1: src.y, z1: src.z, x2: a.x, y2: a.y, z2: a.z, e1: src.echo, e2: a.echo })
      }
    p.odLinks = links
    p.odLinkT = 0.12
  }
  updatePilot(p, i, dt) {
    // Beams are rebuilt every update; dropping this here also stops them on death/phase changes.
    p.beam = null
    if (p.odLinkT > 0) p.odLinkT -= dt
    else p.odLinks = null
    if (p.hp <= 0) return
    for (let k of [
      'roll',
      'cool',
      'grace',
      'fire',
      'rapid',
      'regen',
      'dash',
      'reheat',
      'riposte',
      'perfect',
      'cloak',
      'postOd',
    ])
      p[k] = Math.max(0, p[k] - dt)
    // Lock feedback is in seconds, not shot calls (lasers update every frame).
    p.lockDelay = Math.max(0, (p.lockDelay || 0) - dt)
    const wasOd = p.odT > 0
    p.odT = Math.max(0, p.odT - dt)
    if (wasOd && p.odT === 0) {
      if (p.type === 1 && p.skin.postOdBuff) p.postOd = 2
      this.event('odEnd', p)
    }
    if (i.dash && !p.reheat && !p.dash) {
      p.dash = 1.8
      p.reheat = 4.5
      p.grace = Math.max(p.grace, 0.32)
      this.event('dash', p)
    }
    if (!this.lesson && !p.dash)
      p.depth = clamp((p.depth || 0) + clamp(i.trim || 0, -1, 1) * dt * 5.45, 0, 6)
    p.z = depthAt(p)
    const vec = (v, t, n) => (Number.isFinite(t) ? clamp((t - v) * 8, -14, 14) : clamp(n || 0, -1, 1) * 11)
    p.vx = lerp(p.vx, vec(p.x, i.tx, i.x), 1 - Math.exp(-14 * dt))
    p.vy = lerp(p.vy, vec(p.y, i.ty, i.y), 1 - Math.exp(-14 * dt))
    if (i.roll && !p.cool) {
      p.roll = 0.41
      p.cool = 1.65
      p.grace = Math.max(0.5, p.grace)
      if (
        this.shots.some((o) => {
          if (!o.hostile || o.z > p.z + 14) return false
          let a = approach(p, o, this.slow)
          return a && a.t < 0.26 && a.d < o.r + 0.45
        }) ||
        this.beams.some(
          (b) => during(b, p) >= 0 && realTime(during(b, p), this.slow) < 0.26 && forecast(b, p),
        )
      ) {
        p.riposte = 2.1
        p.perfect = 0.52
        p.reheat = 0
        this.gainOd(p, 22)
        this.score += 450
        this.evades++
        this.focus = Math.min(100, this.focus + 30)
        if (this.stage === 4) progress(this)
        this.event('perfect', p)
      }
      p.dir = p.vx < 0 ? -1 : 1
      this.event('roll', p)
    }
    const speed = dt * (p.roll > 0 ? 1.68 : 1)
    p.x = clamp(p.x + p.vx * speed, -7.6, 7.6)
    p.y = clamp(p.y + p.vy * speed, -3.7, 3.7)
    // D3-D5: the old skill key is now a bomb / Force / phase press.
    if (i.bomb && !p.bombHeld) this.useBomb(p)
    p.bombHeld = !!i.bomb
    if (p.type === 1) this.updateAegis(p, i, dt)
    if (p.type === 2) this.updateClones(p, dt)
    if (this.phase !== 'run' || this.outro) return
    // Legacy AEGIS held normal fire while charging and during OD auto-cannon.
    if (p.type === 1 && (p.charging || p.odT > 0)) {
      p.laserTick = 0
      return
    }
    if ((p.weapon || 0) === 2) {
      this.laserFire(p, dt)
      return
    }
    p.laserTick = 0
    if (p.fire > 0) return
    const tier = Math.min(3, Math.floor(p.level / 2)),
      extra = p.type === 0 ? p.variant : 0,
      base = 2 + tier + extra,
      mode = p.weapon || 0,
      n = mode === 1 ? base + 4 : mode === 2 ? Math.min(base, 3) : mode === 3 ? Math.ceil(base / 2) : base,
      wings = wingCount(p),
      total = Math.max(n, wings + 1),
      main = total - wings
    let lock = targets(this, p)
    if (lock[0] && p.lockId !== lock[0].id && !p.lockDelay) {
      this.event('lock', lock[0])
      p.lockDelay = 0.45
    }
    p.lockId = lock[0]?.id || 0
    const unit =
      (base / total) *
      [1, 1.2, 0.91, 2.12][mode] *
      (p.riposte ? 1.45 : p.dash > 0.86 ? 1.23 : 1) *
      (1 + p.level * 0.1) *
      (p.over || 1) *
      (p.type === 0 ? [1, 0.87, 0.76][p.variant] : 1) *
      pilotDamage(p)
    if (p.type === 0 && p.odT > 0) {
      for (let j = 0; j < wings; j++) this.firePort(p, j, wings, main, mode, unit, lock)
      this.vectorOdPattern(p, mode, base, total, main, unit, lock)
    } else {
      for (let j = 0; j < total; j++) this.firePort(p, j, wings, main, mode, unit, lock)
    }
    p.fire =
      [1, 1, 0.69, 1.67][mode] *
      (p.odT > 0 ? OD_FIRE : p.rapid || p.riposte ? 0.096 : 0.16) *
      [1, 1.08, 1][p.type]
    this.event('shot', p)
  }
  // D7: weapon 2 is a continuous beam, not a piercing projectile. Each visible
  // wingman contributes one beam, but the total tick damage stays the same as a
  // single ship so wings do not multiply the old 0.91 projectile budget.
  laserFire(p, dt) {
    const tier = Math.min(3, Math.floor(p.level / 2)),
      extra = p.type === 0 ? p.variant : 0,
      base = 2 + tier + extra,
      wings = wingCount(p),
      total = wings + 1,
      lock = targets(this, p),
      rate = p.skin?.laserRate?.[tier] || 1
    if (lock[0] && p.lockId !== lock[0].id && !p.lockDelay) {
      this.event('lock', lock[0])
      p.lockDelay = 0.45
    }
    p.lockId = lock[0]?.id || 0
    const segments = []
    for (let j = 0; j < total; j++) {
      const origin = j < wings ? wingOffset(j) : 0,
        target = lock.length ? lock[j % lock.length] : null
      segments.push({
        x: p.x + origin,
        y: p.y,
        z: p.z + 1,
        tx: target ? target.x : p.x + origin,
        ty: target ? target.y : p.y,
        tz: target ? target.z : Math.min(100, p.z + 70),
        target: target?.id || 0,
        echo: target?.echo,
        wing: j < wings,
      })
    }
    p.beam = { segments }
    p.laserTick = (p.laserTick || 0) - dt
    if (p.laserTick > 0) return
    p.laserTick = 0.08 / rate
    const damage =
      base *
      0.455 *
      (p.riposte ? 1.45 : p.dash > 0.86 ? 1.23 : 1) *
      (1 + p.level * 0.1) *
      (p.over || 1) *
      (p.type === 0 ? [1, 0.87, 0.76][p.variant] : 1) *
      pilotDamage(p)
    const tick = damage / total,
      primaries = []
    for (let j = 0; j < total; j++) {
      const target = lock.length ? lock[j % lock.length] : null
      if (!target) continue
      this.hit(target, tick * (target.big ? 0.7 : 1), {
        x: target.x,
        y: target.y,
        z: target.z,
        kind: p.type,
        owner: p.slot,
        charged: !!(p.riposte || p.odT > 0),
        weapon: 2,
      })
      primaries.push({ actor: target, damage: tick })
    }
    this.laserOdChain(p, primaries, tick)
    if (lock.length) this.event('shot', p)
  }
  step(dt, inputs = []) {
    if (this.orbit) return flyOrbit(this, dt, inputs[0])
    if (this.phase === 'rift') {
      const prev = this.warp
      this.warp += dt
      if (!this.merging) radioTick(this, prev, this.warp, true)
      if (prev < 1.6 && this.warp >= 1.6) this.event('pull')
      if (prev < 5.7 && this.warp >= 5.7) this.event('fuse')
      if (this.warp >= riftDuration) assemble(this)
      return
    }
    if (this.phase === 'exit') {
      this.travel += dt * 66
      this.outro -= dt
      if (this.outro <= 0) {
        this.phase = this.stage === 4 ? 'won' : 'clear'
        const loss = this.damage - this.base[1],
          rank = loss === 0 ? 'S' : loss < 3 ? 'A' : loss < 6 ? 'B' : 'C'
        this.score += loss === 0 ? 3500 : 800
        this.medals.push({
          evades: this.evades,
          task: { ...this.task },
          rank,
          score: this.score - this.base[0],
          kills: this.kills - this.base[2],
          time: this.timer,
          loss,
          chain: this.peak,
        })
        this.event(this.phase)
      }
      return
    }
    if (this.phase !== 'run') return
    if (this.drill >= 0 && this.outro > 0) {
      this.outro -= dt
      this.travel += dt * this.speed
      if (this.outro <= 1e-8) {
        this.phase = 'drilled'
        this.event('drilled', { drill: this.drill })
      }
      return
    }
    if (this.entry > 0) {
      this.entry = Math.max(0, this.entry - dt)
      if (!this.entry) this.event('contact')
      return
    }
    if (
      (!this.lesson || this.lesson.step === 4) &&
      this.focus >= 100 &&
      !this.slow &&
      inputs.some((a, i) => a?.focus && this.team[i]?.hp > 0)
    ) {
      this.slow = 2.35
      this.focus = 0
      this.event('slow')
    }
    const real = dt
    if (this.freeze > 0) {
      this.freeze = Math.max(0, this.freeze - real)
      dt *= 0.2
    }
    if (this.slow > 0) {
      this.slow = Math.max(0, this.slow - real)
      dt *= 0.32
    }
    this.focus = Math.min(100, this.focus + real * 3.2)
    this.timer += dt
    radioTick(this, this.timer - dt, this.timer)
    if (this.drill < 0 && !this.lesson && !this.opts.mode && this.stage === 0 && this.timer >= 3.45 && this.timer - dt < 3.45)
      this.event('knock')
    logTrace(this, dt)
    if (this.lesson) {
      academy(this, inputs[0], real)
      if (this.phase !== 'run') return
      for (const k of ['dash', 'roll', 'focus', 'bomb'])
        if (this.lesson.step !== { dash: 3, roll: 2, focus: 4, bomb: 5 }[k] || this.lesson.pause > 0)
          if (inputs[0]) inputs[0] = { ...inputs[0], [k]: false }
    }
    environment(this, dt)
    this.time += dt
    this.travel += dt * (this.speed + (this.team.some((p) => p.roll) ? 25 : 0))
    if ((this.comboTime -= dt) < 0) this.combo = 0
    updateMiniSchedule(this)
    // A queued pair owns its warning window even if a preceding duel
    // overran the main boss clock. No new formations during the fly-in.
    const miniActive = miniAlive(this) || !!this.miniRun?.warned[this.miniRun.cleared]
    if (this.timer >= this.spawnTime && !this.boss && !miniActive) {
      if (!this.opts.mode && !this.opts.practice) this.saveRally()
      this.spawnBoss()
    } else if (
      !this.boss &&
      !miniActive &&
      this.timer >= this.nextWave &&
      this.timer < this.spawnTime - 9
    )
      this.addWave()
    if (this.entry > 0) return
    this.team.forEach((p, i) => {
      if (this.phase === 'run' && !this.outro) this.updatePilot(p, inputs[i] || {}, real)
    })
    if (this.phase !== 'run' || this.outro) return
    for (const a of this.actors) {
      // Direct fire and bombs can kill an actor before its turn this tick.
      if (a.hp <= 0) continue
      a.t += dt
      a.flash = Math.max(0, (a.flash || 0) - dt)
      if (a.dummy) continue
      if (a.echo !== undefined) {
        Object.assign(a, echoPosition(a.echo, this.boss.t, this.boss))
        a.glow = Math.max(0, (a.glow || 0) - dt)
        continue
      }
      if (a.flank) {
        const u = clamp(a.t / 1.37, 0, 1),
          blend = u * u * (3 - 2 * u)
        a.z = -4 + 35 * (1 - (1 - u) ** 2) - Math.max(0, a.t - 1.85) * 10.1
        a.x = lerp(a.flank * 12, a.ax, blend) + Math.sin(2.38 * a.t) * 1.65 * blend
        a.y = a.ay + 1.32 * Math.sin(2.61 * a.t)
        if ((a.fire -= dt) <= 0 && a.z > 12) this.attack(a)
        if (a.t > 2)
          for (let p of this.team) if (Math.abs(a.z - p.z) < 0.72 && dist(a, p) < 1.16) this.hurt(p)
        if (this.phase === 'lost') return
        continue
      }
      if (a.node) {
        const b = this.boss
        if (!b || b.hp <= 0) continue
        const dir = a.side,
          r = a.t * 0.92 + this.stage * 0.38
        a.x = clamp(b.x + dir * (3.65 + 0.64 * Math.sin(r)), -7.36, 7.36)
        a.y = clamp(b.y + dir * 1.65 * Math.cos(r), -3.5, 3.5)
        a.z = b.z - 13 + dir * 1.25 * Math.cos(r)
        if ((a.fire -= dt) < 0) {
          const p = this.team.find((p) => p.hp > 0)
          if (p) this.shoot(a, p.x, p.y, 17 + this.stage)
          a.fire = 2.4
        }
        continue
      }
      if (a.mini) {
        driveMini(this, a, dt)
        if (a.t > 1.05 && (a.fire -= dt) <= 0) miniAttack(this, a)
        continue
      }
      if (a.big) {
        const count = a.crystal ? a.fire : a.beam
        if (count > 1.55 && count - dt <= 1.55 && !a.stun) this.event('pulse', a)
        if (a.stun > 0) {
          a.stun = Math.max(0, a.stun - dt)
          a.t -= dt
          continue
        }
        if (a.fractal) {
          driveFractal(this, a, dt)
          continue
        }
        const t = a.t + Math.max(0, a.t - (a.enrageTime ?? a.t)) * 0.2,
          s = this.stage
        a.z = Math.max(44 + Math.sin(t * 0.64) * 5, 100 - a.t * 29)
        a.x = Math.sin(t * [0.63, 0.74, 0.55, 0.58, 0.81][s]) * (s === 2 ? 5 : 4.3)
        a.y = Math.sin(t * (s === 3 ? 1.28 : 0.87)) * 2.1
        if (s === 2) a.x = 5 * Math.tanh(a.x * 0.6)
        if ((a.beam -= dt) <= 0) {
          let p =
            this.team[a.volley % this.team.length]?.hp > 0
              ? this.team[a.volley % this.team.length]
              : this.team.find((p) => p.hp > 0) || this.team[0]
          if ((a.special || 0) % 2 === 0) cast(this, a, p)
          else danger(this, s, p, a.volley)
          a.special = (a.special || 0) + 1
          a.beam = a.rage ? 4.7 : 6.8
        }
      } else {
        fly(a, dt)
        hunt(this, a)
        for (let p of this.team) if (Math.abs(a.z - p.z) < 0.72 && dist(a, p) < a.r + 0.32) this.hurt(p)
        if (this.phase === 'lost') return
      }
      if ((a.fire -= dt) <= 0 && a.z > 12 && a.z < 75) this.attack(a)
    }
    if (this.allies.length) flyEchoes(this, real)
    for (let o of this.shots) {
      if (o.dead) continue
      if (o.delay > 0) o.delay -= real
      else if (o.target?.hp > 0 && o.target.z > o.z) {
        const a = o.target,
          k = Math.min(13, 115 / (a.z - o.z + 0.01))
        o.vx = clamp((a.x - o.x) * k, -30, 30)
        o.vy = clamp((a.y - o.y) * k, -30, 30)
      }
      const flightTime = o.hostile ? dt : real
      o.z += o.vz * flightTime
      o.x += o.vx * flightTime
      o.y += o.vy * flightTime
      if (o.bend) {
        const [x, y] = bendAt(o, o.z)
        o.x += x - (o.bx || 0)
        o.y += y - (o.by || 0)
        o.bx = x
        o.by = y
      }
      if (o.hostile) {
        if (o.z < 10) {
          // PHANTOM regular clones intercept bullets before they reach the pilot.
          let stopped = false
          for (const p of this.team) {
            if (p.hp <= 0) continue
            for (const c of p.clones || []) {
              if (c.od || c.invuln > 0 || c.hp <= 0) continue
              if (Math.abs(o.z - c.z) >= 0.7) continue
              if (dist(c, o) < o.r + 0.45) {
                c.hp--
                c.invuln = CLONE_INVULN
                o.dead = true
                this.event('cloneHit', c)
                stopped = true
                break
              }
            }
            if (stopped) break
          }
          if (!stopped)
            for (let p of this.team) {
              if (p.hp <= 0 || Math.abs(o.z - p.z) >= 0.68) continue
              let d = dist(p, o)
              if (d < o.r + 0.35) {
                this.hurt(p, o.kind ? '重型能量弹' : '来袭弹幕')
                o.dead = true
                break
              }
              if (d < 1.35 && !o.grazed && p.hp > 0) {
                o.grazed = true
                this.gainOd(p, 6)
                this.focus = Math.min(100, this.focus + 9)
                this.score += 35
                this.event('graze', p)
              }
            }
        }
      } else
        for (let a of this.actors) {
          if (
            a.hp > 0 &&
            (!o.pierced || o.pierced !== a.id) &&
            !(a.fractal && a.guard) &&
            Math.abs(a.z - o.z) < (a.big ? 3 : 1.5) &&
            dist(a, o) < a.r + o.r
          ) {
            this.hit(a, o.damage, o)
            if (o.weapon === 3)
              for (const b of [...this.actors])
                if (
                  b !== a &&
                  !b.big &&
                  !b.node &&
                  b.hp > 0 &&
                  Math.abs(b.z - a.z) < 4.5 &&
                  dist(b, a) < 2.2
                )
                  this.hit(b, o.damage * 0.39, o)
            o.dead = true
            break
          }
        }
      if (this.phase !== 'run' || this.outro) return
    }
    this.shots = this.shots.filter((o) => !o.dead && o.z > -0.95 && o.z < 111)
    this.actors = this.actors.filter((a) => a.hp > 0 && (a.z > -2 || (a.flank && a.t < 1)))
    for (let a of this.drops) {
      a.age += dt
      a.z -= dt * 17
      if (a.z < 30 && a.z > 0 && !['ring', 'pod'].includes(a.kind)) {
        const p = this.team.filter((p) => p.hp > 0).sort((p, q) => dist(p, a) - dist(q, a))[0]
        if (p && dist(a, p) < (a.kind === 'repair' ? 5.2 : 3.34)) {
          const h = 1 - Math.exp(-dt * 5.5)
          a.x = lerp(a.x, p.x, h)
          a.y = lerp(a.y, p.y, h)
        }
      }
      if (a.z < 11 && a.z > -1)
        for (let p of this.team)
          if (p.hp > 0 && Math.abs(a.z - p.z) < 1.5 && dist(p, a) < pickupRadius(a.kind)) {
            if (a.kind === 'pod' || (a.kind === 'ring' && this.stage === 1)) progress(this)
            this.score += 350
            this.event('pickup', { ...a, z: p.z })
            a.z = -9
            const mount = ['', 'spread', 'laser', 'missile'].indexOf(a.kind)
            if (mount > 0) p.weapon = mount
            if (a.kind === 'power') {
              if (p.level < 8) p.level++
              else this.gainOd(p, 25)
            }
            if (a.kind === 'repair') p.hp = Math.min(p.max, p.hp + 2)
            if (a.kind === 'flux') {
              p.rapid = 6
              this.gainOd(p, 15)
              if (p.type === 0) {
                if (p.bombs < bombCap(p)) p.bombs++
              } else if (p.type === 1) {
                if (p.bombs < bombCap(p)) p.bombs++
                p.shield = Math.min(forceShieldMax(p), p.shield + 20)
              } else if (p.cloneHp < CLONE_HP_MAX) {
                p.cloneHp++
                for (const c of p.clones) if (!c.od && c.hp > 0) {
                  c.maxHp = p.cloneHp
                  c.hp = p.cloneHp
                }
              } else if (p.bombs < bombCap(p)) p.bombs++
            }
            if (a.kind === 'ring') {
              p.rapid = 6
              this.gainOd(p, 25)
            }
            break
          }
    }
    this.drops = this.drops.filter((o) => o.z > -2)
    this.beams = this.beams.filter((o) => {
      if (o.type === 5) {
        const source = this.actors.find((a) => a.id === o.source && a.hp > 0)
        if (!source) return false
        o.origin = [source.x + o.offset, source.y, source.z]
      }
      o.t -= dt
      for (let p of this.team)
        if (during(o, p) <= 0 && during(o, p) > -o.life && distance(o, p) < 0) this.hurt(p, names[o.type])
      if (o.t <= 0 && !o.passed) {
        o.passed = true
        this.event(
          o.type === 5 ? 'ray' : o.type === 6 ? 'detonate' : 'pass',
          o.type >= 5 ? { ...o, z: 0 } : o,
        )
      }
      return o.t > -o.life
    })
  }
}
