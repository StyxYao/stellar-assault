// A/B the same Web Audio graph with only the new pressure oscillators bypassed.
// No external audio, microphone or server. Measures pre-compressor peak and
// mono-compatible band energy. Device response is not modelled here.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'
import { launch } from './base.mjs'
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
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'fx',
})
const { b, p } = await launch()
try {
  await p.addScriptTag({ content: outputFiles[0].text })
  mkdirSync('build/sound40', { recursive: true })
  await p.exposeFunction('saveStereo', (part, data) => {
    writeFileSync('build/sound40/cue' + part + '.pcm', Buffer.from(data, 'base64'))
  })
  const rows = await p.evaluate(async () => {
    const rows = []
    for (const rate of [44100, 48000]) {
      // Render four stereo versions at exactly the same audio quantum and
      // sample offset. Comparing oscillators in adjacent seconds can introduce
      // phase differences when the sample rate is not divisible by 128.
      const ctx = new OfflineAudioContext(8, rate * 21, rate)
      const merger = ctx.createChannelMerger(8)
      merger.connect(ctx.destination)
      const lanes = Array.from({ length: 4 }, (_, i) => {
        const split = ctx.createChannelSplitter(2)
        split.connect(merger, 0, i * 2)
        split.connect(merger, 1, i * 2 + 1)
        return split
      })
      const clips = { gear35: fx.escapement35(ctx), ...fx.atmosphereBank(ctx) }
      fx.foley(ctx, clips)
      const create = ctx.createOscillator.bind(ctx)
      let bypass = false,
        count = 0
      ctx.createOscillator = () => {
        const node = create()
        if (bypass) node.connect = (dest) => dest
        count++
        return node
      }
      const cases = []
      for (const [leg, table] of [fx.portals36, fx.portals37].entries()) {
        for (const [stage, pair] of table.entries()) {
          for (const [arrival, timer] of pair.entries()) {
            const clock = cases.length
            cases.push({ clock, stage, leg, arrival })
            for (let take = 0; take < 4; take++) {
              const bus = { clips, dry: lanes[take] }
              const game = {
                stage,
                phase: 'run',
                spawnTime: 360,
                timer,
                opts: {},
                team: take === 2 ? [{}, {}] : [{}],
              }
              bypass = take === 0
              const time = clock
              const before = count
              for (let n = 0; n < 3; n++) fx.passage36(ctx, bus, game, 3, time + n / 60, take !== 3)
              if (count - before !== 3) throw Error('duplicate or missing pressure voice')
              fx.passage36(ctx, bus, null, 3, time + 0.68)
            }
          }
        }
      }
      const output = await ctx.startRendering()
      const lane = (n) => output.getChannelData(n)
      // Unnormalised stereo comparisons. A and B share exactly the same
      // generated source clips, gain and panning and differ only in pressure.
      if (rate === 48000)
        for (let i = 0; i < 20; i++) {
          const frames = Math.floor(rate * 0.94)
          const a = new Int16Array(frames * 2)
          for (let k = 0; k < frames; k++) {
            const fade = Math.min(1, (frames - k) / 960)
            for (let ch = 0; ch < 2; ch++)
              a[2 * k + ch] = Math.round(lane((i % 2) * 2 + ch)[Math.floor(i / 2) * rate + k] * 32767 * fade)
          }
          const b = new Uint8Array(a.buffer),
            chunks = []
          for (let j = 0; j < b.length; j += 16384)
            chunks.push(String.fromCharCode(...b.subarray(j, j + 16384)))
          await saveStereo(i, btoa(chunks.join('')))
        }
      // DFT bins over the first 200 ms. A 10 ms taper excludes discontinuities.
      const bins = []
      for (let hz = 35; hz <= 360; hz += 5) {
        if (hz > 95 && hz < 160) continue
        const n = rate / 5
        const a = new Float32Array(n),
          b = new Float32Array(n)
        for (let i = 0; i < n; i++) {
          const tap = Math.min(1, i / (rate * 0.01), (n - i) / (rate * 0.01))
          a[i] = tap * Math.cos((2 * Math.PI * hz * i) / rate)
          b[i] = tap * Math.sin((2 * Math.PI * hz * i) / rate)
        }
        bins.push({ a, b, id: hz < 100 ? 0 : 1 })
      }
      function energy(start, take) {
        const left = lane(take * 2),
          right = lane(take * 2 + 1)
        const e = [0, 0]
        for (const { a, b, id } of bins) {
          let x = 0,
            y = 0
          for (let i = 0; i < a.length; i++) {
            const mono = left[start + i] + right[start + i]
            x += a[i] * mono
            y += b[i] * mono
          }
          e[id] += x * x + y * y
        }
        return e
      }
      for (const row of cases) {
        const j = row.clock * rate
        const left = lane(2),
          right = lane(3),
          l0 = lane(0),
          r0 = lane(1),
          l2 = lane(4),
          r2 = lane(5)
        const old = energy(j, 0),
          now = energy(j, 1)
        const db = now.map((v, k) => 10 * Math.log10(v / old[k]))
        let peak = 0,
          soloDiff = 0,
          sideDiff = 0,
          tailDiff = 0
        for (let n = 0; n < rate * 0.65; n++) {
          const l = left[j + n],
            r = right[j + n]
          peak = Math.max(peak, Math.abs(l), Math.abs(r))
          soloDiff = Math.max(soloDiff, Math.abs(l - l2[j + n]), Math.abs(r - r2[j + n]))
          sideDiff = Math.max(sideDiff, Math.abs(l - r - (l0[j + n] - r0[j + n])))
          if (n > 0.56 * rate) tailDiff = Math.max(tailDiff, Math.abs(l - l0[j + n]))
        }
        const quiet = energy(j, 3)
        rows.push({
          ...row,
          rate,
          peak,
          lowDb: db[0],
          upperDb: db[1],
          quiet: quiet[0] / now[0],
          soloDiff,
          sideDiff,
          tailDiff,
        })
      }
    }
    return rows
  })
  mkdirSync('build/sound40', { recursive: true })
  writeFileSync('build/sound40/ab.json', JSON.stringify(rows, null, 2) + '\n')
  assert.equal(rows.length, 40)
  for (const row of rows) {
    const key = JSON.stringify(row)
    assert.ok(row.peak < 0.8, key)
    assert.ok(row.lowDb > 1, key)
    assert.ok(row.upperDb > 0, key)
    assert.ok(row.quiet < 0.45, key)
    assert.ok(row.soloDiff < 1e-4 && row.sideDiff < 1e-4 && row.tailDiff < 1e-4, key)
  }
  console.log('PASS 40 gate A/B tests at 44.1 and 48 kHz, solo/co-op, reduced effects, stereo and tails')
} finally {
  await b.close()
}
