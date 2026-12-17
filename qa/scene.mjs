import assert from 'node:assert/strict'
import { createSceneState, resetScene, sceneAllowed, stepScene } from '../src/scenes.js'

function game(stage = 0, extra = {}) {
  return {
    stage,
    phase: 'run',
    opts: {},
    orbit: false,
    boss: null,
    beyond: false,
    entry: 0,
    timer: 0,
    spawnTime: 420,
    lesson: null,
    sceneCue: null,
    ...extra,
  }
}
function cue(g, kind, seq, group = 0, stage = g.stage) {
  g.sceneCue = { kind, stage, at: g.timer, group, seq, miniTypes: [] }
}
function tick(state, g, n, dt = 1 / 60, settings = { quality: 2 }, progress = 0) {
  let pose
  for (let i = 0; i < n; i++)
    pose = stepScene(state, {
      game: g,
      menu: false,
      stage: g.stage,
      dt,
      settings,
      progress,
    })
  return pose
}

// Scene cues never fire in practice/range/orbit or around boss, rift and
// beyond phases; they also do not fire while the menu is showing.
{
  const base = game()
  assert.equal(sceneAllowed(base), true)
  for (const extra of [
    { orbit: true },
    { phase: 'rift' },
    { phase: 'exit' },
    { phase: 'clear' },
    { boss: { hp: 1 } },
    { beyond: true },
    { entry: 1 },
    { opts: { practice: true } },
    { opts: { range: true } },
    { opts: { training: true } },
    { lesson: {} },
  ])
    assert.equal(sceneAllowed(game(0, extra)), false, 'suppressed for ' + JSON.stringify(extra))
  assert.equal(sceneAllowed(null), false)
}

// A warning starts one bank/side-slip, creates one background crash and
// does not retrigger while the same sequence number is visible every frame.
{
  const state = createSceneState(),
    g = game()
  cue(g, 'miniWarn', 1)
  let pose = stepScene(state, { game: g, stage: 0, dt: 1 / 60, settings: { quality: 2 }, progress: 0.1 })
  assert.equal(pose.active, true)
  assert.ok(pose.crash, 'warning starts a background ship')
  let peak = 0,
    hits = 0
  for (let i = 0; i < 70; i++) {
    pose = stepScene(state, { game: g, stage: 0, dt: 1 / 60, settings: { quality: 2 }, progress: 0.1 })
    peak = Math.max(peak, Math.abs(pose.tilt), Math.abs(pose.slide))
    hits += pose.events.filter((e) => e === 'crashHit').length
  }
  assert.ok(peak > 0.1, 'the scenery visibly banks')
  // The crash is still falling after the warning cue ends.
  assert.ok(pose.crash || state.crash, 'crash outlives the warning cue')
  assert.ok(hits <= 1, 'the crash impact fires at most once')
  const settled = tick(state, g, 160, 1 / 60, { quality: 2 }, 0.1)
  assert.ok(Math.abs(settled.tilt) < 0.02 && Math.abs(settled.slide) < 0.02, 'scenery settles level')
  assert.equal(settled.active, false, 'warning performance ends')
}

// Replaying the same sequence number is idempotent, and each cleared group
// contributes a one-time step to the stage-1 energy track wear.
{
  const state = createSceneState(),
    g = game()
  cue(g, 'miniClear', 1, 0)
  tick(state, g, 2, 1 / 60, { quality: 2 }, 0.5)
  const once = state.decay
  assert.ok(once > 0, 'clear marks the track as more broken')
  tick(state, g, 240, 1 / 60, { quality: 2 }, 0.5)
  assert.equal(state.decay, once, 'same cue is not counted twice')
  cue(g, 'miniClear', 2, 1)
  tick(state, g, 2, 1 / 60, { quality: 2 }, 0.5)
  assert.ok(state.decay > once, 'a second cleared group wears the track further')
  assert.ok(state.decay <= 1)
  const wear = tick(state, g, 1, 1 / 60, { quality: 2 }, 0.5).wear
  assert.ok(wear > 0 && wear <= 1, 'stage 1 wear is bounded')
  // Stage 2's solid deck has no energy-track wear.
  const g2 = game(1)
  cue(g2, 'miniClear', 1, 0)
  const state2 = createSceneState()
  assert.equal(tick(state2, g2, 30, 1 / 60, { quality: 2 }, 0.5).wear, 0)
}

// A cue that arrives while suppressed is consumed, not replayed after the
// boss/entry/rift clears.
{
  const state = createSceneState(),
    g = game(0, { boss: { hp: 2 } })
  cue(g, 'miniWarn', 3)
  let pose = tick(state, g, 20)
  assert.equal(pose.active, false)
  assert.equal(pose.crash, null)
  g.boss = null
  pose = tick(state, g, 20)
  assert.equal(pose.active, false, 'suppressed cue never fires later')
}

// Calm mode removes motion; the lowest quality halves the bank amplitude.
{
  const run = (settings) => {
    const state = createSceneState(),
      g = game()
    cue(g, 'miniGroup', 1)
    let peak = 0
    for (let i = 0; i < 80; i++) {
      const p = stepScene(state, { game: g, stage: 0, dt: 1 / 60, settings, progress: 0.2 })
      peak = Math.max(peak, Math.abs(p.tilt))
    }
    return peak
  }
  const full = run({ quality: 2 })
  const low = run({ quality: 0 })
  assert.ok(full > 0.1)
  assert.equal(run({ quality: 2, calm: true }), 0)
  assert.ok(low > 0 && low < full, 'low quality scales the performance down')
}

// Menu and round boundaries clear the persisted performance state.
{
  const state = createSceneState(),
    g = game()
  cue(g, 'miniClear', 1, 0)
  tick(state, g, 10)
  assert.ok(state.decay > 0)
  stepScene(state, { menu: true, game: g, stage: 0, dt: 0.1 })
  assert.equal(state.decay, 0)
  assert.equal(state.active, false)
  assert.equal(state.crash, null)
  // A fresh sequence after reset is accepted.
  const fresh = game(0, { sceneCue: { kind: 'miniWarn', stage: 0, group: 0, seq: 1 } })
  assert.equal(
    stepScene(state, { game: fresh, stage: 0, dt: 1 / 60, settings: { quality: 2 } }).active,
    true,
  )
  resetScene(state)
  assert.equal(state.seen, -1)
  assert.equal(state.turn, 0)
}

console.log('PASS scenery cue state machine')
