import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { Flight } from '../src/sim.js'
import { launch } from './base.mjs'

import { assets } from './soundbank35.mjs'

const source = readFileSync('classic/src/platform/web/audio.js', 'utf8')
// Verify one trigger per salvo across all variants, including mixed co-op.
const gaps = new Set()
for (const codes of [...Array.from({ length: 9 }, (_, i) => [i]), [0, 6], [3, 7]]) {
  for (const mode of ['normal', 'rapid', 'odT']) {
    const ticks = codes.map(() => []),
      cannons = new Set()
    let frame = 0,
      salvos = 0
    const g = new Flight({ codes, cinema: false }, (k, o) => {
      if (k === 'shot') {
        assert.equal(o.weapon, 3)
        ticks[o.slot].push(frame)
      }
      if (k === 'lance') cannons.add(o.slot)
    })
    g.nextWave = Infinity
    for (const p of g.team) {
      Object.assign(p, { weapon: 3, level: 6, fire: 0 })
      if (mode !== 'normal') p[mode] = 4
    }
    const salvo = g.missileSalvo.bind(g)
    g.missileSalvo = (p, origin, budget, lock, charged) => {
      if (p === origin && !charged) salvos++
      return salvo(p, origin, budget, lock, charged)
    }
    for (; frame < 180; frame++)
      g.step(
        1 / 60,
        codes.map(() => ({})),
      )
    assert.equal(ticks.flat().length, salvos)
    for (const [slot, shots] of ticks.entries()) {
      if (mode === 'odT' && g.team[slot].type === 1) {
        assert.equal(shots.length, 0)
        assert.ok(cannons.has(slot))
      } else {
        assert.ok(shots.length >= 4)
        for (let i = 1; i < shots.length; i++) {
          const dt = shots[i] - shots[i - 1]
          gaps.add(mode + ':' + dt)
          const aegis=g.team[slot].type===1
          const period=(mode==='normal'?(aegis?26:24):mode==='rapid'?(aegis?16:15):13)/.6
          assert.ok(dt===Math.floor(period) || dt===Math.ceil(period))
          assert.equal(shots[i]-shots[0],Math.ceil(i*period-1e-9))
        }
      }
    }
  }
}
console.log('Volley spacing at 60Hz', [...gaps])
// Retiming only the reference playback and its envelopes, keep the classic mix, including their original master compressor.
const reference = ['applyAudioVolumes', 'boostAudio', 'playMissileLaunch']
  .map((name) => {
    const i = source.indexOf('function ' + name + '(')
    assert.ok(i >= 0)
    return source.slice(i, source.indexOf('\n}', i) + 2)
  })
  .join('\n')
  .replace('setValueAtTime(1.0,t)', 'setValueAtTime(1.30,t)')
  .replace('linearRampToValueAtTime(0.70,t+', 'linearRampToValueAtTime(0.91,t+')
  .replaceAll('t+0.55', 't+0.55/1.3')
  .replace('t+0.58', 't+0.58/1.3')
const { outputFiles } = await build({
  stdin: {
    contents: "export {synth} from './src/audio.js';export {samples,engine,hush} from './src/score.js'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'cues34',
})
const { b, p } = await launch()
try {
  await p.addScriptTag({ content: outputFiles[0].text })
  await p.addScriptTag({
    content: `window.ref34=(AC,buf)=>{
    const master=AC.createGain(),SFXBUF={p_missile:buf}
    let missileSrc,missileGain,audioBoosted=false,muted=false,masterVolume=1,sfxVolume=1,bgmVolume=1
    ${reference}
    boostAudio()
    return playMissileLaunch
  }`,
  })
  const result = await p.evaluate(async (assets) => {
    window.ASSETS = assets
    const shot = { slot: 0, type: 2, weapon: 3, x: -6, z: 7, odT: 2 }
    function compare(a, b) {
      let peak = 0,
        power = 0,
        error = 0
      for (let c = 0; c < 2; c++) {
        const x = a.getChannelData(c),
          y = b?.getChannelData(c)
        for (let i = 0; i < x.length; i++) {
          power += x[i] ** 2
          peak = Math.max(peak, Math.abs(x[i]))
          if (y) error = Math.max(error, Math.abs(x[i] - y[i]))
        }
      }
      return { peak, rms: Math.sqrt(power / (a.length * 2)), error }
    }
    const waveforms = []
    for (const rate of [32000, 44100, 48000]) {
      const ctx = new OfflineAudioContext(2, 2 * rate, rate)
      const original = new OfflineAudioContext(2, 2 * rate, rate)
      await cues34.samples(ctx)
      const bytes = Uint8Array.from(atob(assets['extra-p_missile'].split(',')[1]), (c) => c.charCodeAt(0))
      const play = ref34(original, await original.decodeAudioData(bytes.buffer))
      const times = [0, 0.7, 1.1, 1.316].map((x) => (Math.round((x * rate) / 128) * 128) / rate)
      // Classic issues live stop/disconnect. The replay must match even if queued up front.
      play()
      const pauses = times.slice(1).map((t) =>
        original.suspend(t).then(() => {
          play()
          return original.resume()
        }),
      )
      for (const t of times) {
        if (t === times[2]) cues34.synth(ctx, 'shot', { slot: 1, type: 1, weapon: 3, x: 5 }, 2, t)
        cues34.synth(ctx, 'shot', shot, 2, t)
      }
      const [audio, ref] = await Promise.all([ctx.startRendering(), original.startRendering(), ...pauses])
      waveforms.push({ rate, ...compare(audio, ref) })
    }
    const muted = new OfflineAudioContext(2, 48000, 48000)
    const loaded = cues34.samples(muted)
    cues34.synth(muted, 'shot', shot, 2)
    cues34.hush(muted)
    await loaded
    cues34.synth(muted, 'shot', shot, 0)
    const silent = compare(await muted.startRendering())
    const levels = new OfflineAudioContext(2, 48000 * 3, 48000)
    await cues34.samples(levels)
    for (const v of [1, 2, 3]) cues34.synth(levels, 'shot', shot, v, v - 1)
    const pause = levels.suspend(2.2).then(() => {
      cues34.hush(levels)
      return levels.resume()
    })
    const [steps] = await Promise.all([levels.startRendering(), pause])
    const peaks = [0, 1, 2, 2.23].map((t) => {
      const i = Math.round(48000 * t)
      return steps
        .getChannelData(0)
        .subarray(i, i + 9600)
        .reduce((m, v) => Math.max(m, Math.abs(v)), 0)
    })
    const mix = new OfflineAudioContext(2, 96000, 48000)
    await cues34.samples(mix)
    cues34.engine(mix, { phase: 'run', team: [{ ...shot, hp: 5, vx: 7, vy: 2, dash: 1 }] }, 3, {
      active: true,
      sprint: 1,
      yaw: 0.3,
      rise: 0.2,
      split: 0.5,
    })
    for (let i = 0; i < 8; i++) {
      const t = (i * 13) / 60
      cues34.synth(mix, 'shot', shot, 3, t)
      cues34.synth(mix, 'shot', { weapon: 3, slot: 1, x: 5 }, 3, t + 0.035)
      cues34.synth(mix, 'impact', { x: 0, z: 4 }, 3, t + 0.05)
      cues34.synth(mix, 'explode', { big: true, x: 1, z: 6 }, 3, t + 0.1)
      cues34.synth(mix, 'lance', { type: 1 }, 3, t + 0.13)
    }
    return { waveforms, silent, peaks, mix: compare(await mix.startRendering()) }
  }, assets)
  console.log(result)
  assert.equal(result.silent.peak, 0)
  const [low, mid, high, afterHush] = result.peaks
  assert.ok(low > 0 && low < mid && mid < high)
  assert.equal(afterHush, 0)
  assert.ok(result.mix.peak < 0.971 && result.mix.rms > 0.01)
  for (const wave of result.waveforms) {
    assert.ok(wave.peak > 0.01)
    assert.ok(wave.error < 0.00001)
  }
} finally {
  await b.close()
}
