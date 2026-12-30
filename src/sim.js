import {path431,detourTick431} from './detour431.js'
import {passage43} from './splice43.js'
import { witnessTick, witnessStart } from './witness41.js'
import { voices } from './chorus29.js'
import { timingRoll, timingTick, warningLead, rollGate } from './timing28.js'
import { intercept, flyRaid, bossSalvo } from './contacts22.js'
import { furyCast, furyCycle, furyPose } from './fury29.js'
import { wave, slot, fly, assault, bossPattern, campaignSeconds, movementAt, movements } from './sortie.js'
import {
  danger,
  cast,
  names,
  during,
  distance,
  forecast,
  beamPoint,
  logTrace,
  academy,
  fracture,
  assemble,
  riftDuration,
  echoPosition,
  driveFractal,
  incoming,
  releasePilot,
  flyEchoes,
} from './encounters.js'
import { modules, canTake, magnetRange, catchRadius, isAmmo } from './pickup.js'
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
  AEGIS_PURGE_RADIUS,
  AEGIS_CHARGE_MAX,
  AEGIS_AUTO_RELEASE,
  aegisReady,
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
  cancelAegisCharge,
  bombCap,
  RUSH_INTERVAL, RUSH_PACKS,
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
export const bombNames = ['屏幕炸弹', '净空脉冲', '相位潜行']
export const bombShort = ['炸弹', '净空', '相位']
export const boostNames = ['火控升级', '纳米修复', '过载核心']
export const colours = [0x42eaff, 0xffbd4e, 0xe486ff]
export const scaleAt = (z) => 1 + z * 0.023
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const WING_DAMAGE = 0.30
// Single source for wingmen visibility and their world-space attach points.
// Both the simulation's firing ports and world.js's models use these helpers.
export function wingCount(p) {
  return p.type === 0 ? Math.min(4, 2 * Math.floor((p.level + 1) / 3)) : 0
}
export function wingOffset(j) {
  return (j % 2 ? -1 : 1) * (1.93 + Math.floor(j / 2) * 1.16)
}
import { introLength, chapter, progress, pickupRadius, environment, mission, hunt, finishConvoy, assistObjective } from './ops.js'
const tau = 2 * Math.PI
export const meters = 4
// Preserve the independent Force charge budget. For live racks use the
// measured Alpha 39 periods in 60 Hz ticks, with 60% as many volleys/sec.
const FORCE_MISSILE_RELOAD = 2.45
const RACK_RATE40 = 0.6
function rackPeriod40(p) {
  const ticks = p.odT > 0 ? 13 : p.rapid || p.riposte ? (p.type === 1 ? 16 : 15) : (p.type === 1 ? 26 : 24)
  return ticks / (60 * RACK_RATE40)
}
const SWARM_PERIOD = 0.66
const inFront = (a, p) =>
  a.hp > 0 && !(a.fractal && a.guard) && a.z > p.z + 1 && (a.big ? a.z <= 60 : a.z < 100)
const reachable = (a, source) => dist(a, source) < a.r + Math.min(11, (a.z - source.z) * 0.55 + 0.5)
const { sin, cos, PI } = Math
const sat = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
// Timings leave a quiet pocket around each intercept, then a last descent
// before the flagship. Integrate the speed analytically so checkpoints and
// LAN joins recover the same distance without an accumulator or network field.
const cues = [
  [3, 24, 39, 1, 0.62, 1, 0],
  [30, 29, 12, -1, -0.91, 0, 1],
  [62, 18, -15, 0.51, 1, 0, 0],
  [81, 32, 48, -0.95, 0.52, 1, 1],
  [119, 27, 18, 0.73, -1, 0, 0],
  [145, 28, 55, 1, 0.6, 1, 1],
  [228, 31, 28, -1, -0.86, 0, 1],
  [266, 24, 54, 0.84, 0.88, 1, 0],
  [294, 25, -12, -0.44, -1, 0, 1],
  [319, 35, 63, -1, 0.7, 1, 1],
]
export function course(g, calm = false) {
  const plan = {
    active: false,
    distance: 0,
    speed: 0,
    yaw: 0,
    rise: 0,
    bank: 0,
    split: 0,
    run: 0,
    phase: 0,
    sprint: 0,
  }
  if (
    !g ||
    g.orbit ||
    g.opts.mode ||
    g.opts.range ||
    g.lesson ||
    g.drill >= 0 ||
    !Number.isFinite(g.spawnTime) ||
    g.entry > 0
  )
    return plan
  const { stage, timer: t } = g
  plan.active = !g.boss && !g.beyond && g.phase === 'run' && t < g.spawnTime
  const motion = calm ? 0.22 : 1
  for (const [start, duration, peak, turn, alt, pursuit, tear] of cues) {
    const u = sat((t - start) / duration)
    if (!u) continue
    plan.distance += peak * duration * (u - sin(2 * PI * u) / (2 * PI)) * 0.5 * motion
    if (!plan.active || u >= 1) continue
    const k = sin(u * PI) ** 2
    const bend = (stage % 2 ? -1 : 1) * turn * k * cos((u - 0.38) * PI * 1.26) * motion
    plan.speed = peak * k * motion
    plan.sprint = Math.max(0, plan.speed) / 63
    plan.yaw = bend * 0.38
    plan.rise = alt * k * (stage === 2 ? -0.22 : 0.22) * motion
    plan.bank = -bend * 0.129
    plan.split = tear * ease((u - 0.19) * 4) * ease((0.91 - u) * 4)
    plan.run = pursuit && !calm ? k : 0
    plan.phase = u
  }
  path431(g,plan,motion)
  return plan
}

// Simulation stays in local lanes. Rendering adds the same curvature to the
// pilot, aim point, terrain and every moving object (corridor33).
export function flightAxis(g, p) {
  const dx = p.x * .023, dy = p.y * .023
  return { yaw: -Math.atan(dx), pitch: Math.atan2(dy, Math.hypot(dx, 1)), bank: 0 }
}
export function flightPoint(g, p, z, offset = 0) {
  return { x: p.x + offset, y: p.y, z }
}
// One nudge per salvo in lane space, sampled at launch. A round never
// retains the actor. Parallel wings and the entire fan use the same slope.
const cone36 = Math.tan(3 * PI / 180)
export function assist36(g, p) {
  let best = null, slope = cone36 + 1e-12
  for (const a of g.actors) {
    if (!inFront(a, p)) continue
    const dz = a.z - (p.z + 1)
    const d = Math.hypot(a.x - p.x, a.y - p.y)
    if (d > dz * (cone36 + 1e-12)) continue
    const s = d / dz
    if (best && (s > slope + 1e-12 || (Math.abs(s - slope) <= 1e-12 &&
      (a.z > best.z || (a.z === best.z && a.id >= best.id))))) continue
    best = a
    slope = s
  }
  if (!best) return null
  const x = best.x - p.x, y = best.y - p.y
  // Leave an already centred hit alone, and ease out of the dead zone.
  const off = Math.hypot(x, y) - Math.min(.25, .5 * best.r)
  if (off < 1e-9) return null
  const k = ease(off / .1) / (best.z - (p.z + 1))
  return { x: x * k, y: y * k }
}
function beamRay(g, p, offset, od, radius, pierce = false, aim = assist36(g, p)) {
  const start = flightPoint(g, p, p.z + 1, offset)
  const point = z => {
    const q = flightPoint(g, p, z, offset)
    if (aim) {
      q.x += aim.x * (z - start.z)
      q.y += aim.y * (z - start.z)
    }
    return q
  }
  const lane = []
  for (const a of g.actors) {
    if (a.hp <= 0 || (a.fractal && a.guard) || a.z < start.z || a.z > (a.big ? 60 : 100)) continue
    const hit = point(a.z)
    if (dist(a, hit) <= radius + a.r) lane.push({ a, hit })
  }
  lane.sort((u, v) => u.a.z - v.a.z || u.a.id - v.a.id)
  if (!pierce && lane.length > 1) lane.length = 1
  const first = pierce ? null : lane[0]
  const end = first?.hit ?? point(od ? 220 : 165)
  const id = first?.a.id || 0
  return { lane, segment: { ...start, tx: end.x, ty: end.y, tz: end.z, target: id, targetId: id, echo: first?.a.echo } }
}
export function targets(game, p, weapon = p.weapon || 0) {
  if (weapon !== 3) return []
  const lock = game.actors.filter((a) => inFront(a, p) && reachable(a, p))
  return lock.sort((a, b) =>
    Number(!!b.node) - Number(!!a.node) ||
    dist(p, a) - dist(p, b) + (a.z - b.z) * 0.013 || a.id - b.id)
}

// Count live reservations from both pilots and their escorts. Never reserve
// the same enemy twice in a rack until every eligible one got a missile.
function reservations(shots) {
  const counts = new Map()
  for (const o of shots) {
    if (o.weapon !== 3 || o.dead || !o.target || o.target.z <= o.z) continue
    counts.set(o.target, (counts.get(o.target) || 0) + 1)
  }
  return counts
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
// The damage volume is a cylinder, not a disc at the ship's centre.
// Solve the straight projectile in mission time, intersecting both intervals.
// The player holds this lane. A boost still moves in depth during focus.
const pilotHalfDepth = .68, pilotRadius = .35
function shotContact32(o, p, slow, limit) {
  const speed = -o.vz
  const zMin = p.dash ? p.depth || 0 : p.z
  const zMax = p.dash ? 9 : p.z
  let lo = Math.max(0, (o.z - zMax - pilotHalfDepth) / speed)
  let hi = Math.min(missionTime(limit, slow), (o.z - zMin + pilotHalfDepth) / speed)
  if (!(hi > lo)) return Infinity
  const x = o.x - p.x, y = o.y - p.y
  const r2 = (o.r + pilotRadius) ** 2
  if (!o.bend) {
    const a = o.vx * o.vx + o.vy * o.vy
    if (!a) {
      if (x*x + y*y >= r2) return Infinity
    } else {
      const projection = -(x*o.vx + y*o.vy)
      const disc = a*r2 - (x*o.vy - y*o.vx)**2
      if (!(disc > 0)) return Infinity
      const span = Math.sqrt(disc)
      lo = Math.max(lo, (projection - span)/a)
      hi = Math.min(hi, (projection + span)/a)
      if (!(hi > lo)) return Infinity
    }
    if (!p.dash) return realTime(lo, slow)
  }
  // Only curved or boosted shots require sampling. Restrict the search
  // to feasible depths and refine the earliest intersection to < 0.1 ms.
  const first = realTime(lo, slow), last = realTime(hi, slow)
  function inside(dt) {
    const age = missionTime(dt, slow), z = o.z - age * speed
    if (p.dash && Math.abs(z - depthAt(p, dt)) >= pilotHalfDepth) return false
    if (!o.bend) return true
    const [bx, by] = bendAt(o, z)
    return (x + o.vx*age + bx - (o.bx || 0))**2 +
      (y + o.vy*age + by - (o.by || 0))**2 < r2
  }
  if (inside(first)) return first
  for (let left=first; left<last;) {
    let right = Math.min(last, left + 1/180)
    if (inside(right)) {
      for (let i=0; i<6; i++) {
        const mid=(left+right)*.5
        if (inside(mid)) right=mid
        else left=mid
      }
      return right
    }
    left=right
  }
  return Infinity
}
// Sweep lasers can reach the pilot long after ignition. Intersect the
// moving ray at the pilot's current depth with the lateral collision band.
// Returning no crossing avoids warning on a ray moving away from the pilot.
function sweepContact(b,p) {
  const start = beamPoint(b,p.z,0)
  const span2 = b.r*b.r - (p.y-start.y)**2
  if (!(span2>0)) return Infinity
  const offset = p.x-start.x
  if (offset*offset<span2) return b.t
  const dx = beamPoint(b,p.z,-b.life).x - start.x
  if (!dx) return Infinity
  const u = (offset-Math.sign(dx)*Math.sqrt(span2))/dx
  return u>=0 && u<1 ? b.t + u*b.life : Infinity
}
// During a boost the pilot can cover nine depth units while a laser winds up.
// The pilot advances in real time. The hazard advances in mission time.
// Search only its live interval, then refine the first crossing.
function boostContact31(b, p, slow, limit) {
  const travelling = b.type < 5
  const earliest = b.t - (travelling ? (p.dash ? 9 : p.z) / 23 : 0)
  const last = b.t + b.life - (travelling ? (p.dash ? p.depth || 0 : p.z) / 23 : 0)
  if (last <= 0 || earliest > missionTime(limit, slow)) return Infinity
  const lo = realTime(Math.max(0, earliest), slow)
  const hi = Math.min(limit, realTime(last, slow))
  const at = {x:p.x, y:p.y, z:0}
  function overlaps(dt) {
    at.z = p.dash ? depthAt(p, dt) : p.z
    const t = b.t - missionTime(dt, slow)
    const remaining = travelling ? t - at.z / 23 : t
    return remaining <= 0 && remaining > -b.life && distance(b, at, t) < 0
  }
  if (overlaps(lo)) return lo === 0 ? Infinity : lo
  for (let left=lo; left<hi;) {
    let right = Math.min(hi, left + 1/120)
    if (overlaps(right)) {
      for (let k=0; k<6; k++) {
        const mid = (right + left) * .5
        if (overlaps(mid)) right = mid
        else left = mid
      }
      return right
    }
    left = right
  }
  return Infinity
}
// Colour and sound forecast contact. The concentric blue gate and the
// perfect-roll reward share the shorter window, including in slow motion.
export { warningLead, rollGate }
export const rollCooldown = 1.65
// Cooldown is the authoritative clock, including on hydrated LAN pilots.
// Crystal rewards also grant riposte, so the buff alone cannot indicate immunity.
export const perfectGuard33 = (p) => !!p.guard33 && p.cool > 0
export function rollThreat(g, p, activeOnly = false, protectedUntil = 0) {
  let best, covered
  // Keep a protected contact for the readiness display, but never let a
  // projectile absorbed during invulnerability mask the next damaging one.
  function consider(contact, active, beam) {
    const safe = contact < protectedUntil
    const prev = safe ? covered : best
    if (prev && (!active && prev.active || active === prev.active && contact >= prev.contact)) return
    const threat = {eta:contact, active, contact}
    if (beam !== undefined) threat.beam = beam
    if (safe) covered = threat
    else best = threat
  }
  const slow = g.slow || 0
  for (const o of g.shots) {
    if (!o.hostile || o.dead || o.vz >= 0 || o.z > p.z + (activeOnly ? 14 : Math.max(30, -.82*o.vz+9))) continue
    const contact = shotContact32(o, p, slow, .82)
    if (!Number.isFinite(contact)) continue
    const active = contact < rollGate && o.z <= p.z + 14
    if (activeOnly) {
      if (active) return true
    } else consider(contact, active)
  }
  for (const beam of g.beams) {
    let eta
    // Translating and rotating map hazards can miss on ignition and
    // strike later in their live interval, even without a pilot boost.
    if (p.dash > 0 || beam.type===0 || beam.type===2 || beam.type===3) {
      eta = boostContact31(beam, p, slow, activeOnly ? rollGate : 1.5)
      if (!Number.isFinite(eta)) continue
    } else {
      const ray = beam.type===5
      const remaining = ray ? sweepContact(beam,p) : during(beam,p)
      if (remaining < 0 || !Number.isFinite(remaining)) continue
      eta = realTime(remaining,slow)
      if (eta > 1.5 || (!ray && !forecast(beam,p))) continue
    }
    const active = eta < rollGate
    if (activeOnly) {
      if (active) return true
    } else consider(eta, active, beam.type)
  }
  return activeOnly ? false : best || covered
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
    this.rush = o.mode === 1 && !o.practice && !o.training && !o.range && !o.orbit
    if (this.rush) for (const p of this.team) p.level = 4
    this.begin(o.stage)
    if (this.opts.orbit) beginOrbit(this)
  }
  begin(s, keepWeapon = false, restored = false) {
    const weapons = keepWeapon ? this.team.map((p) => p.weapon || 0) : null
    const previousMini = this.keepMini ? this.miniRun : null
    if (!restored || this.stage !== s) this.nextFury30 = 0
    this.stage = s
    this.dialogue = null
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
    this.detour431 = null
    this.delay431 = 0
    this.travel = 0
    this.wave = 0
    this.evades = 0
    mission(this)
    this.witness41 = this.entry = 0
    this.shift25 = this.cross25 = this.crossAt25 = 0
    this.focus = 100
    this.slow = 0
    this.nextWave = 1.3
    this.rally = null
    this.movement = -1
    this.spawnTime = this.opts.mode === 1 ? 1.5 : campaignSeconds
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
        spare37: !(this.opts.training || this.opts.range || this.opts.orbit || this.drill >= 0),
        z: 0,
        dash: 0,
        depth: 0,
        reheat: 0,
        riposte: 0,
        perfect: 0,
        guard33: false,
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
      // A stable carrier from the previous chapter precharges both pilots.
      // Assign after reset so retries and save imports cannot stack it.
      if (s === 2 && this.route.includes('穿越星门')) p.od = OD_MAX * 0.4
    })
    if (weapons) this.team.forEach((p, i) => (p.weapon = weapons[i] || 0))
    if (this.lift) this.drop('flux', 0, 0, 44)
    if (this.opts.range) {
      this.rangeTargets = false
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
      // Match a mid-stage loadout without making the pilot farm opening waves.
      for (const p of this.team) p.level = 5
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
    this.witness41 = this.shift25 = this.cross25 = this.crossAt25 = 0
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
        Object.assign(p, { weapon: 0, hp:p.max, spare37:this.drill<0 })
        resetPilotCombat(p)
      }
      assemble(this, !!this.anchor.fused)
      return
    }
    // Keep the deck cursor outside both checkpoint snapshots. A death
    // during the wind-up has not shown the move yet. A full set rotates
    // the opener by one, so a retry never repeats a completed set verbatim.
    const b = this.boss
    if (b?.fury29 && !b.fractal && !b.crystal)
      this.nextFury30 = ((b.opening30 || 0) + (b.fury29 % 3 || 1)) % 3
    if (this.rally) {
      Object.assign(this, structuredClone(this.rally))
      this.miniRun.lastClear = null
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
          spare37:this.drill<0,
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
  // A change of route must never add steering to ballistics.
  launchRound(source, o, aim = o.weapon === 3 ? null : assist36(this, source)) {
    if (aim) {
      o.vx += o.vz * aim.x
      o.vy += o.vz * aim.y
    }
    if (o.weapon === 0) {
      o.rail29 = true
      o.level = source.power || source.level || 1
      o.od = o.clone ? !!source.od : source.type !== 2 && source.odT > 0
    }
    return this.uidFor(o)
  }
  // An impact spends the old penetrator's residual energy once. Measure
  // against the point on the target plane, independent of frame overshoot.
  railHit40(a, shot) {
    const { x, y, level, wing, od } = shot
    const z = a.z, radius = 1.2 + 0.2 * (level - 1)
    const nearby = []
    const major = b => b.big || b.node || b.mini
    let closest
    for (const b of this.actors) {
      if (b === a || b.hp <= 0 || (b.fractal && b.guard) || (b.big && b.z > 60)) continue
      if (Math.abs(b.z - z) >= radius || Math.abs(b.x - x) >= radius) continue
      const weight = 1 - Math.hypot(b.x - x, b.y - y, b.z - z) / radius
      if (weight <= 0) continue
      // One round cannot double dip into a boss and its separately modelled
      // armour. A nearby light hull may still splash the nearest heavy part.
      if (major(b)) {
        if (!major(a) && (!closest || weight > closest.weight)) closest = { b, weight }
      } else nearby.push({ b, weight })
    }
    if (closest) nearby.push(closest)
    this.event('railBurst40', { x, y, z, radius, level, echo:a.echo, wing: !!wing, od: !!od })
    this.hit(a, shot.damage, shot)
    if (!nearby.length || this.phase !== 'run' || this.outro) return
    const pool = shot.damage * .55 / Math.max(1, nearby.reduce((n, t) => n + t.weight, 0))
    for (const {b, weight} of nearby) {
      this.hit(b, pool * weight, { ...shot, rail29:false, splash:true, x:b.x, y:b.y, z:b.z })
    }
  }
  saveRally() {
    const o = {}
    for (const k of [
      'team',
      'timer',
      'travel',
      'detour431',
      'delay431',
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
  // A long paired encounter can span a movement without spawning a wave.
  // Keep the chapter clock running, but never snapshot a half-finished pair.
  advanceMovement() {
    const part = movementAt(this)
    if (part === this.movement) return
    if (!this.opts.practice && this.movement >= 0) {
      if (!miniAlive(this)) this.saveRally()
      if (this.opts.difficulty < 2)
        for (const p of this.team) if (p.hp > 0) p.hp = Math.min(p.max, p.hp + 1)
    }
    this.movement = part
    if (part) this.event('brief', { text: '0' + (part + 1) + '　/　' + movements[part] })
  }
  addWave() {
    const w = this.wave++,
      plan = wave(this, w),
      s = this.stage
    if (!intercept(this, plan, w))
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
        modules[(1 + Math.floor(w / 5)) % modules.length],
        2.3 * Math.sin(w * 0.8),
        1.45 * Math.sin(w),
        80,
      )
    if (w % 8 === 7) this.drop('repair', 0, 0, 76)
    if (w > 0 && w % 4 === 2 && !this.opts.mode && !this.opts.range)
      danger(this, s, this.team.find((p) => p.hp > 0) || this.team[0], w)
    this.nextWave += this.opts.range ? 2.24 : plan.interval
  }
  drop(kind, x, y, z, supplySlot) {
    const item = this.uidFor({ kind, x, y, z, age: 0 })
    if (supplySlot != null) item.supplySlot = supplySlot
    this.drops.push(item)
  }
  // Each new boss object, including both rift phases and retries, starts its
  // own finite delivery schedule. Tagged crates cannot be stolen by a co-pilot.
  rushSupply(b) {
    const n = b.deliveries || 0
    if (n >= RUSH_PACKS || b.t < n * RUSH_INTERVAL) return
    b.deliveries = n + 1
    const leg = b.fractal ? (b.crystal ? 5 : 6) : this.stage
    for (const p of this.team) {
      if (p.hp <= 0) continue
      const ammo = modules[(leg + (n === 4 ? 2 : 1)) % modules.length]
      let kind
      if (n === 1 || n === 4) kind = ammo
      else if (n === 0) kind = 'power'
      else if (p.hp < p.max && n !== 3) kind = 'repair'
      else kind = 'flux'
      const side = p.slot ? 1 : -1
      this.drop(kind, clamp(p.x + side * 1.9, -6.5, 6.5), clamp(p.y + 1, -3, 3), 40, p.slot)
    }
  }
  interruptCannons() {
    for (const p of this.team) if (p.type === 1) {
      cancelAegisCharge(p)
      p.nBurstLeft = p.nBurstT = 0
      p.lance19 = null
    }
  }
  skipBeat() {
    const contact = this.entry > 0
    this.witness41 = this.entry = this.shift25 = this.cross25 = 0
    if (contact) this.event('contact')
  }
  clearApproach() {
    this.interruptCannons()
    // Pause resources and pickups in place. No unresolved telegraphs on return.
    this.shots = []
    this.beams = []
    for (const p of this.team) {
      p.beam = p.odLinks = p.lance19 = null
      p.grace = Math.max(p.grace, 1)
    }
    for (const a of this.actors) {
      if (Number.isFinite(a.fire)) a.fire = Math.max(1.15, a.fire)
      if (Number.isFinite(a.beam)) a.beam = Math.max(1.65, a.beam)
    }
  }
  spawnBoss() {
    // D1: a live mini boss owns the encounter slot and must be cleared first.
    if (this.drill >= 0 || miniAlive(this)) return
    // Normal rush now starts at Lv.4 with a guaranteed opening core. Keep
    // the old short encounter profile for practice and cinematic previews.
    const b = BOSSES[this.stage],
      endurance = this.rush
        ? [5.4, 5.1, 4.1, 2.9, 2.35]
        : this.opts.mode === 1
          ? [1.86, 1.91, 1.46, 1.38, 1.33]
          : [6.0, 4.6, 3.5, 2.9, 2.35],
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
      r: [2.66, 2.72, 2.88, 2.76, 2.7][this.stage],
      fire: 3,
      beam: 5.8,
      seed: 0,
      volley: 0,
      rage: false,
    })
    finishConvoy(this)
    this.crossAt25 = this.cross25 = this.shift25 = 0
    this.entry = this.opts.cinema ? introLength : 0
    if (this.entry) this.interruptCannons()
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
    if (!bossSalvo(this, a, x, y)) bossPattern(this, a, x, y)
  }
  openGuard(b) {
    b.deployed = true
    if (b.arrayMask === undefined) this.deployCores(b)
    b.guard = b.arrayMask === undefined || b.arrayMask === 3 ? 2 : b.arrayMask ? 1 : 0
    if (b.guard) this.event('guard', b)
  }
  deployCores(b) {
    // Station guns power both the crossing lasers and the later shield.
    const arrayGun = this.stage === 0 && b.kind === 4 && !this.opts.practice
    if (arrayGun) b.arrayMask = 3
    const hp = (arrayGun ? 45 : 12 + this.stage * 3) * (this.team.length > 1 ? 1.4 : 1)
    for (let side of [-1, 1]) {
      const node = this.uidFor({
        node: true,
        arrayGun,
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
    if (arrayGun && !b.deployed) this.event('arrayOpen', b)
  }
  resetRangeFire() {
    if (!this.opts.range) return
    const p = this.team[0]
    p.beam = p.odLinks = p.lance19 = null
    p.laserTick = p.fire = p.odShotT = 0
    this.shots = this.shots.filter(o => o.hostile)
    for (const a of this.actors) if (a.calibration) a.lastHit = -Infinity
  }
  toggleRangeTargets() {
    if (!this.opts.range) return
    this.rangeTargets = !this.rangeTargets
    this.actors = []
    this.shots = []
    this.beams = []
    this.drops = []
    this.resetRangeFire()
    this.nextWave = this.rangeTargets ? Infinity : this.timer + .35
    if (!this.rangeTargets) return
    // Central intercept and two rows offset in depth for the ion relays.
    for (const [y, z, n] of [[0, 29, 5], [2.9, 35, 3], [-2.9, 38, 3]]) {
      for (let i = 0; i < n; i++) {
        this.actors.push(this.uidFor({
          dummy: true, calibration: true, lastHit: -Infinity, kind: 0, t: 0,
          seed: i, x: (i - (n - 1) / 2) * (n === 5 ? 3.55 : 5.4), y, z,
          hp: 5000, max: 5000, r: .79, fire: 10, bank: 0,
        }))
      }
    }
  }
  swapPilot(type) {
    if (!this.opts.range || ![0, 1, 2].includes(type)) return
    const p = this.team[0]
    const next = pilot(0, type * 3 + (this.opts.codes[0] % 3))
    Object.assign(p, next, {
      level: p.level,
      weapon: p.weapon,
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
    this.resetRangeFire()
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
      p.beam = p.odLinks = p.lance19 = null
      cancelAegisCharge(p)
      p.nBurstLeft = p.nBurstT = 0
    }
    if (p.hp <= 0 && p.spare37) {
      // Preserve the weapon, upgrades, lock and existing projectiles. Never
      // rewind the encounter, revive another pilot or refill bomb stock.
      const bombs=p.bombs, held=p.chargeHeld
      resetPilotCombat(p)
      p.chargeHeld = held
      Object.assign(p,{spare37:false,hp:p.max,bombs,grace:3,recall37:3,
        dash:0,cool:0,guard33:false,roll:0,fire:.18,perfect:0,riposte:0,
        lockId:0,lockDelay:0,depth:0,z:0,reheat:0,vx:0,vy:0})
      this.event('recall37',{slot:p.slot,x:p.x,y:p.y,z:0,type:p.type})
      return
    }
    if (!this.team.some((x) => x.hp > 0)) {
      this.phase = 'lost'
      for (const q of this.team) q.beam = null
      this.event('lost')
    }
  }
  hit(a, d, shot) {
    if (this.shift25 > 0 && a === this.boss) return
    if (a.node && !this.actors.includes(a)) return
    if (this.phase !== 'run' || (a.fractal && a.guard) || a.hp <= 0 || (a.big && a.z > 60)) return
    if (a.echo !== undefined && this.boss?.guard) d *= 0.83
    // An area bomb can chip both guns. Aimed shots
    // still get full credit, so a single stock cannot skip both guns.
    if (a.arrayGun && shot?.screenBomb) d *= 0.15
    // Five simultaneous echoes can otherwise erase an interceptor on entry.
    // Primary weapons still hit at full strength, including during overdrive.
    if (a.mini && shot?.clone) d *= 0.45
    if (a.big && a.guard) d *= 0.24
    if (a.big && a.stun > 0) d *= 1.45
    // All support damage, including instantaneous ion hits and the combined
    // salvo, goes through this clamp after vulnerability bonuses. Seals can fall.
    if (shot?.timeline && a.big) {
      if (a.hp <= 1) return
      d = Math.min(d, a.hp - 1)
    }
    const before = a.hp
    // Resolve before removal so the next surviving echo cannot inherit a
    // partially wound attack. A simultaneous bomb can cancel only one cycle.
    if (a.echo != null && d >= before && this.boss.guard > 1 &&
        this.boss.beam > 0 && this.boss.beam < 1.55 &&
        voices(this, this.boss).includes(a.echo)) {
      this.boss.beam = 3.65
      this.boss.cycle++
      this.boss.cutAt28 = this.timer
      this.boss.cutEcho28 = a.echo
    }
    a.hp -= d
    a.guarded = !!a.guard
    a.critical = !!(a.stun > 0 || shot?.charged)
    // Fast volleys keep flash above zero. Give armour its own sampling
    // interval so a continuous burst still produces visible contact points.
    if (!a.flash || (a.big && this.timer >= (a.nextSpark27 ?? 0)) || a.hp <= 0 || (shot?.weapon === 2 && a.lastIonImpact !== this.timer)) {
      if (a.big) a.nextSpark27 = this.timer + 0.058
      if (shot?.weapon === 2) a.lastIonImpact = this.timer
      this.event('impact', {
        ...a,
        x: shot?.x ?? a.x,
        y: shot?.y ?? a.y,
        z: shot?.z ?? a.z,
        round: shot?.kind,
        weapon30: shot?.weapon,
        ion: shot?.weapon === 2,
        missile: shot?.weapon === 3 && !shot.splash,
        damage: Math.min(before, d),
      })
    }
    if (a.heavy && !a.cracked && a.hp > 0 && a.hp <= a.max * 0.5) {
      a.cracked = true
      if (!this.opts.calm) this.freeze = 0.047
      this.event('crack', a)
    }
    a.flash = 0.075
    if (a.calibration) {
      a.hp = a.max
      a.lastHit = this.timer
      return
    }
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
        if (a === this.boss && this.opts.cinema && !this.opts.practice && !this.beyond && !a.fractal && !a.crystal) {
          this.shift25 = 2.8
          this.clearApproach()
          a.flash = 0
        }
        if (a === this.boss && !a.fractal && !a.crystal) {
          a.fury29 = 0
          a.opening30 = this.nextFury30
          // Reserve the opening barrage before the first special winds up.
          // A prior volley or active shield keeps its original recovery.
          const open = !a.guard && !this.beams.length
          a.beam = open ? (this.shift25 > 0 ? 3.64 : 2.94) : 1.65
          if (open) a.fire = this.shift25 > 0 ? 1.02 : .32
        }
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
      this.interruptCannons()
      this.entry = 0
      this.shift25 = this.cross25 = this.crossAt25 = 0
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
        p.beam = p.odLinks = p.lance19 = null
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
        if (a.miniGroup === 0 && !this.opts.mode && this.opts.cinema && !this.opts.practice && this.drill < 0 && !this.beyond)
          this.crossAt25 = this.timer + 0.72
        this.miniRun.lastClear = { kind: 'miniClear', at: this.timer, stage: this.stage, group: a.miniGroup }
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
            p.beam = p.lance19 = null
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
      if (a.arrayGun) {
        const b = this.boss
        b.arrayMask &= ~(a.side < 0 ? 1 : 2)
        this.beams = this.beams.filter(o => o.source !== a.id)
        this.event('arrayCut', a)
        if (b.arrayMask && !b.deployed) return
        b.deployed = true
        b.guard = b.arrayMask ? 1 : 0
      } else this.boss.guard--
      if (!this.boss.guard) {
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
      const cleared = this.shots.reduce((n, o) => n + Number(!!o.hostile && !o.dead), 0)
      this.shots = this.shots.filter((o) => !o.hostile)
      this.beams = []
      for (const a of [...this.actors])
        this.hit(a, SCREEN_BOMB_DAMAGE * aoeScale(a), {
          x: a.x,
          y: a.y,
          z: a.z,
          kind: p.type,
          owner: p.slot,
          screenBomb: true,
          charged: true,
        })
      this.event('bomb', { ...p, cleared })
      return true
    }
    if (p.type === 1) {
      if (p.bombs <= 0) return false
      p.bombs--
      p.manual = (p.manual || 0) + 1
      const repaired = p.force === 'broken' || p.shield <= 0
      const radius = AEGIS_PURGE_RADIUS
      let cleared = 0
      // World-space purge at the pilot's current depth. Beams remain dangerous.
      this.shots = this.shots.filter((o) => {
        if (!o.hostile || Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) > radius) return true
        if (!o.dead) cleared++
        return false
      })
      p.force = 'attached'
      p.forceT = 0
      if (repaired) {
        p.shield = forceShieldMax(p)
        p.regen = 0
        p.grace = Math.max(p.grace, 1.5)
      } else {
        // Leave both the earned OD meter and the active cannon cadence intact.
        if (!p.odT) p.odShotT = 0
        p.odT = OD_TIME
        this.event('overdrive', p)
      }
      this.event('force', { ...p, repaired, radius, cleared })
      return true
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
  updateAegis(p, i, dt) {
    // Older checkpoints may contain a launched shield. Recall it on resume.
    if (p.force === 'detached' || p.force === 'returning') p.force = 'attached'
    if (p.force === 'broken') {
      p.forceT = Math.max(0, p.forceT - dt)
      if (p.forceT <= 0) {
        p.force = 'attached'
        p.shield = Math.round(forceShieldMax(p) * 0.5)
        p.grace = Math.max(p.grace, 1.2)
        this.event('shieldRestore', p)
      }
    } else if (p.force === 'attached') {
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
      // Force intercepts shots before hurt(). A perfect pilot can still
      // screen a wingman without losing shield energy during the grace period.
      if (blocked > 0 && p.shield > 0 && !perfectGuard33(p)) {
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
    }
    if (p.aegisCool > 0) p.aegisCool = p.aegisCool > dt + 1e-8 ? p.aegisCool - dt : 0
    const pressed = !!i.charge
    if (i.chargeCancel) cancelAegisCharge(p)
    if (p.odT > 0) {
      cancelAegisCharge(p)
      p.odShotT = (p.odShotT || 0) - dt
      if (p.odShotT <= 0) {
        p.odShotT = p.weapon === 3 ? SWARM_PERIOD : 0.5
        this.aegisAutoCharge(p)
      }
    } else {
      // Tap once to auto-fire, tap again or release a deliberate hold to fire early.
      // Preserve a quick press through cooldown, including a LAN edge between ticks.
      const edge = i.chargeEdge || (pressed && !p.chargeHeld)
      const release = !pressed && p.chargeHeld
      // Repeated local or remote edges cannot bypass the same minimum as a hold.
      if (p.charging && aegisReady(p) && (edge || release)) this.aegisRelease(p)
      else {
        if (edge && !p.charging) p.chargeQueued = true
        if (p.chargeQueued && p.aegisCool <= 0) {
          p.chargeQueued = false
          p.charging = true
          p.charge = p.chargeAuto = 0
        }
        if (p.charging) {
          p.charge = Math.min(1, p.charge + dt / aegisChargeSeconds(p))
          if (p.charge >= 1) {
            p.chargeAuto += dt
            if (p.chargeAuto >= AEGIS_AUTO_RELEASE) this.aegisRelease(p)
          }
        }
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
      lvl = (1 + p.level * 0.1) * (p.over || 1),
      mode = p.weapon || 0
    if (mode === 1) return (base * 1.2 * lvl) / (0.16 * 0.69 * 1.08)
    if (mode === 2) return (base * 0.455 * lvl * (p.skin?.laserRate?.[tier] || 1)) / 0.08
    if (mode === 3) return (base * 2.12 * lvl) / (0.16 * FORCE_MISSILE_RELOAD * 1.08)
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
    const aim = assist36(this, p)
    const count = Math.max(2, p.nBurstCount || 4),
      dmg = (p.nBurstDamage || 0) / count
    for (let n = 0; n < count; n++)
      this.shots.push(
        this.launchRound(p, {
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
          damage: dmg,
          r: 0.3,
        }, aim),
      )
  }
  aegisRelease(p, auto = false) {
    if (!auto && (p.aegisCool > 0 || !aegisReady(p))) return false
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
      const aim = assist36(this, p)
      const count = (3 + power * 2) * 2,
        per = total / count
      for (let i = 0; i < count; i++) {
        const a = (i - (count - 1) / 2) * 0.021
        this.shots.push(
          this.launchRound(p, {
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
            damage: per,
            r: 0.36,
          }, aim),
        )
      }
    } else if (prof.kind === 'beam') {
      const radius = 1.4 + (power - 1) * 0.25, od = p.odT > 0
      const { lane, segment } = beamRay(this, p, 0, od, radius, !od)
      p.lance19 = {
        ...segment, t: 0.45, life: 0.45, radius, level: p.level, od,
        // A piercing lance has no target endpoint. Keep only numeric contacts
        // so the receiver can place the flashes even after a lethal impact.
        contacts: lane.map(({ a, hit }) => ({ ...hit, echo: a.echo })),
      }
      for (const { a, hit } of lane) {
        this.hit(a, total, {
          ...hit, kind: p.type,
          owner: p.slot, charged: true, weapon: 2,
        })
        if (od) {
          this.laserOdChain(p, a, total, 0.45, hit)
          break
        }
      }
    } else if (prof.kind === 'swarm') {
      this.missileSalvo(p, p, total, lock, true)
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
    return true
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
      lock = targets(this, c, mode),
      mult = (1 + power * 0.1) * (p.over || 1)
    if (mode === 2) {
      const { lane, segment } = beamRay(this, c, 0, c.od, 0.14)
      c.beam = segment
      c.beamT = 0.14
      if (!lane.length) return
      const { a, hit } = lane[0]
      const dmg = base * 0.455 * (c.damageMult || CLONE_DAMAGE) * mult
      this.hit(a, dmg * (a.big ? 0.7 : 1), {
        ...hit, kind: p.type, owner: p.slot, charged: false, weapon: 2, clone: c.id,
      })
      return
    }
    const n = mode === 1 ? base + 4 : base,
      shape = [1, 1.2, 0.91, 2.12][mode] || 1,
      total = base * shape * mult * (c.damageMult || CLONE_DAMAGE),
      per = total / n
    if (mode === 3) return this.missileSalvo(p, c, total, lock)
    const aim = assist36(this, c)
    for (let j = 0; j < n; j++) {
      const off = j - (n - 1) / 2
      this.shots.push(
        this.launchRound(c, {
          x: c.x + off * 0.32,
          y: c.y,
          z: c.z + 1,
          vx: mode === 1 ? off * 2.4 : 0,
          vy: 0,
          vz: [91, 83, 144, 62][mode],
          weapon: mode,
          kind: p.type,
          owner: p.slot,
          charged: false,
          damage: per,
          r: mode === 3 ? 0.54 : mode === 1 ? 0.36 : 0.24,
          clone: c.id,
        }, aim),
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
          life: OD_TIME,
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
      // OD can outlive the five-second formation after an energy pickup.
      // Do not play a second collapse when the extended drive finally stops.
      if (p.clones.some((c) => c.od)) {
        p.clones = p.clones.filter((c) => !c.od)
        this.event('odClonesEnd', p)
      }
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
      if (c.hp <= 0 || c.age + 1e-8 >= c.life || (c.od && p.odT <= 0)) {
        clones.splice(i, 1)
        if (!c.od) this.event('cloneDown', c)
        else if (!clones.some((other) => other.od)) this.event('odClonesEnd', p)
        continue
      }
      if (!c.od) {
        c.retarget -= dt
        let target = c.targetId
          ? this.actors.find((a) => a.id === c.targetId && a.hp > 0)
          : null
        if (c.weapon !== 3 || !target || c.retarget <= 0) {
          target = c.weapon === 3 ? this.findCloneTarget(p, c) : null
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
      const carry = c.fire > 0 ? Math.min(0, c.fire - dt) : 0
      c.fire -= dt
      if (c.fire <= (c.weapon === 3 ? 1e-9 : 0) && c.spawn <= 0) {
        c.fire = c.weapon === 3 ? CLONE_FIRE[3] / RACK_RATE40 + carry : CLONE_FIRE[c.weapon] || CLONE_FIRE[0]
        this.fireClone(p, c)
      }
    }
  }
  // Echoes borrow the stage-eight player emitters. Divide the old single
  // round's energy among all ports; the five-way convergence is separate.
  echoSalvo37(p) {
    const mode = p.weapon, aim = {x:p.barrelX, y:p.barrelY}
    const budget = 2.6, first = this.shots.length
    p.muzzle37 = .14
    if (mode === 2) {
      const { lane, segment } = beamRay(this, p, 0, false, .10 + .025 * p.level, false, aim)
      p.beam = {level:p.level, od:false, segments:[segment]}
      p.beamT = .19
      if (lane.length) this.hit(lane[0].a, budget, {
        ...lane[0].hit, kind:p.type, weapon:2, timeline:true, charged:false, owner:0,
      })
      return
    }
    if (mode === 3) this.missileSalvo(p, p, budget, targets(this, p))
    else {
      const count = mode === 1 ? 9 : 5
      for (let j = 0; j < count; j++) this.firePort(p, j, 0, count, mode, budget / count, aim)
    }
    for (let j = first; j < this.shots.length; j++) {
      const shot = this.shots[j]
      shot.level = p.level
      shot.timeline = true
      shot.launch28 = shot.z
      if (p.echo === 4) {
        // The fifth ship keeps the original pulse tracer instead of the
        // explosive rail shell. Its five ports form a shallow chevron.
        shot.rail29 = false
        shot.pulse37 = true
        shot.y -= .24 * Math.abs(j - first - 2)
      }
    }
  }
  // Only the main rack splits the volley budget. Wing launches are additional.
  missileSalvo(p, source, budget, lock, charged = false) {
    const clone = source !== p
    const level = source.power || p.level
    // PHANTOM's overdrive is carried by its copies. The real hull keeps
    // its standard ports, pulse width and ordnance, plus the shared DPS buff.
    const od = clone ? source.od : p.type !== 2 && p.odT > 0
    const wings = clone || source.timeline ? 0 : wingCount(p)
    const rack = clone ? 2 + Math.ceil(level / 2) : 3 + level + (od ? 8 : charged ? 2 : 0)
    const count = rack + wings
    const front = wings + (!clone && (charged || od) ? Math.ceil(rack / 2) : rack)
    // Prefer uncovered targets when a wingman, co-op partner or previous
    // salvo already covers some. Match the lanes left to right to avoid
    // zig-zagging across the fuselage. Preserve the public port order.
    if (lock.length > 1) {
      const counts = reservations(this.shots)
      lock = lock.slice().sort((a, b) => (counts.get(a) || 0) - (counts.get(b) || 0))
    }
    const ports = []
    for (let j = 0; j < count; j++) {
      const row = Number(j >= front)
      const columns = row ? count - front : front - wings
      const index = row ? j - front : j - wings
      const x = j < wings ? wingOffset(j) :
        (index - (columns - 1) / 2) * (source.timeline ? .34 : clone ? 0.4 : wings ? Math.min(0.48, 3.1 / (columns - 1)) : 0.58)
      ports.push({ x, row, wing: j < wings, target: lock.length ? lock[j % lock.length] : null })
    }
    if (lock.length > 1) {
      const lanes = ports.slice().sort((a, b) => a.x - b.x)
      const sorted = ports.map(o => o.target).sort((a, b) => a.x - b.x)
      for (let j = 0; j < count; j++) lanes[j].target = sorted[j]
    }
    for (const { x, row, wing, target } of ports) {
      // Shorten the straight launch for close or off-axis targets.
      const delay = target ? clamp((target.z - source.z - 10 - dist(target, source) * 1.5) / 110, 0, 0.14) : 0.1
      this.shots.push(this.launchRound(source, {
        x: source.x + x, y: source.y - row * 0.58, z: source.z + 1 + (1 - row) * 0.35,
        vx: wing ? 0 : x * 1.8, vy: 0, vz: 62, delay, target, wing,
        kind: p.type, weapon: 3, owner: p.slot, level, row, od,
        charged: !!(charged || od || (!clone && p.riposte)), clone: clone ? source.id : undefined,
        damage: budget / rack * (wing ? WING_DAMAGE : 1), r: 0.54,
      }))
    }
  }
  firePort(p, j, wings, main, mode, unit, aim) {
    const wing = j < wings
    const origin = wing ? wingOffset(j) : (j - wings - (main - 1) * 0.5) * 0.45
    this.shots.push(
      this.launchRound(p, {
        x: p.x + origin,
        y: p.y,
        z: p.z + 1,
        wing,
        vx: wing ? 0 : origin * (mode === 1 ? 2.35 : 0.7),
        vy: 0,
        vz: [91, 83, 144, 62][mode],
        weapon: mode,
        kind: p.type,
        owner: p.slot,
        charged: !!(p.riposte || (p.type !== 2 && p.odT > 0)),
        damage: unit * (wing ? WING_DAMAGE : 1),
        r: mode === 3 ? 0.54 : mode === 1 ? 0.36 : 0.24,
      }, aim),
    )
  }
  // VECTOR OD volleys keep the normal wing shots and replace the main guns
  // with the old 2D special shapes. The main-gun damage budget is preserved
  // and gets the shared x1.2 OD factor, so the visible shape changes without
  // silently multiplying the whole volley's damage.
  vectorOdPattern(p, mode, main, unit, aim) {
    const budget = main * unit
    const push = (x, y, props) =>
      this.shots.push(
        this.launchRound(p, {
          x,
          y,
          z: p.z + 1,
          kind: p.type,
          owner: p.slot,
          charged: true,
          r: mode === 3 ? 0.54 : mode === 1 ? 0.36 : 0.24,
          ...props,
        }, aim),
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
          })
      push(p.x - 1.1, p.y - 0.1, {
        vx: -10,
        vy: 0,
        vz: 90,
        weapon: 0,
        damage: per * 1.5,
      })
      push(p.x + 1.1, p.y - 0.1, {
        vx: 10,
        vy: 0,
        vz: 90,
        weapon: 0,
        damage: per * 1.5,
      })
    } else if (mode === 1) {
      const n = 18,
        per = budget / n
      for (let i = 0; i < n; i++) {
        const a = (i / n) * tau + this.timer * 0.6
        push(p.x, p.y, {
          vx: Math.cos(a) * (i % 2 ? 8 : 3),
          vy: Math.sin(a) * (i % 2 ? 5 : 2),
          vz: 86,
          weapon: 1,
          damage: per,
        })
      }
    }
  }
  laserOdChain(p, primary, tick, life, contact) {
    if (!primary || p.odT <= 0 || this.phase !== 'run' || this.outro) return
    const seen = new Set([primary.id]), links = []
    const nearby = (src) => {
      const distance = (a) => Math.hypot(a.x - src.x, a.y - src.y, a.z - src.z)
      return this.actors.filter((a) =>
        a.hp > 0 && !seen.has(a.id) && !(a.fractal && a.guard) &&
        a.z > p.z + 1 && a.z < 100 && !(a.big && a.z > 60) && distance(a) <= 14,
      ).sort((a, b) => distance(a) - distance(b) || a.id - b.id)
    }
    const arc = (src, a, hop) => {
      seen.add(a.id)
      this.hit(a, tick * (hop === 2 ? 0.5 : 0.25) * (a.big ? 0.7 : 1), {
        x: a.x, y: a.y, z: a.z, kind: p.type, owner: p.slot, charged: true, weapon: 2,
      })
      links.push({
        hop, fromId: src.id, toId: a.id,
        x1: hop === 2 ? contact.x : src.x, y1: hop === 2 ? contact.y : src.y, z1: src.z, x2: a.x, y2: a.y, z2: a.z,
        e1: src.echo, e2: a.echo,
      })
    }
    // Reserve some neighbours for the third hop even in a compact three-ship formation.
    const around = nearby(primary)
    const forks = around.slice(0, Math.min(3, Math.ceil(around.length / 2)))
    for (const a of forks) arc(primary, a, 2)
    for (const src of forks)
      for (const a of nearby(src).slice(0, 2)) arc(src, a, 3)
    if (this.phase !== 'run' || this.outro) return
    p.odLinks = links
    p.odLinkT = life
  }
  updatePilot(p, i, dt) {
    // Beams are rebuilt every update; dropping this here also stops them on death/phase changes.
    p.beam = null
    if (p.lance19 && ((p.lance19.t -= dt) <= 1e-8 || p.hp <= 0 || p.weapon !== 2))
      p.lance19 = null
    if (p.odLinks && ((p.odLinkT -= dt) <= 1e-8 || p.hp <= 0 || p.weapon !== 2))
      p.odLinks = null
    if (p.hp <= 0) return
    // Resolve the press against the pose that lit the cue. Advancing only
    // the boost clock first would move the ship, but not the incoming shot.
    // Carry only the last fractional frame, never time banked while charging.
    const rackCarry = p.weapon === 3 && p.fire > 0 ? Math.min(0, p.fire - dt) : 0
    const perfect = i.roll && p.cool <= dt && rollThreat(this, p, true)
    for (let k of [
      'roll',
      'cool',
      'grace',
      'recall37',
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
    if (!p.cool) p.guard33 = false
    // Lock feedback is in seconds, not shot calls (lasers update every frame).
    p.lockDelay = Math.max(0, (p.lockDelay || 0) - dt)
    const wasOd = p.odT > 0
    p.odT = Math.max(0, p.odT - dt)
    if (wasOd && p.odT === 0) {
      p.odLinks = null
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
      p.cool = rollCooldown
      p.guard33 = !!perfect
      p.grace = Math.max(perfect ? p.cool : 0.5, p.grace)
      p.dir = p.vx < 0 ? -1 : 1
      if (this.lesson?.timing) timingRoll(this.lesson, perfect)
      if (perfect) {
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
    if (p.fire > (p.weapon === 3 ? 1e-9 : 0)) return
    const tier = Math.min(3, Math.floor(p.level / 2)),
      extra = p.skin?.extraBullets || 0,
      base = 2 + tier + extra,
      mode = p.weapon || 0,
      main = mode === 1 ? base + 4 : base,
      wings = wingCount(p),
      total = main + wings
    const lock = targets(this, p)
    if (lock[0] && p.lockId !== lock[0].id && !p.lockDelay) {
      this.event('lock', lock[0])
      p.lockDelay = 0.45
    }
    p.lockId = lock[0]?.id || 0
    const unit =
      (base / main) *
      [1, 1.2, 0.91, 2.12][mode] *
      (p.riposte ? 1.45 : p.dash > 0.86 ? 1.23 : 1) *
      (1 + p.level * 0.1) *
      (p.over || 1) *
      (p.skin?.damageMult ?? 1) *
      pilotDamage(p)
    const aim = mode === 3 ? null : assist36(this, p)
    if (mode === 3) this.missileSalvo(p, p, unit * main, lock)
    else if (p.type === 0 && p.odT > 0) {
      for (let j = 0; j < wings; j++) this.firePort(p, j, wings, main, mode, unit, aim)
      this.vectorOdPattern(p, mode, main, unit, aim)
    } else {
      for (let j = 0; j < total; j++) this.firePort(p, j, wings, main, mode, unit, aim)
    }
    p.fire = mode === 3 ? rackPeriod40(p) + rackCarry :
      (p.odT > 0 ? OD_FIRE : p.rapid || p.riposte ? 0.096 : 0.16) *
      [1, 1.08, 1][p.type]
    this.event('shot', p)
  }
  // VECTOR laserRate already converts the extra gun count to tick frequency.
  // Applying extraBullets here too would count the same upgrade twice.
  laserFire(p, dt) {
    const tier = Math.min(3, Math.floor(p.level / 2)),
      base = 2 + tier,
      od = p.type !== 2 && p.odT > 0,
      wings = wingCount(p),
      total = wings + 1,
      rate = p.skin?.laserRate?.[tier] || 1
    p.lockId = 0
    const aim = assist36(this, p)
    const segments = [], contacts = []
    for (let j = 0; j < total; j++) {
      const wing = j < wings
      const { lane, segment } = beamRay(this, p, wing ? wingOffset(j) : 0, od, od ? 0.65 : 0.10 + 0.025 * p.level, false, aim)
      segments.push({ ...segment, wing })
      if (lane.length) contacts.push({ ...lane[0], wing })
    }
    const primary = od && contacts.find(c => !c.wing)
    if (p.odLinks?.length && p.odLinks[0].fromId !== primary?.a.id) p.odLinks = null
    p.beam = { segments, level: p.level, od }
    // Carry the fractional tick between frames. Resetting at every hit
    // quantizes STARFALL and ABYSS to the same rate on 60 Hz displays.
    // The OD beam must strike on its first visible frame even when a
    // normal shot still has fractional cooldown left.
    const remaining = od && !p.laserOd35 ? 0 : p.laserTick || 0
    p.laserOd35 = od
    p.laserTick = remaining - dt
    if (p.laserTick > 1e-9) return
    p.laserTick = Math.max(0, 0.08 / rate + (remaining > 0 ? p.laserTick : 0))
    const damage =
      base *
      0.455 *
      (p.riposte ? 1.45 : p.dash > 0.86 ? 1.23 : 1) *
      (1 + p.level * 0.1) *
      (p.over || 1) *
      (p.skin?.damageMult ?? 1) *
      pilotDamage(p)
    // On a large target VECTOR's additional emitters already match its rails.
    // For single emitters, ease the armour penalty at levels 6–8 on normal
    // fire only. OD, clone, support and Force attacks keep their own tuning.
    const armour = p.type !== 0 && !p.odT ? 0.7 + 0.04 * clamp(p.level - 5, 0, 3) : 0.7
    for (const {a: target, hit, wing} of contacts) {
      const tick = damage * (wing ? WING_DAMAGE : 1)
      this.hit(target, tick * (target.big ? armour : 1), {
        ...hit,
        kind: p.type,
        owner: p.slot,
        charged: !!(p.riposte || od),
        weapon: 2,
      })
    }
    if (primary) this.laserOdChain(p, primary.a, damage, 0.12, primary.hit)
    if (contacts.length) this.event('shot', p)
  }
  step(dt, inputs = []) {
    const cut = this.phase === 'rift' || this.witness41 || this.entry || this.cross25 || this.shift25
    for (const p of this.team) {
      if (cut && p.type === 1) {
        // Consume holds during camera control, including the last frame before a skip.
        cancelAegisCharge(p)
        p.chargeHeld = !!inputs[p.slot]?.charge
      }
      const lock = inputs[p.slot]?.weaponLock
      if (typeof lock === 'boolean') p.weaponLock = lock
    }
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
    if (this.witness41 > 0) return witnessTick(this,dt)
    if (this.crossAt25 && this.timer >= this.crossAt25) {
      this.crossAt25 = 0
      if (this.opts.cinema && !this.boss && !this.beyond && !miniAlive(this)) {
        this.clearApproach()
        this.cross25 = 4.5
        return
      }
    }
    if (this.entry || this.cross25 || this.shift25) {
      const key = this.entry ? 'entry' : this.shift25 ? 'shift25' : 'cross25'
      if (this[key] <= dt + 1e-8) this.skipBeat()
      else this[key] -= dt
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
    if (witnessStart(this,this.timer-dt)) return
    const protected43=passage43(this,this.timer-dt) || detourTick431(this,this.timer-dt)
    radioTick(this, this.timer - dt, this.timer)
    if (this.drill < 0 && !this.lesson && !this.opts.range && !this.opts.mode && this.stage === 0 && this.timer >= 3.45 && this.timer - dt < 3.45)
      this.event('knock')
    logTrace(this, dt)
    if (this.lesson) {
      if(this.lesson.timing) inputs = [timingTick(this,inputs[0],real,shotContact32)]
      else academy(this, inputs[0], real)
      if (this.phase !== 'run') return
      for (const k of ['dash', 'roll', 'focus', 'bomb'])
        if (this.lesson.step !== { dash: 3, roll: 2, focus: 4, bomb: 5 }[k] || this.lesson.pause > 0)
          if (inputs[0]) inputs[0] = { ...inputs[0], [k]: false }
    }
    environment(this, dt)
    this.time += dt
    this.travel += dt * (this.speed + (this.team.some((p) => p.roll) ? 25 : 0))
    if ((this.comboTime -= dt) < 0) this.combo = 0
    if (!this.opts.mode && Number.isFinite(this.spawnTime) && this.timer < this.spawnTime && !this.boss)
      this.advanceMovement()
    if(!protected43)updateMiniSchedule(this)
    // A queued pair owns its warning window even if a preceding duel
    // overran the main boss clock. No new formations during the fly-in.
    const miniActive = miniAlive(this) || !!this.miniRun?.warned[this.miniRun.cleared]
    if (this.timer >= this.spawnTime && !this.boss && !miniActive) {
      if (!this.opts.mode && !this.opts.practice) this.saveRally()
      this.spawnBoss()
    } else if (
      !this.boss &&
      !miniActive && !protected43 &&
      this.timer >= this.nextWave &&
      this.timer < this.spawnTime - 9
    )
      this.addWave()
    if (this.entry > 0) return
    if (this.rush && this.boss) this.rushSupply(this.boss)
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
        const open = a.arrayGun ? 1 - Math.max(0, 1 - a.t / 0.62) ** 3 : 1
        a.x = clamp(b.x + dir * (1.62 + open * (2.03 + 0.64 * Math.sin(r))), -7.36, 7.36)
        a.y = clamp(b.y + dir * 1.65 * Math.cos(r) * open, -3.5, 3.5)
        a.z = b.z - 4 + open * (-9 + dir * 1.25 * Math.cos(r))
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
        const silenced = !a.rage && a.arrayMask === 0 && !(a.special % 2)
        if (!silenced && count > 1.55 && count - dt <= 1.55 && !a.stun) this.event('pulse', a)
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
        if (a.rage) furyPose(a, s)
        if (s === 0 && a.kind === 4 && !this.opts.practice && a.t >= 2 &&
          !a.deployed && a.arrayMask === undefined) this.deployCores(a)
        if ((a.beam -= dt) <= 0) {
          let p =
            this.team[a.volley % this.team.length]?.hp > 0
              ? this.team[a.volley % this.team.length]
              : this.team.find((p) => p.hp > 0) || this.team[0]
          if (a.rage) {
            const cycle = a.fury29 || 0
            const pilots = this.team.filter(q => q.hp > 0)
            furyCast(this, a, pilots[cycle % pilots.length] || p, s, furyCycle(a))
            a.release29 = a.t
            a.fury29 = cycle + 1
            a.beam = [4.3, 3.63, 3.32][this.opts.difficulty] + (cycle % 3 === 2 ? .65 : 0)
            // Let the geometry read before reinforcing the pattern with bullets.
            a.fire = Math.max(.86, a.fire)
          } else {
            if ((a.special || 0) % 2 === 0) cast(this, a, p)
            else danger(this, s, p, a.volley)
            a.special = (a.special || 0) + 1
            a.beam = 6.8
          }
        }
      } else if (a.raid) {
        flyRaid(this, a, dt)
        continue
      } else {
        fly(a, dt)
        hunt(this, a)
        for (let p of this.team) if (Math.abs(a.z - p.z) < 0.72 && dist(a, p) < a.r + 0.32) this.hurt(p)
        if (this.phase === 'lost') return
      }
      if ((a.fire -= dt) <= 0 && a.z > 12 && a.z < 75) this.attack(a)
    }
    if (this.allies.length) flyEchoes(this, real)
    let incoming
    for (let o of this.shots) {
      if (o.dead) continue
      if (o.weapon === 3 && !o.hostile && o.delay <= 0 &&
          (!o.target || o.target.hp <= 0 || o.target.z < o.z ||
           (o.target.fractal && o.target.guard) || !this.actors.includes(o.target))) {
        // Search ahead after a kill or a blind launch. A shared count per
        // step spreads simultaneous retargets without sorting for each shot.
        o.target = null
        let best = Infinity
        for (const a of this.actors) {
          if (!inFront(a, o) || !reachable(a, o)) continue
          incoming ??= reservations(this.shots)
          const score = (incoming.get(a) || 0) * 20 + dist(o, a) + (a.z - o.z) * 0.04
          if (score < best) {
            o.target = a
            best = score
          }
        }
        if (o.target) incoming.set(o.target, (incoming.get(o.target) || 0) + 1)
        else o.delay = 0.08
      }
      if (o.delay > 0) o.delay -= real
      else if (o.weapon === 3 && o.target?.hp > 0 && o.target.z > o.z) {
        const a = o.target,
          k = Math.min(22, 118 / (a.z - o.z + 0.01)),
          limit = 42
        o.vx = clamp((a.x - o.x) * k, -limit, limit)
        o.vy = clamp((a.y - o.y) * k, -limit, limit)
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
              if (p.hp <= 0 || Math.abs(o.z - p.z) >= pilotHalfDepth) continue
              let d = dist(p, o)
              if (d < o.r + pilotRadius) {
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
            !(a.fractal && a.guard) &&
            Math.abs(a.z - o.z) < (a.big ? 3 : 1.5) &&
            dist(a, o) < a.r + o.r
          ) {
            if (o.weapon === 3 && !o.splash) this.event('salvoImpact',{x:o.x,y:o.y,z:a.z})
            if (o.rail29) this.railHit40(a, o)
            else this.hit(a, o.damage, o)
            if (o.weapon === 3)
              for (const b of [...this.actors])
                if (
                  b !== a &&
                  !b.big &&
                  !b.node &&
                  b.hp > 0 &&
                  Math.abs(b.z - a.z) < 4.5 &&
                  dist(b, a) < 2.2 + ((o.level || 1) - 1) * 0.15
                )
                  this.hit(b, o.damage * 0.39, { ...o, splash: true, x: b.x, y: b.y, z: b.z })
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
      if (a.kind === 'pod' || a.kind === 'ring') assistObjective(this, a, dt)
      if (a.z < 30 && a.z > 0 && !['ring', 'pod'].includes(a.kind)) {
        const p = this.team
          .filter((p) => p.hp > 0 && dist(a, p) < magnetRange(p, a))
          .sort((p, q) => dist(p, a) - dist(q, a))[0]
        if (p) {
          const h = 1 - Math.exp(-(isAmmo(a) ? dt * 2.25 : a.supplySlot != null ? real * 18 : dt * 5.5))
          a.x = lerp(a.x, p.x, h)
          a.y = lerp(a.y, p.y, h)
        }
      }
      if (a.z < 11 && a.z > -1)
        for (let p of this.team)
          if (p.hp > 0 && Math.abs(a.z - p.z) < 1.5 && canTake(p, a) &&
              dist(p, a) < catchRadius(p, a, pickupRadius(a.kind,this.stage))) {
            if (a.kind === 'pod' || (a.kind === 'ring' && this.stage === 1)) progress(this)
            this.score += 350
            const mount = modules.indexOf(a.kind)
            // Modules switch the emitter only. Power and over-cap upgrades
            // belong to the pilot, including active PHANTOM copies.
            if (mount >= 0 && mount !== p.weapon) {
              p.weapon = mount
              p.fire = p.laserTick = 0
              p.beam = p.odLinks = p.lance19 = null
              p.odLinkT = 0
            }
            if (a.kind === 'power') {
              a.capped = p.level >= 8
              if (p.level < 8) {
                p.level++
                for (const c of p.clones) c.power = p.level
              } else this.gainOd(p, 25)
            }
            if (a.kind === 'repair') p.hp = Math.min(p.max, p.hp + 2)
            if (a.kind === 'flux') {
              p.rapid = 6
              this.gainOd(p, 15)
              if (p.type === 0) {
                if (p.bombs < bombCap(p)) p.bombs++
              } else if (p.type === 1) {
                if (p.bombs < bombCap(p)) p.bombs++
                p.shield = Math.min(forceShieldMax(p), p.shield + 12)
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
            this.event('pickup', { ...a, z: p.z, slot: p.slot, level: p.level, weapon: p.weapon })
            a.z = -9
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
