import { launch } from './base.mjs'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const { b, p } = await launch()
try {
  const { outputFiles } = await build({
    entryPoints: ['src/audio.js'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'cues',
  })
  await p.addScriptTag({ content: outputFiles[0].text })
  for (const rate of [32000, 44100, 48000]) {
    const { samples, ...report } = await p.evaluate(async (rate) => {
      const ctx = new OfflineAudioContext(2, rate * 5, rate)
      const real = ctx.createBufferSource.bind(ctx),
        playing = []
      ctx.createBufferSource = () => {
        const src = real()
        playing.push(src)
        return src
      }
      const emit = (k, t, o = {}, v = 2) => cues.synth(ctx, k, o, v, t)
      emit('resonate', 0.01, {}, 0)
      emit('resonate', 0.2, { slot: 0 })
      emit('cloneDown', 1.2, { x: -6 })
      emit('odEnd', 2.2, { type: 2 })
      emit('odClonesEnd', 2.2)
      for (let i = 0; i < 8; i++) {
        for (const slot of [0, 1]) {
          emit('resonate', 3.6, { slot }, 3)
          emit('cloneDown', 3.6, { owner: slot, slot: i }, 3)
          emit('odClonesEnd', 3.6, { slot }, 3)
        }
      }
      const result = await ctx.startRendering(),
        l = result.getChannelData(0),
        r = result.getChannelData(1)
      function rms(t, d = 0.04, ch) {
        let power = 0
        const start = Math.round(t * rate),
          n = Math.round(d * rate)
        for (let i = start; i < start + n; i++) power += (ch ? ch[i] : (l[i] + r[i]) * 0.5) ** 2
        return Math.sqrt(power / n)
      }
      const samples = []
      let peak = 0
      for (let i = 0; i < l.length; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
      if (rate === 48000) {
        const raw = new Int16Array(2 * l.length)
        for (let i = 0; i < l.length; i++) {
          raw[2 * i] = l[i] * 32767
          raw[2 * i + 1] = r[i] * 32767
        }
        const data = new Uint8Array(raw.buffer)
        for (let i = 0; i < data.length; i += 24000)
          samples.push(btoa(String.fromCharCode(...data.subarray(i, i + 24000))))
      }
      return {
        samples,
        rate,
        peak,
        voices: playing.length,
        buffers: new Set(playing.map((s) => s.buffer)).size,
        mute: rms(0.01),
        spark: rms(0.214, 0.024),
        latch: rms(0.378),
        tail: rms(0.63),
        gap: rms(0.302, 0.005),
        flow: rms(0.313, 0.012),
        clone: rms(1.23),
        od: rms(2.23),
        left: rms(1.2, 0.2, l),
        right: rms(1.2, 0.2, r),
        quiet: rms(4.8),
      }
    }, rate)
    console.log(report)
    if (rate === 48000 && process.argv.includes('--pcm'))
      writeFileSync('build/sound33.raw', Buffer.concat(samples.map((x) => Buffer.from(x, 'base64'))))
    assert.equal(report.voices, 9)
    assert.equal(report.buffers, 2)
    assert.equal(report.mute + report.quiet, 0)
    assert(report.left > report.right * 1.5)
    assert(report.peak < 0.85 && report.peak > 0.18)
    assert(Math.min(report.clone, report.od, report.spark, report.latch) > 0.025)
    assert(report.flow > report.gap * 1.3 && report.latch > report.tail * 2)
  }
} finally {
  await b.close()
}
