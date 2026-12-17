// D1: campaign mid-stage mini bosses. These are a separate layer from the
// typeId 9-14 stage-5 regular enemies: mini actors carry `mini` / `miniType`
// and never set `typeId`, so wave/formation QA and sortie patterns are untouched.
import { BOSSES, clamp, lerp } from './heritage.js'

export const MINI_TYPES = [9, 10, 11, 12, 13, 14]
export const MINI_NAMES = {
  9: 'COORDINATE',
  10: 'TOPOLOGY TURRET',
  11: 'MOBIUS HUNTER',
  12: 'AXIS CORE',
  13: 'RECURSIVE',
  14: 'MIRROR DEFLECTION',
}
export const MINI_SKILLS = {
  9: 'LATTICE',
  10: 'FAN + LANCE',
  11: 'RING BARRAGE',
  12: 'BOMB ARRAY',
  13: 'TWIN SPIRAL',
  14: 'MIRROR FAN',
}
// Old 2D used lastT * .50 for stages 1-4 and .55/.70/.85 for stage 5. The 3D
// flight clock is the existing campaign spawnTime, so the same fractions keep
// the mini in the second/third movement telegraph without using 2D seconds.
export const MINI_TIMING = {
  single: 0.5,
  pairs: [
    [9, 10, 0.55],
    [11, 12, 0.7],
    [13, 14, 0.85],
  ],
}
export const MINI_WARN_LEAD = 2.4
export const MINI_DROP_INTERVAL = 14
// Legacy mini HP was 0.75 / 0.22 of the 2D boss total. Those totals would make
// a 3D mini nearly as long as a boss, so we keep the layer but re-anchor it to
// the 3D boss reference (same endurance/difficulty/coop formula as spawnBoss).
export const MINI_HP_FRACTION = { single: 0.24, pairs: [0.105, 0.12, 0.135] }
const MINI_ENDURANCE = [6.0, 4.6, 3.5, 2.9, 2.35]

export function miniEnabled(g) {
  return (
    !g.opts.mode &&
    !g.opts.practice &&
    !g.opts.range &&
    !g.opts.training &&
    !g.opts.orbit &&
    !g.lesson &&
    g.stage >= 0 &&
    g.stage <= 4
  )
}

export const drillStage = (i) => Number.isInteger(i) && i >= 0 && i <= 6 ? Math.min(i, 4) : -1

export function miniSchedule(g) {
  if (g.drill >= 0) {
    const pair = g.drill - 4
    return [{
      group: 0,
      at: MINI_WARN_LEAD,
      types: pair < 0 ? [9 + g.drill] : MINI_TIMING.pairs[pair].slice(0, 2),
      fraction: pair < 0 ? MINI_HP_FRACTION.single : MINI_HP_FRACTION.pairs[pair],
    }]
  }
  if (!miniEnabled(g) || !Number.isFinite(g.spawnTime)) return []
  const t = g.spawnTime
  if (g.stage < 4)
    return [
      {
        group: 0,
        at: t * MINI_TIMING.single,
        types: [9 + g.stage],
        fraction: MINI_HP_FRACTION.single,
      },
    ]
  return MINI_TIMING.pairs.map(([a, b, u], group) => ({
    group,
    at: t * u,
    types: [a, b],
    fraction: MINI_HP_FRACTION.pairs[group],
  }))
}

export function createMiniRun(g, previous) {
  const schedule = miniSchedule(g)
  const keep = previous && previous.stage === g.stage
  return {
    stage: g.stage,
    schedule,
    cleared: keep ? Math.min(previous.cleared || 0, schedule.length) : 0,
    warned: schedule.map((_, i) => !!(keep && previous.warned?.[i])),
    warnAt: schedule.map((_, i) => (keep ? previous.warnAt?.[i] ?? -Infinity : -Infinity)),
    dropT: keep ? previous.dropT ?? MINI_DROP_INTERVAL : MINI_DROP_INTERVAL,
  }
}

export function miniAlive(g) {
  return !!g.actors?.some((a) => a.mini && a.hp > 0)
}

export function miniBossReference(g) {
  const ref =
    BOSSES[g.stage].hp *
    0.22 *
    MINI_ENDURANCE[g.stage] *
    (g.team.length === 2 ? 1.63 : 1) *
    [0.75, 1, 1.3][g.opts.difficulty]
  return ref
}

export function miniHp(g, entry) {
  return Math.max(120, Math.round(miniBossReference(g) * entry.fraction))
}

export function miniDropKind(type) {
  return ['power', 'flux', 'repair'][(type - 9) % 3]
}

export function miniColour(type) {
  return [0xff5a36, 0xffa22e, 0xff3f9a, 0xffb347, 0xb56cff, 0x5ad8ff][type - 9] || 0xff5a36
}

function spawnMini(g, entry, type, i, count, hp) {
  const pair = count > 1
  const baseX = pair ? (i === 0 ? -3.25 : 3.25) : 0
  const baseY = pair ? (i === 0 ? 0.35 : -0.35) : 0
  const a = g.uidFor({
    mini: true,
    miniType: type,
    miniGroup: entry.group,
    miniIndex: i,
    // 4 is intentionally outside the regular enemy kind range (0-3) so the
    // normal drone wreck pool does not replay it as a tiny regular enemy.
    kind: 4,
    name: MINI_NAMES[type],
    skill: MINI_SKILLS[type],
    x: baseX,
    y: baseY,
    z: 100,
    t: 0,
    hp,
    max: hp,
    r: 1.68,
    fire: 1.3 + i * 0.45,
    seed: g.stage * 0.83 + type * 0.41 + i,
    volley: 0,
    miniAtk: 0,
    miniAng: 0,
    phase: i * Math.PI,
    baseX,
    baseY,
    hoverZ: [38, 42, 37, 40, 36, 39][type - 9] + i * 2,
    bank: 0,
    rage: false,
    miniSkillT: 0,
    miniSkillName: MINI_SKILLS[type],
    bountyBase: (pair ? 900 : 1500) + g.stage * 200 + (type - 9) * 50,
  })
  g.actors.push(a)
  g.event('mini', a)
  return a
}

export function spawnMiniGroup(g, entry) {
  const list = entry.types.map((type) => spawnMini(
    g,
    entry,
    type,
    entry.types.indexOf(type),
    entry.types.length,
    miniHp(g, entry),
  ))
  g.event('miniGroup', { stage: g.stage, group: entry.group, count: list.length, ids: list.map((a) => a.id) })
  return list
}

// Called once per play step before the boss / wave gates. The group advances
// only after the previous group is dead, so a retry or a long freeze cannot
// spawn two encounters at once. Cleared progress lives in miniRun, which is
// deliberately not part of rally/checkpoint snapshots.
export function updateMiniSchedule(g) {
  const run = g.miniRun
  if (!run || !run.schedule?.length) return
  if (g.boss || miniAlive(g)) return
  const entry = run.schedule[run.cleared]
  if (!entry) return
  if (run.warned[entry.group] && g.timer < entry.at - MINI_WARN_LEAD) {
    run.warned[entry.group] = false
    run.warnAt[entry.group] = -Infinity
  }
  if (!run.warned[entry.group]) {
    if (g.timer >= entry.at - MINI_WARN_LEAD) {
      run.warned[entry.group] = true
      run.warnAt[entry.group] = g.timer
      g.event('miniWarn', {
        stage: g.stage,
        group: entry.group,
        at: entry.at,
        miniTypes: entry.types,
        names: entry.types.map((t) => MINI_NAMES[t]),
        text: entry.types.map((t) => MINI_NAMES[t]).join(' / '),
      })
    }
  }
  if (g.timer >= Math.max(entry.at, (run.warnAt?.[entry.group] ?? -Infinity) + MINI_WARN_LEAD)) spawnMiniGroup(g, entry)
}

export function driveMini(g, a, dt) {
  const type = a.miniType,
    t = a.t,
    enter = clamp(t / 1.7, 0, 1),
    e = enter * enter * (3 - 2 * enter),
    hover = a.hoverZ ?? 40
  // Blend the whole orbit, avoiding a one-frame depth snap at the handoff.
  const pz = a.z
  a.z = lerp(100, hover + Math.sin((t + a.seed) * 0.83) * 2.3, e)
  const q = t + a.seed
  let x = a.baseX ?? 0,
    y = a.baseY ?? 0
  if (type === 9) {
    x += Math.sin(q * 1.14) * 1.25
    y += Math.sin(q * 0.81) * 0.85
  } else if (type === 10) {
    x += Math.sin(q * 0.8) * 1.6
    y += Math.cos(q * 1.1) * 1.05
  } else if (type === 11) {
    x += Math.sin(q * 1.3 + a.phase) * 2.7
    y += Math.sin(q * 0.72) * 1.2
  } else if (type === 12) {
    x += Math.cos(q * 0.95) * 1.5
    y += Math.sin(q * 1.5) * 1.25
  } else if (type === 13) {
    x += Math.cos(q * 0.7) * 2
    y += Math.sin(q * 0.7) * 0.95
  } else {
    x += Math.sin(q * 0.9 + Math.PI) * 1.9
    y += Math.cos(q * 1.2) * 1.05
  }
  const px = a.x
  a.x = lerp(a.baseX ?? 0, clamp(x, -6.6, 6.6), e)
  a.y = lerp(a.baseY ?? 0, clamp(y, -3.15, 3.15), e)
  a.vx = clamp((a.x - px) / Math.max(dt, 0.001), -12, 12)
  a.vz = (a.z - pz) / Math.max(dt, 0.001)
  a.bank = Math.sin(q * 1.4) * 0.28
  a.miniSkillT = Math.max(0, (a.miniSkillT || 0) - dt)
}

function addBeam(g, a, x, y, t, r, life = 0.54, sweep = 0) {
  if (g.beams.length > 18) return
  g.beams.push(
    g.uidFor({
      type: 5,
      x: clamp(x, -7.78, 7.78),
      y: clamp(y, -3.72, 3.72),
      t,
      total: t,
      life,
      r,
      angle: 0,
      sweep,
      offset: 0,
      origin: [a.x, a.y, a.z],
      minor: true,
      source: a.id,
    }),
  )
}

function addBombZone(g, a, x, y, t, r = 1.12) {
  if (g.beams.length > 18) return
  g.beams.push(
    g.uidFor({
      type: 6,
      x: clamp(x, -7.4, 7.4),
      y: clamp(y, -3.5, 3.5),
      t,
      total: t,
      life: 0.28,
      r,
      angle: 0,
      sweep: 0,
      offset: 0,
      origin: [a.x, a.y, a.z],
      minor: true,
      source: a.id,
    }),
  )
}

// The six attacks live in the impact plane at the pilot's depth. Shots still
// travel along 3D z from the mini's current z (g.shoot), and beams/bomb zones
// use the shared 3D hazard geometry from encounters.js. The old 3 -> 2 beat
// threshold at 50% HP is preserved as an attack-frequency increase.
export function miniAttack(g, a) {
  const type = a.miniType,
    s = g.stage,
    living = g.team.filter((p) => p.hp > 0)
  if (!living.length) return
  const p = living[a.volley % living.length] || living[0],
    x = p.x,
    y = p.y,
    speed = (16.5 + s * 1.05) * (g.opts.difficulty === 0 ? 0.82 : 1) * (a.rage ? 1.1 : 1),
    beat = a.rage ? 2 : 3,
    v = a.volley++
  const aim = (dx = 0, dy = 0, kind = 0, f = 1) =>
    g.shoot(a, clamp(x + dx, -7.7, 7.7), clamp(y + dy, -3.65, 3.65), speed * f, kind)
  const skill = (a.miniAtk = (a.miniAtk || 0) + 1) % beat === 0
  a.miniSkillT = 1
  a.miniSkillName = MINI_SKILLS[type]

  if (type === 9) {
    // COORDINATE / LATTICE: aimed core plus an orthogonal 3 x 2 lattice.
    aim(-0.75, 0, 0, 0.94)
    aim(0, 0, 0, 1)
    aim(0.75, 0, 0, 0.94)
    if (skill)
      for (const dx of [-2.4, 0, 2.4]) for (const dy of [-1.35, 1.35]) aim(dx, dy, 1, 0.86)
  } else if (type === 10) {
    // TOPOLOGY TURRET / FAN + LANCE: five-shot fan alternating x/y axes,
    // widening on the beat, with a delayed sweeping lance every second beat.
    for (let j = -2; j <= 2; j++) {
      const off = j * 0.62
      if (v % 2) aim(off, 0, 2, 0.92 + 0.04 * j)
      else aim(0, off, 2, 0.92 + 0.04 * j)
    }
    if (skill) for (let j = -3; j <= 3; j++) aim(j * 0.48, 0, 1, 0.78)
    if (a.miniAtk % (beat * 2) === 0) addBeam(g, a, x, y, 1.2, 0.76)
  } else if (type === 11) {
    // MOBIUS HUNTER / RING BARRAGE: two fast arcs plus a rotating ring at the
    // pilot's depth with an aimed pair through the centre.
    aim(-0.95, 0, 0, 1.28)
    aim(0.95, 0, 0, 1.28)
    if (skill) {
      const r0 = v * 0.21
      for (let j = 0; j < 12; j++) {
        const ang = (j * Math.PI * 2) / 12 + r0
        aim(Math.cos(ang) * 2.55, Math.sin(ang) * 1.72, 2, 0.82)
      }
      aim(-0.45, 0, 1, 1.5)
      aim(0.45, 0, 1, 1.5)
    }
  } else if (type === 12) {
    // AXIS CORE / BOMB ARRAY: aimed leads plus three delayed blast zones
    // around the pilot's current lane.
    aim(-0.7, 0, 0, 1.02)
    aim(0.7, 0, 0, 1.02)
    if (skill) {
      for (let j = -1; j <= 1; j++)
        addBombZone(g, a, x + j * 1.7, y + (j === 0 ? 0.85 : -0.45), 1.32 + 0.17 * Math.abs(j))
      aim(0, 0, 1, 1.18)
    }
  } else if (type === 13) {
    // RECURSIVE / TWIN SPIRAL: two rotating arms, two radii, with aimed leads.
    aim(-0.5, 0, 0, 1.06)
    aim(0.5, 0, 0, 1.06)
    if (skill) {
      a.miniAng = (a.miniAng || 0) + 0.52
      for (let arm = 0; arm < 2; arm++)
        for (let ring = 0; ring < 2; ring++) {
          const ang = a.miniAng + arm * Math.PI + ring * 0.2
          aim(Math.cos(ang) * (1.2 + ring * 1.25), Math.sin(ang) * (0.8 + ring * 0.85), 2, 0.9 + ring * 0.05)
        }
    }
  } else {
    // MIRROR DEFLECTION / MIRROR FAN: paired fans mirrored across the pilot,
    // plus two mirrored lances every second beat.
    for (let m = 0; m < 3; m++) {
      aim(-0.9 - m * 0.5, -0.35 + m * 0.35, 0, 0.9)
      aim(0.9 + m * 0.5, 0.35 - m * 0.35, 0, 0.9)
    }
    if (skill) {
      for (let m = 0; m < 3; m++) {
        aim(-2.2 + m * 0.55, -0.9 + m * 0.45, 1, 0.84)
        aim(2.2 - m * 0.55, 0.9 - m * 0.45, 1, 0.84)
      }
      if (a.miniAtk % (beat * 2) === 0) {
        addBeam(g, a, x - 1.5, y, 1.25, 0.64)
        addBeam(g, a, x + 1.5, y, 1.25, 0.64)
      }
    }
  }
  a.fire =
    (1.85 - s * 0.05 + (type - 9) * 0.03) * (a.rage ? 0.78 : 1) * [1.12, 1, 0.9][g.opts.difficulty]
}
