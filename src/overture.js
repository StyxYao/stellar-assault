import { edits, detonations, speedCuts } from './edits.js'
import { beats, runtime } from './cinema.js'
import { random } from './production.js'
const sources = new WeakMap()
function air(ctx) {
  if (!sources.has(ctx)) {
    const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
      r = random(123),
      a = b.getChannelData(0)
    for (let j = 0; j < a.length; j++) a[j] = r() * 2 - 1
    sources.set(ctx, b)
  }
  return sources.get(ctx)
}
// Decode one cue at a time. Never retain more than two short PCM cues per live context.
const banks = new WeakMap()
export function prepareCue(ctx, i) {
  if (!banks.has(ctx)) banks.set(ctx, new Map())
  const bank = banks.get(ctx)
  if (!bank.has(i)) {
    if (bank.size >= 2) bank.delete(bank.keys().next().value)
    const bytes = Uint8Array.from(atob(ASSETS['cue' + i].split(',')[1]), (c) => c.charCodeAt(0))
    bank.set(i, ctx.decodeAudioData(bytes.buffer))
  }
  return bank.get(i)
}
// All events share the transport. A skip, a hidden tab or a new reel retires the bus.
export function overture(ctx, i, offset, settings, when = ctx?.currentTime) {
  if (!ctx || offset >= runtime(i) - 0.02 || (!settings.sound && !settings.music)) return () => {}
  const out = ctx.createGain(),
    voices = [],
    music = settings.music * 0.14,
    fx = settings.sound * 0.21,
    len = runtime(i)
  out.gain.setValueAtTime(0.001, when)
  out.gain.linearRampToValueAtTime(0.84, when + 0.09)
  out.gain.setTargetAtTime(0.0001, when + Math.max(0.09, len - offset - 0.43), 0.093)
  out.connect(ctx.destination)
  function voice(at, duration, f, end, gain, attack, pan = 0, noise = 0) {
    const passed = Math.max(0, offset - at)
    if (passed > duration - 0.02 || !gain) return
    const t = when + Math.max(0, at - offset),
      d = duration - passed
    let node = noise ? ctx.createBufferSource() : ctx.createOscillator(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner()
    let pitch = node.frequency
    if (noise) {
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = noise
      pitch = filter.frequency
      node.buffer = air(ctx)
      node.loop = true
      node.connect(filter).connect(g)
    } else node.connect(g)
    pitch.setValueAtTime(f * Math.pow(end / f, passed / duration), t)
    pitch.exponentialRampToValueAtTime(end, t + d)
    p.pan.setValueAtTime(pan, t)
    p.pan.linearRampToValueAtTime(-pan, t + d)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(
      gain * Math.exp((-4 * passed) / duration),
      t + Math.min(d * 0.8, Math.max(0.012, attack - passed)),
    )
    g.gain.exponentialRampToValueAtTime(0.00001, t + d)
    g.connect(p).connect(out)
    node.start(t)
    node.stop(t + d + 0.01)
    voices.push(node)
  }
  let retired = false
  if (music)
    prepareCue(ctx, i)
      .then((buffer) => {
        const start = Math.max(ctx.currentTime, when)
        const position = offset + start - when
        if (retired || position >= Math.min(buffer.duration, len)) return
        const track = ctx.createBufferSource(),
          level = ctx.createGain()
        track.buffer = buffer
        level.gain.value = music * [1.31, 1.05, 1.29, 1.29, 1.36, 1.03, 1.18, 1.29, 1.32, 1.18][i]
        track.connect(level).connect(out)
        track.start(start, position)
        track.stop(start + len - position)
        voices.push(track)
      })
      .catch((e) => console.warn('Cue decode', i, e.message))
  // Motor layers, panned air breaks, and a low impact under each major reveal.
  for (const [j, [at, shot]] of edits[i].entries()) {
    const side = j % 2 ? 0.82 : -0.82
    if (shot === 'listen') continue
    if (['blade', 'under', 'chase'].includes(shot)) {
      const hit = at + (edits[i][j + 1]?.[0] ?? len) * 0.5 - at * 0.5
      voice(hit - 0.31, 0.89, shot === 'under' ? 540 : 1780, 99, fx * 0.89, 0.31, side, 1.24)
      voice(hit - 0.1, 0.63, shot === 'chase' ? 167 : 104, 51, fx * 0.25, 0.1, side * 0.37)
    } else if (speedCuts.includes(shot)) {
      voice(at - 0.32, 1.85, 95, 1590, fx * 1.19, 0.35, side, 0.81)
      voice(at - 0.11, 1.49, 2290, 116, fx * 0.77, 0.14, side, 0.63)
      voice(at, 1.34, 109, 44, fx * 0.35, 0.054, side * 0.49)
      if (shot === 'motor') {
        voice(at, 1.74, 372, 76, fx * 1.49, 0.27, 0.19, 1.2)
        voice(at + 0.13, 1.5, 45, 66, fx * 0.41, 0.17, -0.22)
      }
    } else if (
      ['station', 'angel', 'fold', 'copies', 'last', 'lock', 'home', 'fleet', 'clock', 'launch'].includes(
        shot,
      )
    ) {
      voice(at, 2.9, 74, 29, fx * 0.44, 0.032)
      voice(at, 2.85, 630, 75, fx * 1.15, 0.12, side, 0.63)
      if (shot === 'angel' || shot === 'home' || shot === 'copies')
        for (const h of [440, 660, 882, 1110]) voice(at, 2.3, h, h * 0.999, 0.049 * fx, 0.18, side)
    }
  }
  if (i === 2 || i === 3 || i === 8)
    for (const at of [2.9, 6.93, 9.91]) {
      voice(at, 0.42, 7250, 240, fx * 0.62, 0.04, -0.7, 0.84)
      voice(at + 0.12, 1.18, 247, 56, fx * 0.69, 0.037, 0.41, 0.37)
    }
  if (i === 7) {
    for (let j = 0; j < 9; j++)
      voice(0.73 + 0.26 * j, 1.1, 5400, 280, fx * 0.32, 0.047, j % 2 ? 0.76 : -0.76, 1.03)
    if (settings.rescued === false) voice(4.3, 2.85, 637, 45, fx * 1.86, 0.093, -0.56, 0.61)
  }
  if (i === 1 || i === 9)
    for (let at of beats) {
      for (let [m, v] of [
        [121, 0.43],
        [302, 0.32],
        [457, 0.107],
        [990, 0.06],
      ])
        voice(at, 0.56, m, m * 0.964, v * fx, 0.005, -0.25)
      voice(at, 0.18, 2630, 620, 0.6 * fx, 0.002, 0.2, 0.67)
      voice(at + 0.174, 0.67, 302, 301, 0.08 * fx, 0.017, 0.56)
    }
  const blasts = detonations
  for (const [n, t] of (blasts[i] || []).entries()) {
    const p = n % 2 ? 0.6 : -0.6
    voice(t, 1.83, 89, 23, 0.39 * fx, 0.016, p)
    voice(t, 2.76, 720, 61, 1.66 * fx, 0.08, p, 0.63)
    voice(t + 0.11, 0.97, 3800, 620, 0.37 * fx, 0.066, -p, 0.49)
  }
  return () => {
    retired = true
    out.gain.cancelScheduledValues(ctx.currentTime)
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.016)
    for (let v of voices) v.stop(ctx.currentTime + 0.08)
    setTimeout(() => out.disconnect(), 130)
  }
}
