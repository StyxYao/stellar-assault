// Lightweight scenery performance for mid-stage mini bosses. This module is
// deliberately free of THREE and simulation state so the timing can be checked
// by Node QA. world.js turns the returned pose into scenery transforms.
const clamp = (x) => Math.max(0, Math.min(1, x)),
  smooth = (x) => {
    x = clamp(x)
    return x * x * (3 - 2 * x)
  }
// beats: 1 is one bank/side-slip, 2 is a left-right pair. Both return to zero.
const SPEC = {
  miniWarn: { duration: 2.25, beats: 1, amp: 1 },
  mini: { duration: 2.5, beats: 2, amp: 1.08 },
  miniGroup: { duration: 2.5, beats: 2, amp: 1.08 },
  miniRage: { duration: 0.9, beats: 1, amp: 0.35 },
  miniDown: { duration: 1.55, beats: 1, amp: 0.8 },
  miniClear: { duration: 3, beats: 1, amp: 1 },
}
const CRASH_HIT = 0.62
const CRASH_LIFE = 3.9
const CLEAR_DECAY = 0.3

export function createSceneState() {
  const state = {
    seen: -1,
    stage: -1,
    kind: '',
    age: 0,
    duration: 0,
    beats: 1,
    amp: 0,
    direction: 1,
    active: false,
    turn: 0,
    slide: 0,
    decay: 0,
    clearGroups: [],
    crash: null,
  }
  return state
}
function resetEffects(state) {
  state.stage = -1
  state.kind = ''
  state.age = 0
  state.duration = 0
  state.beats = 1
  state.amp = 0
  state.direction = 1
  state.active = false
  state.turn = 0
  state.slide = 0
  state.decay = 0
  state.clearGroups = []
  state.crash = null
}
export function resetScene(state, keepSeen = false) {
  const seen = state.seen
  resetEffects(state)
  state.seen = keepSeen ? seen : -1
}
// Scene cues are only meaningful in the campaign style flight body. Bosses,
// entrances, rifts, beyond, orbit and practice/range all suppress them.
export function sceneAllowed(game) {
  return (
    !!game &&
    !game.orbit &&
    game.phase === 'run' &&
    !game.boss &&
    !game.beyond &&
    !game.entry &&
    (!game.opts?.practice || game.drill>=0) &&
    !game.opts?.range &&
    !game.opts?.training &&
    !game.lesson &&
    game.stage >= 0 &&
    game.stage <= 4
  )
}
function playCue(state, cue, events) {
  const spec = SPEC[cue.kind]
  state.kind = cue.kind
  state.age = 0
  state.duration = spec.duration
  state.beats = spec.beats
  state.amp = spec.amp
  state.direction = ((cue.stage | 0) + (cue.group | 0)) % 2 ? -1 : 1
  state.active = true
  if (cue.kind === 'miniWarn' || cue.kind === 'mini' || cue.kind === 'miniGroup') {
    const key = (cue.stage | 0) + ':' + (cue.group | 0)
    if (!state.crash || state.crash.key !== key)
      state.crash = {
        key,
        age: 0,
        life: CRASH_LIFE,
        side: -state.direction,
        hit: false,
        stage: cue.stage | 0,
      }
  }
  if (cue.kind === 'miniClear') {
    const key = (cue.stage | 0) + ':' + (cue.group | 0)
    if (!state.clearGroups.includes(key)) {
      state.clearGroups.push(key)
      if (state.clearGroups.length > 16) state.clearGroups.shift()
      state.decay = Math.min(1, state.decay + CLEAR_DECAY)
    }
    events.push('clearSpark')
  }
}
function idle(wear = 0, events = []) {
  return {
    allowed: false,
    active: false,
    kind: '',
    age: 0,
    duration: 0,
    direction: 1,
    tilt: 0,
    slide: 0,
    wear,
    crash: null,
    events,
  }
}
export function stepScene(state, input = {}) {
  const { game, menu = false, stage = 0, dt = 0, settings = {}, progress = 0 } = input
  const events = []
  if (menu || !game) {
    if (
      state.seen !== -1 ||
      state.stage !== -1 ||
      state.active ||
      state.kind ||
      state.decay ||
      state.crash ||
      state.turn ||
      state.slide
    )
      resetScene(state)
    return idle(0)
  }
  if (state.stage !== stage) {
    const seen = state.seen
    resetEffects(state)
    state.seen = seen
    state.stage = stage
  }
  const allowed = sceneAllowed(game)
  const cue = game.sceneCue
  if (cue && cue.seq !== state.seen) {
    state.seen = cue.seq
    if (allowed && cue.stage === stage && SPEC[cue.kind]) playCue(state, cue, events)
  }
  if (!allowed) {
    state.active = false
    state.turn = state.slide = 0
    state.crash = null
    return idle(0, events)
  }
  if (state.active) {
    state.age += dt
    if (state.age >= state.duration) {
      state.age = state.duration
      state.active = false
    }
  }
  const quality = settings.quality ?? 2
  const motion = settings.calm ? 0 : quality === 0 ? 0.55 : 1
  let turn = 0
  if (state.active) {
    const u = clamp(state.age / state.duration),
      wave = Math.sin(Math.PI * u) * Math.sin(Math.PI * state.beats * u)
    turn = wave * state.amp * motion * state.direction
  }
  // A short exponential tail keeps the transition readable when cues overlap
  // and always settles back to level after the performance ends.
  const k = 1 - Math.exp(-dt * (state.active ? 10 : 7))
  state.turn += (turn - state.turn) * k
  state.slide += (-turn - state.slide) * k

  let crash = null
  if (state.crash) {
    const c = state.crash
    c.age += dt
    if (c.age >= c.life) state.crash = null
    else {
      const pre = Math.min(c.age, CRASH_HIT) / CRASH_HIT,
        fall = clamp((c.age - CRASH_HIT) / (c.life - CRASH_HIT))
      if (!c.hit && c.age >= CRASH_HIT) {
        c.hit = true
        events.push('crashHit')
      }
      crash = {
        age: c.age,
        life: c.life,
        u: c.age / c.life,
        side: c.side,
        stage: c.stage,
        hit: c.hit,
        flash: c.hit ? Math.max(0, 1 - (c.age - CRASH_HIT) / 0.45) : 0,
        x: c.side * (24 + 3 * pre + 12 * fall),
        y: 14.5 - 1.5 * pre - 27 * fall * fall,
        z: -86 + 12 * pre + 16 * fall,
      }
    }
  }
  const wear = stage === 0 ? smooth(clamp(progress)) * 0.55 + state.decay : 0
  return {
    allowed: true,
    active: state.active,
    kind: state.kind,
    age: state.age,
    duration: state.duration,
    direction: state.direction,
    tilt: state.turn,
    slide: state.slide,
    wear: clamp(wear),
    crash,
    events,
  }
}
