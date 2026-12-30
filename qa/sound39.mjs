// Run a full-resolution Web Audio render without a live audio device or server.
import assert from 'node:assert/strict'
import { launch } from './base.mjs'
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export {foley} from './src/foley.js'
    export {atmosphereBank} from './src/tides.js'
    export {escapement35} from './src/gear35.js'
    export {passage36} from './src/passage36.js'
    export {portals36,portals37} from './src/transit36.js'
  `,
  },
  format: 'iife',
  globalName: 'fx',
  bundle: true,
  write: false,
})
const { b, p } = await launch()
try {
  await p.addScriptTag({ content: outputFiles[0].text })
  const result = await p.evaluate(async () => {
    const rate = 48000
    const rows = []
    for (let stage = 0; stage < 5; stage++) {
      const ctx = new OfflineAudioContext(2, rate * 46, rate)
      const clips = { gear35: fx.escapement35(ctx), ...fx.atmosphereBank(ctx) }
      fx.foley(ctx, clips)
      const create = ctx.createBufferSource.bind(ctx)
      let count = 0
      ctx.createBufferSource = () => {
        count++
        return create()
      }
      const desk = () => ({ clips, dry: ctx.destination })
      const game = { stage, phase: 'run', spawnTime: 360, opts: {} }
      const scenes = [
        [54, 57, 54, 55, 57],
        [238, 241, 235, 238, 254],
      ]
      const samples = []
      let clock = 0
      for (let leg = 0; leg < 2; leg++) {
        const [enter, leave] = (leg ? fx.portals37 : fx.portals36)[stage]
        for (const [event, at] of [
          ['incident', scenes[leg][stage]],
          ['enter', enter],
          ['leave', leave],
        ]) {
          const bus = desk(),
            far = event === 'incident'
          const before = count
          const lead = far ? 4.1 : 1.5
          const hit = clock + lead
          // 25 Hz snapshots, repeated frames and one pause at the impact.
          for (let i = far ? -100 : -34; i <= 9; i++) {
            game.timer = at + i / 25
            const t = hit + i / 25
            fx.passage36(ctx, bus, game, 3, t)
            const voices = count
            fx.passage36(ctx, bus, game, 3, t)
            if (i === 4) {
              fx.passage36(ctx, bus, null, 3, t)
              fx.passage36(ctx, bus, game, 3, t)
            }
            if (count !== voices) throw Error('repeated edge')
          }
          samples.push({ stage, leg, event, hit, voices: count - before })
          clock += lead + 3.4
        }
      }
      // No backlog of impacts after an unsupported scene, seek or mute.
      const limit = count
      for (const timer of [scenes[0][stage] - 0.5, scenes[0][stage], scenes[0][stage] + 0.35]) {
        fx.passage36(ctx, desk(), { ...game, timer }, 0, clock)
        fx.passage36(ctx, desk(), { ...game, timer }, 3, clock, false)
        fx.passage36(ctx, desk(), { ...game, timer, boss: {} }, 3, clock)
        fx.passage36(ctx, desk(), { ...game, timer, opts: { mode: 1 } }, 3, clock)
        if (timer > scenes[0][stage]) fx.passage36(ctx, desk(), { ...game, timer }, 3, clock)
      }
      if (limit !== count) throw Error('unexpected scene')
      // Compare the exact same entry marker in full, reduced and muted modes.
      const marker = { ...game, timer: fx.portals36[stage][0] }
      for (const [index, volume, scenery] of [
        [0, 3, true],
        [1, 3, false],
        [2, 0, true],
      ]) {
        const bus = desk()
        fx.passage36(ctx, bus, marker, volume, clock + index, scenery)
        fx.passage36(ctx, bus, null, volume, clock + index + 0.4, scenery)
      }
      const output = await ctx.startRendering(),
        left = output.getChannelData(0),
        right = output.getChannelData(1)
      const energy = [0, 1, 2].map((index) => {
        let e = 0
        for (let n = Math.round(rate * (clock + index)); n < rate * (clock + index + 0.35); n++)
          e += left[n] ** 2 + right[n] ** 2
        return e
      })
      if (!(energy[1] < energy[0] * 0.5 && energy[1] > 0 && energy[2] < 1e-7))
        throw Error('volume or reduced FX test: ' + energy.join(','))
      for (const row of samples) {
        let peak = 0,
          offset = 0,
          l = 0,
          r = 0,
          lead = 0,
          floor = 0
        const bin = Math.round(rate * row.hit)
        for (let i = -rate; i < rate; i++) {
          const a = left[bin + i],
            b = right[bin + i],
            value = Math.max(Math.abs(a), Math.abs(b))
          if (value > peak) {
            peak = value
            offset = i / rate
          }
          if (i < 0) lead = Math.max(lead, value)
          if (i < 0 && i > -0.026 * rate) floor = Math.max(floor, value)
          if (i >= 0 && i < 0.065 * rate) {
            l += a * a
            r += b * b
          }
        }
        rows.push({ ...row, peak, offset, lead, floor, pan: (r - l) / (r + l) })
      }
    }
    return rows
  })
  mkdirSync('build/sound39', { recursive: true })
  writeFileSync('build/sound39/checks.json', JSON.stringify(result, null, 2) + '\n')
  for (const row of result) {
    const why = JSON.stringify(row)
    assert.ok(row.voices >= 4 && row.voices <= 8, why)
    assert.ok(row.peak > 0.05 && row.peak < 0.87, why)
    assert.ok(row.offset >= 0 && row.offset < 0.18, why)
    assert.ok(row.lead > 0.01, why)
    if (row.event === 'incident') assert.ok(row.pan * (row.leg ? 1 : -1) > 0.04, why)
    else assert.ok(row.floor < 0.001, why)
  }
  assert.equal(result.length, 30)
  console.log(
    'PASS 20 gate crossings + 10 background events, 48 kHz stereo, duplicate/seek/mute checks',
  )
} finally {
  await b.close()
}
