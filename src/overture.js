import { mix42 } from './mix42.js'
import { musicGain } from './level41.js'
import { escapement35 } from './gear35.js'
import { edits, detonations, speedCuts, contactTime, mines36 } from './edits.js'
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
    music = musicGain('cue'+i, settings.music),
    fx = settings.sound * 0.21,
    len = runtime(i)
  out.gain.setValueAtTime(0.001, when)
  out.gain.linearRampToValueAtTime(0.84, when + 0.09)
  out.gain.setTargetAtTime(0.0001, when + Math.max(0.09, len - offset - 0.43), 0.093)
  out.connect(mix42(ctx))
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
        level.gain.value = music / 0.84 // recipe already compensates for the master, undo the FX bus trim
        track.connect(level).connect(out)
        track.start(start, position)
        track.stop(start + len - position)
        voices.push(track)
      })
      .catch((e) => console.warn('Cue decode', i, e.message))
  // Motor layers, panned air breaks, and a low impact under each major reveal.
  for (const [j, [at, shot]] of edits[i].entries()) {
    const side = j % 2 ? 0.82 : -0.82
    if (shot === 'listen' || (i === 7 && settings.arkFilm && at < 3)) continue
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
      [
        'beacon',
        'breakout',
        'fold',
        'copies',
        'last',
        'lock',
        'home',
        'fleet',
        'rewind',
        'launch',
      ].includes(shot)
    ) {
      voice(at, 2.9, 74, 29, fx * 0.44, 0.032)
      voice(at, 2.85, 630, 75, fx * 1.15, 0.12, side, 0.63)
      if (shot === 'breakout' || shot === 'home' || shot === 'copies')
        for (const h of [440, 660, 882, 1110]) voice(at, 2.3, h, h * 0.999, 0.049 * fx, 0.18, side)
    }
  }
  // Pressure swell, a short vacuum at the rim, then the wake. Keep every
  // layer on the existing transport so a pause, skip or rejoin retires it.
  const horizon = contactTime[i]
  const arriving = i > 0 && i % 2 === 0
  if (!arriving) {
    voice(horizon - 0.76, 0.78, 97, 4100, fx * 1.18, 0.58, -0.35, 1.4)
    voice(horizon - 0.55, 0.52, 42, 117, fx * 0.32, 0.38, 0.15)
  }
  voice(horizon - 0.045, 0.52, arriving ? 5700 : 3140, 104, fx * 1.23, 0.045, 0.73, 0.53)
  voice(horizon, 0.94, arriving ? 145 : 121, 31, fx * 0.42, 0.014)
  voice(horizon + 0.035, 1.18, 1110, 127, fx * 0.89, 0.061, -0.69, 0.72)
  if (i === 9) {
    for (let k = 0; k < 4; k++) {
      voice(11.18 + k * 0.51, 1.85, 1190, 61, fx * 0.49, 0.27, k % 2 ? 0.82 : -0.82, 0.68)
    }
  }
  if (i === 2 || i === 3 || i === 8)
    for (const at of [2.9, 6.93, 9.91]) {
      voice(at, 0.42, 7250, 240, fx * 0.62, 0.04, -0.7, 0.84)
      voice(at + 0.12, 1.18, 247, 56, fx * 0.69, 0.037, 0.41, 0.37)
    }
  // Clock detent. The brass pawl and the longer enclosure resonance are
  // phase-locked to the hand, including after a join or a transport seek.
  if (fx && (i === 3 || i === 8 || i === 9)) {
    const clip = escapement35(ctx)
    for (let j = i === 3 ? 4 : 0; j < (i === 3 ? 8 : i === 8 ? 12 : 4); j++) {
      const rate = j % 2 ? 0.939 : 1
      const passed = Math.max(0, offset - j) * rate
      if (passed >= clip.duration) continue
      const stroke = ctx.createBufferSource(),
        level = ctx.createGain(),
        stereo = ctx.createStereoPanner()
      stroke.buffer = clip
      stroke.playbackRate.value = rate
      level.gain.value = (j % 6 === 0 ? 0.94 : 0.71) * fx
      stereo.pan.value = 0.43 * Math.sin((j * Math.PI) / 3)
      stroke.connect(level).connect(stereo).connect(out)
      stroke.start(when + Math.max(0, j - offset), passed)
      voices.push(stroke)
    }
  }
  // Hull pass, the cut to the wide formation and the engine failure at frame 18.
  if (i === 6) {
    voice(0, 2.64, 173, 57, fx * 0.39, 1.36, -0.64, 0.74)
    voice(0.87, 1.47, 494, 144, fx * 0.45, 0.57, 0.81, 1.05)
    voice(1.47, 2.26, 74, 36, fx * 0.23, 0.058, 0.14)
    voice(2.08, 1.83, 340, 88, fx * 0.45, 0.42, -0.57, 0.95)
  }
  if (i === 4) {
    for (const { launch: at } of mines36) {
      for (const side of [-0.44, 0.44]) {
        voice(at, 0.22, 4740, 840, fx * 0.54, 0.007, side, 1.62)
        voice(at, 0.24, 413, 91, fx * 0.13, 0.006, side)
      }
    }
  }
  if (i === 6) {
    for (let at = 3.93; at < 9.92; at += 2 / 1.58) {
      voice(at, 0.57, 2460, 284, fx * 0.59, 0.103, -0.86, 1.84)
      voice(at + 0.12, 0.49, 1070, 89, fx * 0.47, 0.08, 0.77, 1.13)
      voice(at + 0.28, 0.77, 780, 56, fx * 0.48, 0.078, 0.69, 0.97)
    }
    for (const at of [4.83, 5.34]) {
      voice(at, 0.93, 1902, 71, fx * 0.76, 0.013, 0.72, 0.41)
      voice(at, 0.84, 131, 42, fx * 0.19, 0.008, 0.23)
    }
  }
  if (i === 7) {
    if (settings.rescued === false) {
      voice(0.56, 0.4, 3760, 931, fx * 0.68, 0.018, -0.38, 1.2)
      voice(0.73, 1.62, 115, 29, fx * 0.42, 0.017, -0.14)
      voice(0.745, 2.14, 963, 83, fx * 1.47, 0.03, -0.47, 0.57)
      for (let j = 0; j < 7; j++)
        voice(
          0.79 + j * 0.083 + j * j * 0.018,
          0.53,
          5400,
          310,
          fx * 0.28,
          0.016,
          Math.cos(2 * j) * 0.78,
          1.16,
        )
      voice(4.3, 2.85, 637, 45, fx * 1.86, 0.093, -0.56, 0.61)
    } else {
      for (const side of [-1, 1]) {
        voice(0.15 + side * 0.1, 2.96, 363, 67, fx * 0.57, 0.68, 0.86 * side, 0.89)
        voice(0.36 + side * 0.12, 2.73, 119, 42, fx * 0.14, 0.4, 0.37 * side)
      }
    }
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
  const blasts = i === 7 && settings.arkFilm ? {} : detonations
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
