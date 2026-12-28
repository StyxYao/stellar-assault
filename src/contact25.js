import { introLength } from './ops.js'
import { synth } from './audio.js'

// Simulation time drives both the network audience and the local insert.
// Leave the real-time camera running underneath, even on a decode failure.
let film,
  key = '',
  last = -1,
  failed = false,
  pending = false

function close() {
  if (!film) return
  film.pause()
  film.removeAttribute('src')
  film.load()
  film.remove()
  film = null
  pending = false
}

export function syncContact25(g, state, settings, audio, at) {
  const iris = g?.phase === 'rift' && !g.merging && g.warp >= 2.25 && g.warp < 6.25
  const mode = iris ? 'iris' : g?.entry ? 'entry' : g?.shift25 ? 'shift25' : g?.cross25 ? 'cross25' : ''
  if (!mode || !['play', 'pause'].includes(state)) {
    close()
    key = ''
    return
  }
  const id = g.stage + mode
  const age = iris
    ? g.warp - 2.25
    : (mode === 'entry' ? introLength : mode === 'shift25' ? 2.8 : 4.5) - g[mode]
  if (id !== key || age < last - 0.4) {
    close()
    key = id
    failed = false
    last = -1
  }
  if (state === 'pause' || document.hidden) {
    film?.pause()
    return
  }
  // mark belongs to the shot. at belongs to AudioContext and may be hundreds
  // of seconds later. Leave it undefined for synth's live currentTime default.
  const cue = (mark, name, x, gain) => {
    if (last < mark && age >= mark && age < mark + 0.24)
      synth(audio, name, { x, stage: g.stage, dir: x > 0 ? -1 : 1 }, settings.sound * gain, at)
  }
  if (iris) {
    cue(0.05, 'pass', -3, 0.75)
    cue(1.86, 'roll', 4, 0.82)
    cue(2.93, 'pulse', 0, 0.84)
  } else if (mode === 'entry') {
    cue(1.29, 'roll', -6, 0.94)
    cue(3.35, 'flank', 6, 1.15)
    cue(1.39, 'hullLock', -2, 0.93)
    cue(4.14, 'shieldBreak', 0, 0.8)
    cue(4.69, 'hullLock', 1, 0.98)
    cue(6.46, 'dash', 0, 0.72)
  } else if (mode === 'shift25') {
    cue(0.09, 'pulse', 1, 0.86)
    cue(1.03, 'break', 0, 0.78)
    cue(1.28, 'hullLock', 0, 1.15)
    cue(2.32, 'roll', 5, 0.68)
  } else {
    cue(0.24, 'roll', -5, 0.62)
    cue(3.76, 'roll', 5, 0.58)
    if (g.stage === 0) {
      cue(1.26, 'podTap', 2, 1)
      cue(2.11, 'podTap', 0, 0.94)
    } else if (g.stage === 1) {
      cue(1.56, 'crack', -5, 0.85)
      cue(2.8, 'crack', 5, 0.93)
    } else if (g.stage === 2) {
      cue(0.79, 'flank', -4, 0.78)
      cue(1.2, 'flank', 4, 0.76)
    } else if (g.stage === 3) {
      cue(1.77, 'pass', -4, 0.88)
      cue(2.33, 'pass', 3, 0.88)
    } else {
      for (let j = 0; j < 4; j++) cue(0.5 + j * 0.885, 'pendulum', 0, 0.92)
    }
  }
  last = Math.max(age, last)
  if (
    (!iris && mode !== 'entry') ||
    (!iris && age >= 3.5) ||
    failed ||
    settings.calm ||
    !settings.quality ||
    innerWidth < innerHeight
  )
    return close()
  if (!film) {
    const src = iris ? ASSETS.irisFilm27 : ASSETS['contact' + g.stage]
    if (!src || age > 1) return
    const v = document.createElement('video')
    v.id = iris ? 'irisFilm27' : 'contact25'
    v.muted = v.playsInline = true
    v.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:0'
    v.onerror = () => {
      if (film === v) failed = true
    }
    document.querySelector('#hud').before(v)
    film = v
    v.src = src
  }
  const v = film
  if (v.paused && !pending && !v.ended) {
    pending = true
    v.play()
      .catch((e) => {
        if (film === v && e.name !== 'AbortError') failed = true
      })
      .finally(() => {
        if (film === v) pending = false
      })
  }
  if (!v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - age) > 0.24) v.currentTime = age
  v.style.opacity =
    v.readyState < 2 ? 0 : Math.max(0, Math.min(1, age / 0.19, ((iris ? 4 : 3.5) - age) / 0.32))
}
