import { readFileSync } from 'node:fs'
import { launch } from './base.mjs'
import { strike29 } from '../src/warning29.js'
import assert from 'node:assert/strict'
const plate = readFileSync(new URL('../src/plume32.js', import.meta.url), 'utf8').replace(/^export /gm, '')
const { b, p } = await launch()
try {
  // Isolate the warning from the game's mixer. Use the production function,
  // the browser's oscillators and envelopes, and no real audio device.
  await p.addScriptTag({ content: plate + '\n' + strike29.toString() })
  const rows = await p.evaluate(async () => {
    const rows = []
    for (const [type, volume] of [
      [0, 2],
      [1, 2],
      [2, 2],
      [2, 0],
    ]) {
      const rate = 48000
      const ctx = new OfflineAudioContext(2, rate * 1.3, rate)
      window.strike29(ctx, { type, x: 0 }, volume, ctx.destination)
      const samples = (await ctx.startRendering()).getChannelData(0)
      let energy = 0,
        peak = 0,
        last = 0
      for (let i = 0; i < samples.length; i++) {
        const a = Math.abs(samples[i])
        peak = Math.max(peak, a)
        energy += a * a
        if (a > 0.0001) last = i / rate
      }
      rows.push({
        type,
        volume,
        peak,
        rms: Math.sqrt(energy / samples.length),
        last,
      })
    }
    return rows
  })
  for (const row of rows) {
    if (!row.volume) assert.equal(row.peak, 0)
    else {
      assert(row.peak > 0.06 && row.peak < 0.25)
      assert(row.rms > 0.01)
      assert(row.last > 0.47 && row.last < 1.18)
    }
  }
  console.log('PASS Chrome warning strikes', rows)
} finally {
  await b.close()
}
