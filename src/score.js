// Keep dry transients and a short stereo reflection on separate sends.
import { atmosphereBank } from './tides.js'
import { foley } from './foley.js'
const sounds = [
  'extra-e_hit',
  'extra-b_hit',
  'extra-boom',
  'extra-b_charge',
  'extra-laser_fire',

  'aegis-cannon',
  'extra-p_normal',
  'missile-c',
  'heavy-missile-a',
]
// Same waveshaper as the classic playSample() path. The charge stays clean.
const laserCurve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(((i * 2) / 1024 - 1) * 3.2))
const states = new WeakMap()
export function master(ctx) {
  return get(ctx).trim
}
function get(ctx) {
  if (states.has(ctx)) return states.get(ctx)
  const dry = ctx.createDynamicsCompressor(),
    echo = ctx.createDelay(),
    wet = ctx.createGain()
  dry.threshold.value = -14
  dry.ratio.value = 5
  dry.attack.value = 0.004
  dry.release.value = 0.2
  // Route every in-game effect through one bounded output, including oscillators and filtered noise.
  const trim = ctx.createGain(),
    limit = ctx.createWaveShaper()
  trim.gain.value = 0.74
  limit.curve = Float32Array.from({ length: 2049 }, (_, i) => 0.83 * Math.tanh(((i - 1024) * 1.45) / 1024))
  trim.connect(limit).connect(ctx.destination)
  dry.connect(trim)
  echo.delayTime.value = 0.147
  wet.gain.value = 0.155
  echo.connect(wet).connect(dry)
  const desk = { trim, dry, echo, clips: {}, hit: -1, shot: -1, blast: -1 }
  foley(ctx, desk.clips)
  Object.assign(desk.clips, atmosphereBank(ctx))
  states.set(ctx, desk)
  return desk
}
export function samples(ctx) {
  if (!ctx) return
  const desk = get(ctx)
  if (!desk.loaded)
    desk.loaded = Promise.all(
      sounds.map(async (n) => {
        try {
          const a = Uint8Array.from(atob(ASSETS[n].split(',')[1]), (s) => s.charCodeAt(0))
          desk.clips[n] = await ctx.decodeAudioData(a.buffer)
        } catch {
          console.warn('Missing sound', n)
        }
      }),
    )
  return desk.loaded
}
export function hush(ctx) {
  if (!ctx) return
  const d = get(ctx)
  d.trim.gain.setTargetAtTime(0.74, ctx.currentTime, 0.032)
}
export function effects(ctx, k, o, v, t) {
  if (!ctx || !v) return
  const desk = get(ctx)
  if (k === 'voice') return
  const pan = ctx.createStereoPanner()
  pan.pan.value = Math.max(-0.81, Math.min(0.81, (o.x || 0) * 0.1))
  const volume = (v * 0.42) / (1 + Math.max(o.z || 0, 0) * 0.009)
  function sample(n, level, rate = 1, delay = 0) {
    const clip = desk.clips[n]
    if (!clip) return
    const source = ctx.createBufferSource(),
      gain = ctx.createGain()
    source.buffer = clip
    source.playbackRate.value = rate
    gain.gain.value = volume * level
    if (n === 'extra-laser_fire') {
      const shaper = ctx.createWaveShaper()
      shaper.curve = laserCurve
      shaper.oversample = '2x'
      source.connect(shaper).connect(gain)
    } else source.connect(gain)
    gain.connect(pan)
    const offset = n === 'extra-boom' ? 0.023 : n.endsWith('_hit') ? 0.031 : 0
    source.start(t + delay, offset)
  }
  function voice(f, end, d, level, delay = 0, wave = 'sine') {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      at = t + delay
    osc.type = wave
    osc.frequency.setValueAtTime(f, at)
    osc.frequency.exponentialRampToValueAtTime(end, at + d)
    gain.gain.setValueAtTime(0.00001, at)
    gain.gain.exponentialRampToValueAtTime(level * volume, at + (k === 'impact' ? 0.0038 : 0.012))
    gain.gain.exponentialRampToValueAtTime(0.00001, at + d)
    osc.connect(gain).connect(pan)
    osc.start(at)
    osc.stop(at + d + 0.01)
  }
  pan.connect(desk.dry)
  if (['rift', 'break', 'sever', 'beyond', 'knock', 'pull', 'fuse', 'lesson', 'answer'].includes(k))
    pan.connect(desk.echo)
  if(k==='miniWarn'){
    sample('draw',.31,1.55)
    sample('body10',.26,.88,.2)
    sample('body10',.21,.73,.48)
  }
  if(k==='miniRage'){
    sample('shear'+(o.miniType%3),.28,.77)
    sample('plate1',.21,.65,.12)
  }
  if(k==='miniDown'){
    const variant=(o.miniType||9)%3
    sample('body2'+variant,.39,.72)
    sample('shear'+variant,.32,.66,.053)
    sample('depth',.26,1.17,.104)
  }
  if(k==='drilled')sample('plate0',.25,.84)
  if (k === 'rift' || k === 'pull' || k === 'fuse' || k === 'beyond') {
    if (k === 'rift') sample('tide', 0.97)
    if (k === 'pull') sample('draw', 0.54)
    if (k === 'fuse') sample('depth', 0.76)
    if (k === 'beyond') sample('tide', 0.36, 0.87)
    return
  }
  if (k === 'guard' || k === 'rage' || k === 'boss')
    sample('tide', k === 'boss' ? 0.91 : 0.61, k === 'rage' ? 1.14 : 0.94)
  if (k === 'pickup' || k === 'graze') sample('body0' + (o.id % 3 || 0), k === 'pickup' ? 0.29 : 0.08, 1.3)
  if (k === 'shot' && t - desk.shot > 0.119) {
    desk.shot = t
    sample('extra-p_normal', 0.085, [1.14, 0.83, 1.42][o.type])
    sample('plate' + (o.type || 0), 0.108, [1.44, 0.93, 1.68][o.type] || 1)
  }
  const take = ((o.id || 0) + Math.floor(t * 23)) % 3
  if (k === 'impact') {
    if (o.crystal && o.hp <= 0) return // the fracture itself carries this beat
    const boss = o.big || o.node,
      key = boss ? 'bossHit' : 'hit'
    if (t - (desk[key] ?? -1) > (boss ? 0.045 : 0.035)) {
      desk[key] = t
      sample(boss ? 'extra-b_hit' : 'extra-e_hit', boss ? 0.22 : 0.21, boss ? 0.8 : 1)
    }
    return
  }
  if (k === 'overdrive') {
    for (const [i, f] of [293.66, 440, 587.33, 880].entries())
      voice(f, f * 1.015, 0.37, 0.185, i * 0.053, 'triangle')
    voice(73, 38, 0.45, 0.47)
  }
  if (k === 'perfect') sample('body11', 0.22, 0.73)
  if (k === 'shieldBreak') sample('extra-boom', 0.58, 0.82)
  if (k === 'shieldRestore') sample('body30', 0.3, 1.2)
  if (k === 'clone') sample('draw', 0.18, 3.2)
  if (k === 'cloneDown') sample('extra-e_hit', 0.2, 0.7)
  if (k === 'odEnd') sample('body30', 0.3, 0.7)
  if (k === 'shieldHit') sample('body32', 0.36, 0.92)
  if (k === 'crack') {
    sample('body2' + take, 0.7, 1.05)
  }
  if (k === 'lock') voice(1160, 1460, 0.07, 0.071)
  if (k === 'clearWave') voice(660, 1320, 0.25, 0.1)
  if (k === 'explode' && (o.big || t - desk.blast > 0.055)) {
    desk.blast = t
    sample('extra-boom', o.big ? 0.86 : o.heavy ? 0.61 : 0.46)
  }
  if (k === 'dash') sample('missile-c', 0.28, 1.27)
  if (k === 'break' || k === 'sever') {
    sample('body2' + take, 0.58, 0.78)
    sample('body1' + take, 0.23, 0.61, 0.069)
  }
  if (k === 'lance') sample('aegis-cannon', 0.45, 1.03)
  if (k === 'bomb' || k === 'force' || k === 'phase' || k === 'pulse') {
    if (o.type === 0) {
      sample('heavy-missile-a', 0.44, 1.08)
      for (let i = 0; i < 4; i++) voice(385 + i * 138, 64, 0.3, 0.18, i * 0.061, 'triangle')
    } else if (o.type === 1) {
      sample('tide', 0.58, 1.57)
      sample('body30', 0.28, 0.62)
    } else {
      sample('draw', 0.36, 2.8)
      voice(143, 31, 0.85, 0.43)
    }
  }
  if (k === 'hurt') {
    sample('shear' + take, 0.95, 1)
    sample('extra-boom', 0.29, 1.46, 0.009)
    if (o.hp <= 2) sample('shear' + ((take + 1) % 3), 0.28, 1.22, 0.13)
  }
  if (k === 'detonate') {
    sample('extra-boom', 0.59, 0.76)
    sample('body30', 0.36, 0.68, 0.037)
  }
  if (k === 'ray' && !o.minor) {
    // One transient for simultaneous barrels, preserve staggered wing fire.
    if (desk.lastRay === undefined || Math.abs(t - desk.lastRay) > 0.012) {
      desk.lastRay = t
      pan.pan.value = 0
      sample('extra-laser_fire', 0.5, 0.95)
    }
  } else if (k === 'ray') {
    sample('draw', 0.22, 5.2)
    sample('body10', 0.36, 0.73)
  }
  if (k === 'resonate') sample('body12', 0.27, 0.82)
  if (k === 'join') sample('tide', 0.42, 1.54 + o.index * 0.07)
  if (k === 'parry') sample('body10', 0.19, 1.08)
  if (k === 'pulse') {
    voice(98, 41, 0.39, 0.32)
    voice(88, 34, 0.31, 0.23, 0.19)
  }
  if (k === 'echo') sample('body3' + (o.index % 3), 0.29, 0.79)
  if (k === 'lesson' || k === 'reward')
    for (let n = 0; n < 3; n++) voice([587, 880, 1175][n], [587, 880, 1175][n], 0.45, 0.14, n * 0.072)
  if (k === 'warning' && o.laserCharge) {
    if (desk.lastCharge === undefined || Math.abs(t - desk.lastCharge) >= 0.12) {
      desk.lastCharge = t
      pan.pan.value = 0
      sample('extra-b_charge', 0.38)
    }
  } else if (k === 'warning') {
    sample('body30', 0.31, 0.82)
    sample('body31', 0.22, 0.79, 0.22)
  }
  if (k === 'pass') sample('missile-c', 0.22, 1.71)
  if (k === 'knock' || k === 'answer') {
    for (const off of [0, 0.21, 0.42, 0.99, 1.2, 1.41]) {
      voice(870, 376, 0.105, 0.38, off)
      voice(245, 154, 0.195, 0.34, off)
    }
  }
}
// Continuous near-field engine layer follows motion.
export function engine(ctx, g, vol) {
  if (!ctx) return
  const d = get(ctx)
  if (!d.motor) {
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.connect(d.dry)
    d.motor = [
      gain,
      ...[0, 1].map((i) => {
        const o = ctx.createOscillator()
        o.type = i ? 'sine' : 'triangle'
        o.connect(gain)
        o.start()
        return o
      }),
    ]
  }
  const [f, a, b] = d.motor,
    p = g?.team[0],
    t = ctx.currentTime
  const speed = p ? Math.hypot(p.vx, p.vy) + p.z * 1.6 : 0
  a.frequency.setTargetAtTime(53 + speed * 2.1, t, 0.103)
  b.frequency.setTargetAtTime(108 + speed * 4.3, t, 0.079)
  f.gain.setTargetAtTime(g?.phase === 'run' ? vol * (0.013 + speed * 0.00065) : 0, t, 0.081)
}
