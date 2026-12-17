import assert from 'node:assert/strict'
import { Flight, targets } from '../src/sim.js'
import { MINI_NAMES, MINI_SKILLS, MINI_TYPES, MINI_WARN_LEAD, miniAttack, miniSchedule } from '../src/miniboss.js'

function campaign(stage, code = 0, notify = () => {}) {
  const g = new Flight({ codes: [code], stage }, notify)
  g.entry = 0
  g.lesson = null
  g.phase = 'run'
  g.nextWave = Infinity
  return g
}
function trigger(g) {
  const entry = g.miniRun.schedule[g.miniRun.cleared]
  assert.ok(entry, 'a scheduled mini group must exist')
  g.timer = entry.at - MINI_WARN_LEAD
  g.step(1 / 60, [])
  g.timer = entry.at
  g.step(1 / 60, [])
  return g.actors.filter((a) => a.mini && a.hp > 0)
}
function killGroup(g) {
  for (const a of g.actors.filter((a) => a.mini && a.hp > 0)) g.hit(a, a.max * 3)
}
function signature(g, a) {
  const p = g.team[0]
  p.x = p.y = 0
  let out = []
  for (let i = 0; i < 6; i++) {
    g.shots = []
    g.beams = []
    miniAttack(g, a)
    out.push(
      g.shots
        .filter((s) => s.hostile)
        .map((s) => [s.kind, Math.round(s.vx), Math.round(s.vy)])
        .sort((l, r) => l.join(',').localeCompare(r.join(',')))
        .map((s) => s.join(':'))
        .join(';'),
    )
    out.push(g.beams.map((b) => b.type + ':' + b.x.toFixed(1) + ':' + b.y.toFixed(1)).sort().join(';'))
  }
  return out.join('|')
}

// D1: the exact 2D six mini names and skills are preserved.
assert.deepEqual(MINI_TYPES, [9, 10, 11, 12, 13, 14])
assert.deepEqual(
  MINI_TYPES.map((t) => MINI_NAMES[t]),
  ['COORDINATE', 'TOPOLOGY TURRET', 'MOBIUS HUNTER', 'AXIS CORE', 'RECURSIVE', 'MIRROR DEFLECTION'],
)
assert.deepEqual(
  MINI_TYPES.map((t) => MINI_SKILLS[t]),
  ['LATTICE', 'FAN + LANCE', 'RING BARRAGE', 'BOMB ARRAY', 'TWIN SPIRAL', 'MIRROR FAN'],
)

// D1: stages 1-4 each schedule one mini at the same half-way fraction;
// stage 5 schedules the three original pairs at .55 / .70 / .85 of the 3D clock.
for (let stage = 0; stage < 4; stage++) {
  const g = campaign(stage),
    s = miniSchedule(g)
  assert.equal(s.length, 1, 'one mini stage ' + (stage + 1))
  assert.deepEqual(s[0].types, [9 + stage])
  assert.ok(Math.abs(s[0].at / g.spawnTime - 0.5) < 1e-9, 'stage ' + (stage + 1) + ' uses half spawnTime')
  assert.ok(s[0].at > (g.spawnTime * 2) / 6 && s[0].at < g.spawnTime - 9, 'mini lands in the stage body')
}
{
  const g = campaign(4),
    s = miniSchedule(g)
  assert.equal(s.length, 3)
  assert.deepEqual(
    s.map((e) => e.types),
    [
      [9, 10],
      [11, 12],
      [13, 14],
    ],
  )
  assert.deepEqual(
    s.map((e) => +(e.at / g.spawnTime).toFixed(2)),
    [0.55, 0.7, 0.85],
  )
}

// D1: campaign-only mode boundary. Rush, range, practice, lesson and orbit
// must never create a mini encounter.
for (const opts of [{ mode: 1 }, { practice: true }, { range: true }, { training: true }]) {
  const g = new Flight({ stage: 0, codes: [0], ...opts })
  g.entry = 0
  g.nextWave = Infinity
  assert.equal(g.miniRun.schedule.length, 0, 'no mini schedule in ' + JSON.stringify(opts))
  g.timer = Number.isFinite(g.spawnTime) ? g.spawnTime * 0.5 : 200
  g.step(1 / 60, [])
  assert.equal(g.actors.filter((a) => a.mini).length, 0, 'no mini spawned in ' + JSON.stringify(opts))
  assert.equal(miniSchedule(g).length, 0)
}
{
  const g = new Flight({ stage: 0, codes: [0], orbit: true })
  assert.equal(g.miniRun.schedule.length, 0, 'orbit mode has no mini schedule')
  assert.equal(g.actors.filter((a) => a.mini).length, 0)
}

// D1: warning comes before the mini, the entity is a dedicated mini layer
// (no typeId), and its name/skill live on the actor for HUD/scene hooks.
{
  const events = []
  const g = campaign(0, 0, (k, o) => events.push([k, o]))
  const at = g.miniRun.schedule[0].at
  g.timer = at - MINI_WARN_LEAD
  g.step(1 / 60, [])
  assert.ok(events.some(([k]) => k === 'miniWarn'))
  assert.equal(g.actors.filter((a) => a.mini).length, 0, 'warning is not the spawn')
  g.timer = at
  g.step(1 / 60, [])
  const a = g.actors.find((x) => x.mini && x.hp > 0)
  assert.ok(a, 'mini spawns at its scheduled time')
  assert.equal(a.miniType, 9)
  assert.equal(a.name, 'COORDINATE')
  assert.equal(a.skill, 'LATTICE')
  assert.equal(a.typeId, undefined, 'D1 must not reuse stage-5 regular typeId')
  assert.equal(a.big, undefined, 'mini is not a full boss')
  const wi = events.findIndex(([k]) => k === 'miniWarn'),
    mi = events.findIndex(([k, o]) => k === 'mini' && o.id === a.id)
  assert.ok(wi >= 0 && mi > wi, 'miniWarn event precedes mini event')
  assert.ok(a.z <= 100 && a.hp > 0 && a.hp === a.max)
}

// D1: a live mini owns the encounter slot. No later wave or boss may spawn
// while it lives; direct spawnBoss() also refuses; clearing restores the boss.
{
  const g = campaign(0),
    waveBefore = g.wave
  trigger(g)
  const a = g.actors.find((x) => x.mini && x.hp > 0)
  assert.ok(a)
  g.timer = g.spawnTime + 0.2
  g.nextWave = g.timer - 0.01
  g.step(1 / 60, [])
  assert.equal(g.wave, waveBefore, 'wave blocked while mini alive')
  assert.equal(g.boss, null, 'boss blocked while mini alive')
  g.spawnBoss()
  assert.equal(g.boss, null, 'direct spawnBoss refuses while mini alive')
  assert.ok(g.actors.some((x) => x.mini && x.hp > 0) && !g.boss, 'never coexist with boss')
  killGroup(g)
  assert.equal(g.miniRun.cleared, 1)
  g.step(1 / 60, [])
  assert.ok(g.boss, 'boss resumes after the mini group is cleared')
  assert.equal(g.actors.filter((x) => x.mini && x.hp > 0).length, 0)
}

// D1: every campaign chapter spawns the expected mini layer and every mini is
// killable through the shared hit pipeline; stage 5 yields all six types in order.
{
  const spawned = new Set()
  for (let stage = 0; stage < 4; stage++) {
    const g = campaign(stage)
    const minis = trigger(g)
    assert.deepEqual(
      minis.map((a) => a.miniType),
      [9 + stage],
      'stage ' + (stage + 1) + ' mini type',
    )
    for (const a of minis) {
      spawned.add(a.miniType)
      assert.equal(a.hp, a.max)
    }
    killGroup(g)
    assert.equal(g.miniRun.cleared, 1)
    assert.equal(g.actors.filter((a) => a.mini && a.hp > 0).length, 0)
  }
  const g = campaign(4)
  const sigs = new Map()
  for (let group = 0; group < 3; group++) {
    const minis = trigger(g)
    assert.deepEqual(
      minis.map((a) => a.miniType).sort((a, b) => a - b),
      g.miniRun.schedule[group].types,
      'stage 5 pair ' + group,
    )
    for (const a of minis) {
      spawned.add(a.miniType)
      sigs.set(a.miniType, signature(g, a))
    }
    killGroup(g)
    assert.equal(g.miniRun.cleared, group + 1)
  }
  assert.deepEqual([...spawned].sort((a, b) => a - b), MINI_TYPES)
  // Each mini has at least one distinct 3D volley signature.
  assert.equal(sigs.size, 6)
  assert.equal(new Set(sigs.values()).size, 6, 'six distinguishable attack patterns')
}

// D1: retry paths keep cleared progress and never duplicate a live group.
{
  const g = campaign(0)
  g.timer = g.miniRun.schedule[0].at - 0.2
  g.saveRally()
  trigger(g)
  killGroup(g)
  assert.equal(g.miniRun.cleared, 1)
  g.phase = 'lost'
  g.retry()
  assert.equal(g.phase, 'run')
  assert.equal(g.miniRun.cleared, 1, 'cleared mini survives a rally retry')
  g.timer = g.miniRun.schedule[0].at
  g.step(1 / 60, [])
  assert.equal(g.actors.filter((a) => a.mini).length, 0, 'cleared mini does not replay on retry')
}
{
  const g = campaign(0)
  g.timer = g.miniRun.schedule[0].at - 0.2
  g.saveRally()
  trigger(g)
  assert.equal(g.actors.filter((a) => a.mini && a.hp > 0).length, 1)
  g.phase = 'lost'
  g.retry()
  assert.equal(g.actors.filter((a) => a.mini).length, 0, 'retry clears the stale live mini')
  assert.equal(g.miniRun.cleared, 0)
  g.timer = g.miniRun.schedule[0].at
  g.step(1 / 60, [])
  assert.equal(g.actors.filter((a) => a.mini && a.hp > 0).length, 1, 'uncleared mini respawns exactly once')
}
{
  const g = campaign(0)
  trigger(g)
  killGroup(g)
  g.rally = null
  g.phase = 'lost'
  g.retry()
  assert.equal(g.miniRun.cleared, 1, 'checkpoint retry keeps mini progress')
  g.timer = g.miniRun.schedule[0].at
  g.step(1 / 60, [])
  assert.equal(g.actors.filter((a) => a.mini).length, 0)
}
{
  const g = campaign(0)
  trigger(g)
  killGroup(g)
  assert.equal(g.miniRun.cleared, 1)
  g.begin(0)
  assert.equal(g.miniRun.cleared, 0, 'a fresh stage begin resets its mini schedule')
}

// D1: mini actors are targetable and damageable by the shared player systems:
// lock/laser, screen bomb, AEGIS Force lane and PHANTOM clone targeting.
{
  const g = campaign(0)
  trigger(g)
  const a = g.actors.find((x) => x.mini && x.hp > 0),
    p = g.team[0]
  a.z = 40
  a.t = 2
  a.fire = 999
  p.x = a.x
  p.y = a.y
  p.level = 5
  p.fire = 0
  assert.ok(targets(g, p).includes(a), 'mini is part of the 3D target list')
  p.weapon = 2
  const before = a.hp
  for (let i = 0; i < 30; i++) {
    p.fire = 0
    g.updatePilot(p, {}, 1 / 60)
  }
  assert.ok(a.hp < before, 'continuous beam hits mini')
  a.hp = a.max
  p.odT = 5
  p.weapon = 2
  p.fire = 0
  g.updatePilot(p, {}, 1 / 60)
  assert.ok(a.hp < a.max, 'OD-boosted fire damage reaches mini')
}
{
  const g = campaign(0)
  trigger(g)
  const a = g.actors.find((x) => x.mini && x.hp > 0),
    p = g.team[0]
  a.z = 40
  const before = a.hp
  p.bombs = 3
  assert.ok(g.useBomb(p))
  assert.ok(a.hp < before, 'screen bomb damages mini')
}
{
  const g = campaign(0, 3)
  trigger(g)
  const a = g.actors.find((x) => x.mini && x.hp > 0),
    p = g.team[0]
  a.z = 40
  const before = a.hp
  p.bombs = 3
  assert.equal(p.type, 1)
  assert.ok(g.useBomb(p), 'AEGIS detaches Force')
  assert.ok(a.hp < before, 'Force lane damages mini')
}
{
  const g = campaign(0, 6)
  trigger(g)
  const a = g.actors.find((x) => x.mini && x.hp > 0),
    p = g.team[0]
  a.z = 30
  a.t = 2
  g.phantomClones(p, 1)
  const c = p.clones[0]
  assert.ok(c)
  assert.equal(g.findCloneTarget(p, c), a, 'clone targets mini')
  c.fire = -1
  g.updateClones(p, 0.3)
  assert.ok(
    g.shots.some((s) => s.clone === c.id && s.target === a),
    'clone fires a homing volley at mini',
  )
}

console.log('PASS D1 mini bosses: schedule, mode gates, events, blocking, six patterns, retry and shared damage')
