import { launch } from './base.mjs'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const { b, p } = await launch()
try {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        export { strike29 } from './src/warning29.js'
        export { synth } from './src/audio.js'
        export { hush } from './src/score.js'
      `,
    },
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'cues',
  })
  await p.addScriptTag({ content: outputFiles[0].text })
  const rows = await p.evaluate(async () => {
    const rows = []
    for (const rate of [32000, 44100, 48000]) {
      const ctx = new OfflineAudioContext(2, rate * 3, rate)
      const original = ctx.createConvolver.bind(ctx)
      let rooms = 0
      ctx.createConvolver = () => {
        rooms++
        return original()
      }
      const pilot = { type: 0, x: 0, dir: -1, perfect: 0.52 }
      // Pause while the first cue rings and return on a different output bus.
      cues.strike29(ctx, pilot, 3)
      cues.hush(ctx)
      for (const t of [0.3, 0.82, 1.34]) {
        for (const dir of [1, -1]) {
          const ship = { ...pilot, type: dir + 1, dir, x: dir * 4 }
          cues.strike29(ctx, ship, 3, null, t)
          cues.synth(ctx, 'perfect', ship, 3, t + 0.28)
          cues.synth(ctx, 'roll', ship, 3, t + 0.28)
        }
      }
      const audio = await ctx.startRendering()
      const [l, r] = [0, 1].map((k) => audio.getChannelData(k))
      const mono = l.map((v, i) => (v + r[i]) * 0.5)
      function energy(a, b) {
        const x = mono.slice(a * rate, b * rate)
        return Math.sqrt(x.reduce((acc, v) => acc + v * v, 0) / x.length)
      }
      let peak = 0,
        last = 0
      for (let i = 0; i < l.length; i++) {
        peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
        if (Math.abs(mono[i]) > 0.0001) last = i / rate
      }
      rows.push({
        rate,
        rooms,
        paused: energy(0.05, 0.28),
        monoPing: energy(0.302, 0.32),
        monoRoll: energy(0.59, 0.65),
        peak,
        last: last - 1.62,
        silent: energy(2.91, 3),
      })
    }
    return rows
  })
  console.log(rows)
  for (const row of rows) {
    assert.equal(row.rooms, 2)
    assert(row.paused < 1e-8 && row.silent < 1e-8)
    assert(row.peak < 0.84 && row.monoRoll > 0.015 && row.monoPing > 0.015)
    assert(row.last > 0.65 && row.last <= 1.27)
  }
  console.log('PASS stereo reflections, pause, mono fold and paired burst ceiling')
} finally {
  await b.close()
}
