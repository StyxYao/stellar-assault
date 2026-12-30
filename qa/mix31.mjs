import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { launch } from './base.mjs'
const { b, p } = await launch()
try {
  const { outputFiles } = await build({
    entryPoints: ['src/score.js'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'bus',
  })
  await p.addScriptTag({ content: outputFiles[0].text })
  const rows = await p.evaluate(async () => {
    const rows = []
    for (const hz of [100, 2280, 2480, 2660, 7800]) {
      const ctx = new OfflineAudioContext(1, 24000, 48000)
      const osc = ctx.createOscillator(),
        trim = ctx.createGain()
      osc.frequency.value = hz
      osc.connect(trim)
      trim.gain.value = 0.05
      ctx.createMediaElementSource = () => trim
      bus.connectScore(ctx, { src: 'data:audio/mp3;base64,' }, 'boss5')
      bus.unmask31(ctx, 0.1)
      bus.unmask31(ctx, 0.126) // second pilot, already in the attenuation plateau
      osc.start()
      const data = (await ctx.startRendering()).getChannelData(0)
      function power(t) {
        let sum = 0
        for (const v of data.subarray(t * 48000, t * 48000 + 2400)) sum += v * v
        return 10 * Math.log10(sum)
      }
      rows.push([hz, power(0.14) - power(0.03), power(0.36) - power(0.03), power(0.03) - 10 * Math.log10(2400 * 0.05 ** 2 / 2)])
    }
    return rows
  })
  for (const [hz, change, end, trim] of rows) {
    assert(Math.abs(trim) < 0.02, "Web Audio and native playback must use the same gain")
    assert(Number.isFinite(change) && Math.abs(end) < 0.06)
    if (hz === 100 || hz === 7800) assert(Math.abs(change) < 0.5)
    else assert(change < -4.6 && change > -5.1)
    console.log(hz + ' Hz', change.toFixed(2) + ' dB', end.toFixed(2) + ' dB')
  }
} finally {
  await b.close()
}
