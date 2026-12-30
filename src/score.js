import { mix42 } from './mix42.js'
import {soundstage41, stopScene42} from './sonic41.js'
import { passage36 } from './passage36.js'
import { escapement35 } from './gear35.js'
import { airflow33 } from './airflow33.js'
// Keep dry transients and a short stereo reflection on separate sends.
import { prepareRoom32, hushRoom32 } from './plume32.js'
import { knocks } from './signal28.js'
import { atmosphereBank } from './tides.js'
import { energyBank33 } from './energy33.js'
import { foley } from './foley.js'
const sounds = [
  'latch44', 'spool44', 'tear44',
  'extra-e_hit',
  'extra-b_hit',
  'extra-boom',
  'extra-b_charge',
  'extra-laser_fire',
  'extra-pickup_real',

  'aegis-cannon',
  'extra-p_normal',
  'extra-p_missile',
  'missile-c',
  'heavy-missile-a',
]
// Same waveshaper as the classic playSample() path. The charge stays clean.
const laserCurve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(((i * 2) / 1024 - 1) * 3.2))
const states = new WeakMap()
export {musicGain,BGM_VOLUME_SCALE} from './level41.js'

export function connectScore(ctx, music, name) {
  if (!ctx?.createMediaElementSource || name.startsWith('menu-')) return
  // External file: audio has an opaque origin and would be silent in Web Audio.
  if (!music.src.startsWith('data:') &&
      (location.protocol === 'file:' || new URL(music.src).origin !== location.origin)) return
  const desk = get(ctx)
  try {
    if (!desk.presence && ctx.createBiquadFilter) {
      const filter = ctx.createBiquadFilter()
      filter.type = 'peaking'
      filter.frequency.value = 2480
      filter.Q.value = 1.16
      filter.gain.value = 0
      const body = ctx.createBiquadFilter()
      body.type = 'peaking'
      body.frequency.value = 350
      body.Q.value = 0.72
      body.gain.value = 0
      filter.connect(body).connect(desk.sum)
      desk.body42 = body
      desk.presence = filter
    }
    // The shaper restores the half-gain internally. Keep the media path at unity.
    const src = ctx.createMediaElementSource(music)
    const dest = desk.presence || desk.sum
    if (desk.previous42 && !desk.previous42.paused && ctx.currentTime !== undefined && music.addEventListener) {
      // Existing 512ms outgoing fade lives on the old HTML element. Launch
      // the complementary gain on actual playback, not while buffering.
      const blend = ctx.createGain()
      blend.gain.value = 0
      const then = ctx.currentTime
      music.addEventListener('playing', () => {
        const t = ctx.currentTime
        const u = Math.min(1, (t - then) / .512)
        blend.gain.setValueAtTime(Math.sqrt(u * (2-u)), t)
        for (let n = 1; n <= 16 && u < 1; n++) {
          const x = u + (1-u)*n/16
          blend.gain.linearRampToValueAtTime(Math.sqrt(x*(2-x)), then + .512*x)
        }
      }, { once: true })
      src.connect(blend).connect(dest)
    } else src.connect(dest)
    desk.previous42 = music
  } catch {
    // Browsers without media graph support keep the element's native output.
  }
}
// Let the chime through without pumping the score or suppressing weapon sounds.
export function unmask31(ctx, t = ctx.currentTime) {
  const desk = states.get(ctx)
  const gain = desk?.presence?.gain
  if (!gain) return
  if (desk.dip31 === undefined || t - desk.dip31 >= 0.18) gain.setValueAtTime(0, t)
  else if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(t)
  else {
    const current = gain.value
    gain.cancelScheduledValues(t)
    gain.setValueAtTime(current, t)
  }
  desk.dip31 = t
  gain.linearRampToValueAtTime(-5, t + 0.003)
  gain.setValueAtTime(-5, t + 0.072)
  gain.linearRampToValueAtTime(0, t + 0.18)
}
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
  const sum = mix42(ctx)
  trim.connect(limit).connect(sum)
  dry.connect(trim)
  echo.delayTime.value = 0.147
  wet.gain.value = 0.155
  echo.connect(wet).connect(dry)
  const desk = { trim, dry, echo, sum, clips: {}, hit: -1, shot: -1, blast: -1 }
  desk.clips.gear35 = escapement35(ctx)
  foley(ctx, desk.clips)
  energyBank33(ctx, desk.clips)
  Object.assign(desk.clips, atmosphereBank(ctx))
  states.set(ctx, desk)
  return desk
}
export function samples(ctx) {
  if (!ctx) return
  const desk = get(ctx)
  if (!desk.loaded) prepareRoom32(ctx, desk.trim)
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
// classic/src/platform/web/audio.js playMissileLaunch + boostAudio.
// The original sample is stereo and monophonic across salvos, even in co-op.
// Stop at audio time, rather than disconnecting early when scheduling a replay.
function stopMissile(desk, t) {
  desk.pendingMissile = null
  if (desk.missile && t < desk.missile.end) desk.missile.source.stop(t)
  desk.missile = null
}
export function missileLaunch(ctx, volume, t) {
  const desk = get(ctx)
  stopMissile(desk, t)
  const clip = desk.clips['extra-p_missile']
  if (!clip) {
    // If the first volley races startup, only the latest fresh cue may play.
    const ticket = (desk.pendingMissile = {})
    desk.loaded?.then(() => {
      if (desk.pendingMissile === ticket && desk.clips['extra-p_missile'] && ctx.currentTime - t < .1)
        missileLaunch(ctx, volume, Math.max(t, ctx.currentTime))
    })
    return
  }
  if (!desk.missileBus) {
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -16
    compressor.knee.value = 20
    compressor.ratio.value = 5
    compressor.attack.value = .003
    compressor.release.value = .25
    desk.missileBus = ctx.createGain()
    desk.missileBus.connect(compressor).connect(desk.sum)
  }
  // Level 2 is the default SFX setting. Keep the shared mix ceiling after this bus.
  desk.missileBus.gain.setValueAtTime(.61965 * volume / 2, t)
  const source = ctx.createBufferSource(), env = ctx.createGain()
  source.buffer = clip
  const speed = 1.3
  source.playbackRate.setValueAtTime(speed, t)
  source.playbackRate.linearRampToValueAtTime(.70 * speed, t + .55 / speed)
  env.gain.setValueAtTime(.63, t)
  env.gain.exponentialRampToValueAtTime(.22, t + .55 / speed)
  source.connect(env).connect(desk.missileBus)
  desk.missile = { source, end: t + .58 / speed }
  source.onended = () => {
    if (desk.missile?.source === source) desk.missile = null
    source.disconnect()
    env.disconnect()
  }
  source.start(t)
  source.stop(t + .58 / speed)
}
export function hush(ctx) {
  if (!ctx) return
  const d = get(ctx)
  stopScene42(d, ctx.currentTime)
  stopMissile(d, ctx.currentTime)
  hushRoom32(ctx, d.trim)
  d.trim.gain.setTargetAtTime(0.74, ctx.currentTime, 0.032)
}
export function effects(ctx, k, o, v, t) {
  if (!ctx || !v) return
  const desk = get(ctx)
  if (k === 'voice') return
  if (k === 'fold43' || (k === 'boss' && o?.kind === 5)) {
    const key = k==='boss' || o.kind==='seal' ? 'latch44' :
      o.kind==='reverse' ? 'spool44' : o.kind==='strike' ? 'tear44' : null
    const clip=desk.clips[key]
    if (clip && t - (desk.last44?.[key] ?? -1) >= .14) {
      desk.last44 ??= {}
      desk.last44[key] = t
      const source = ctx.createBufferSource(), pan = ctx.createStereoPanner(), fader = ctx.createGain()
      source.buffer = clip
      const rewind = key === 'spool44'
      const side = Math.min(.64, Math.max(-.64, (o.x || 0) * .091))
      pan.pan.setValueAtTime(side, t)
      pan.pan.linearRampToValueAtTime(rewind ? -.3 - side * .42 : side * .42, t + clip.duration * .84)
      fader.gain.value = v * (rewind ? .23 : key === 'tear44' ? .25 : .18)
      const scene = k === 'fold43' && o.index === 2 && rewind && desk.scene42
      source.connect(pan).connect(fader).connect(scene || desk.dry)
      source.start(t)
    }
    if(k==='fold43')return
  }
  if (k === 'salvoImpact' || k === 'spectacle41' || k === 'bomb' || (k === 'force' && o.repaired !== undefined))
    return soundstage41(ctx,desk,k,o,v,t)
  if(k==='explode' && o.big) soundstage41(ctx,desk,k,o,v,t)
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
    // Normalize simultaneous energy cues together, preserving stereo balance.
    // Keep only AudioParams until the next burst, never sources or buffers.
    if (n === 'collapse' || n === 'induction') {
      const when = t + delay
      if (!desk.energyBurst || Math.abs(when - desk.energyBurst.at) > .018)
        desk.energyBurst = { at: when, voices: [] }
      const voices = desk.energyBurst.voices
      voices.push([gain.gain, volume * level])
      const scale = voices.length ** -.82
      for (const [param, amp] of voices) param.value = amp * scale
    } else gain.gain.value = volume * level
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
    sample('plate1',.26,.88,.2)
    sample('plate1',.21,.73,.48)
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
  // Classic player-state.js and playSample(): clean pickup_real, no offset or pitch randomisation.
  if (k === 'pickup') sample('extra-pickup_real', 0.48, 1.06)
  if (k === 'graze') sample('body0' + (o.id % 3 || 0), 0.08, 1.3)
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
    if (t - (desk[key] ?? -1) > (o.ion ? 0.012 : boss ? 0.045 : 0.035)) {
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
  if (k === 'shieldBreak') sample('extra-boom', 0.58, 0.82)
  if (k === 'shieldRestore') sample('body30', 0.3, 1.2)
  if (k === 'clone') sample('draw', 0.18, 3.2)
  if (k === 'cloneDown' || k === 'odClonesEnd') {
    // A volley can destroy several doubles in one simulation tick. Coalesce
    // by owner but keep two pilots and an OD collapse independently audible.
    const od = k === 'odClonesEnd'
    const lane = od ? 'arrayEnd' + (o.slot ?? 0) : 'cloneEnd' + (o.owner ?? 0)
    if (t - (desk[lane] ?? -1) < .08) return
    desk[lane] = t
    if (od) pan.pan.value *= .28
    sample('collapse', od ? .58 : .43, od ? .82 : 1 + ((o.slot || 0)%3)*.041)
    return
  }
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
    sample('collapse', 0.24, 1.24 + take*.07, 0.069)
  }
  if (k === 'lance') sample('aegis-cannon', 0.45, 1.03)
  if (k === 'force' || k === 'phase' || k === 'pulse') {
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
  if (k === 'ray') {
    // One transient for simultaneous barrels, preserve staggered wing fire.
    if (desk.lastRay === undefined || Math.abs(t - desk.lastRay) > 0.012) {
      desk.lastRay = t
      pan.pan.value = 0
      sample('extra-laser_fire', 0.5, 0.95)
    }
  }
  if (k === 'resonate') {
    const lane = 'induction' + (o.slot ?? 0)
    if (t - (desk[lane] ?? -1) < .09) return
    desk[lane] = t
    const tone = o.side < 0 ? 1.125 : o.side > 0 ? .925 : 1
    sample('induction', .57, tone * (o.slot===1 ? 1.032 : 1))
  }
  if (k === 'join') sample('tide', 0.42, 1.54 + o.index * 0.07)
  if (k === 'converge28') {
    sample('plate1',.17,.82)
    sample('plate1',.16,.76,.38)
  }
  if (k === 'parry') sample('plate1', 0.19, 1.08)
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
  if (k === 'podTap') {
    voice(852, 386, 0.096, 0.44)
    voice(221, 116, 0.22, 0.49)
    sample('body31', 0.11, 1.52)
  }
  if (k === 'pendulum') {
    desk.returnStroke = !desk.returnStroke
    sample('gear35', .92, desk.returnStroke ? 1 : .939)
  }
  if (k === 'hullLock') {
    const pitch = [0.76,1.04,0.64,1.24,0.82][o.stage]
    sample('body30',.42,pitch)
    sample('body32',.23,pitch * 1.18,.068)
    voice(118 * pitch,37,.69,.46)
    voice(64 * pitch,31,.86,.36)
  }
  if (k === 'knock' || k === 'answer' || k === 'hull28') {
    const response = k === 'answer' || o.response
    for (const off of k === 'hull28' ? [0] : knocks) {
      sample('plate1',.16,response?1.07:.92,off)
      voice(302, 291, 0.18, 0.17, off)
      voice(121, 112, 0.26, 0.26, off)
    }
  }
}
// Continuous near-field engine layer follows motion.
export function engine(ctx, g, vol, route=null, slot=0, t=ctx?.currentTime, scenery=true) {
  if (!ctx) return
  const d = get(ctx)
  if (!g?.witness41 || !vol) stopScene42(d,t)
  if (!g?.witness41) passage36(ctx,d,g,vol,t,scenery)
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
    p = g?.team[slot]?.hp>0 ? g.team[slot] : g?.team.find(x=>x.hp>0)
  const thrust=route?.active ? route.sprint : 0
  const speed = p ? Math.hypot(p.vx,p.vy)+p.z*1.6+thrust*8 : 0
  const volume = g?.phase==='run' && p && !g.witness41 ? vol : 0
  const base = [53,46,61][p?.type] ?? 53
  a.frequency.setTargetAtTime(base+speed*2.1,t,.103)
  b.frequency.setTargetAtTime(2*base+2+speed*4.3,t,.079)
  f.gain.setTargetAtTime(volume*(.013+speed*.00065),t,volume?.081:.028)
  airflow33(ctx,d,p,route,volume,t)
}
