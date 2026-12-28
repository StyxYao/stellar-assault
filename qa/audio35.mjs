import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'
import { launch } from './base.mjs'
import { assets } from './soundbank35.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `export { synth } from './src/audio.js'
      export { strike29 } from './src/warning29.js'
      export { overture } from './src/overture.js'
      export { escapement35 } from './src/gear35.js'
      export { samples } from './src/score.js'`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'fx35',
})
const { b, p } = await launch()
try {
  await p.addScriptTag({ content: outputFiles[0].text })
  const { stats, pcm, strokes } = await p.evaluate(async (assets) => {
    window.ASSETS = assets
    let seed = 2217
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const rate = 48000
    const strokes = []
    for (const [reel, offset] of [
      [3, 4.04],
      [8, 1.24],
      [9, 2.98],
      [8, 0],
    ]) {
      const transport = new OfflineAudioContext(2, rate, rate)
      const clip = fx35.escapement35(transport)
      const create = transport.createBufferSource.bind(transport)
      const events = []
      transport.createBufferSource = () => {
        const node = create()
        const start = node.start.bind(node)
        node.start = (...args) => {
          if (node.buffer === clip) events.push(args)
          start(...args)
        }
        return node
      }
      fx35.overture(transport, reel, offset, {
        sound: offset ? 2 : 0,
        music: 0,
      })
      strokes.push(events)
    }
    const ctx = new OfflineAudioContext(2, rate * 10, rate)
    await fx35.samples(ctx)
    const play = (k, t, dir = 1) => fx35.synth(ctx, k, { dir, weapon: 3, slot: 0, x: 0, z: 0 }, 2, t)
    const ping = (t, type) => fx35.strike29(ctx, { type, x: 0 }, 2, null, t)
    for (let i = 0; i < 3; i++) play('pendulum', 0.12 + i * 0.885)
    for (const t of [2.94, 3.39, 3.67, 3.95]) play('shot', t)
    ping(4.67, 0)
    play('perfect', 5.58, 1)
    ping(6.82, 1)
    play('perfect', 7.23, -1)
    for (let i = 0; i < 4; i++) play('shot', 8.24 + i * 0.26)
    ping(8.39, 2)
    play('perfect', 8.8)
    const buffer = await ctx.startRendering()
    const left = buffer.getChannelData(0),
      right = buffer.getChannelData(1)
    const stats = {}
    function measure(key, start, stop, hz) {
      let energy = 0,
        re = 0,
        im = 0
      const first = Math.round(rate * start),
        end = Math.round(rate * stop)
      for (let i = first; i < end; i++) {
        const mono = (left[i] + right[i]) * 0.5
        energy += mono * mono
        if (hz) {
          const phase = (Math.PI * 2 * i * hz) / rate
          re += mono * Math.cos(phase)
          im += mono * Math.sin(phase)
        }
      }
      stats[key] = hz ? (2 * Math.hypot(re, im)) / (end - first) : Math.sqrt(energy / (end - first))
    }
    measure('pawl', 0.125, 0.146)
    measure('housing', 0.234, 0.356, 81)
    measure('backstroke', 1.12, 1.239, 81 * 0.939)
    measure('chime', 4.69, 4.75, 2480)
    measure('reverb', 4.93, 5.08)
    measure('aircut', 5.582, 5.613)
    measure('boost', 5.78, 5.84, 1730)
    measure('burst', 8.39, 9.11)
    const data = new Int16Array(left.length * 2)
    let peak = 0
    for (let i = 0; i < left.length; i++) {
      peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
      data[i * 2] = Math.round(left[i] * 32767)
      data[i * 2 + 1] = Math.round(right[i] * 32767)
    }
    stats.peak = peak
    const bytes = new Uint8Array(data.buffer)
    let str = ''
    for (let i = 0; i < bytes.length; i += 16384) str += String.fromCharCode(...bytes.subarray(i, i + 16384))
    return { stats, strokes, pcm: btoa(str) }
  }, assets)
  console.table(stats)
  assert.deepEqual(
    strokes.map((s) => s.length),
    [4, 11, 1, 0],
  )
  assert(Math.abs(strokes[0][0][1] - 0.04) < 1e-6)
  assert(Math.abs(strokes[1][0][1] - 0.24 * 0.939) < 1e-6)
  assert(Math.abs(strokes[2][0][0] - 0.02) < 1e-6)
  assert(stats.peak < 0.97 && stats.pawl > 0.01 && stats.housing > 0.02 && stats.backstroke > 0.02)
  assert(stats.aircut > 0.02 && stats.chime > 0.015 && stats.reverb > 0.0003)
  assert(stats.boost > 0.0008 && stats.burst > 0.01)
  if (process.argv.includes('--preview')) {
    mkdirSync('docs/qa35', { recursive: true })
    execFileSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-f',
        's16le',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-i',
        'pipe:0',
        '-c:a',
        'libmp3lame',
        '-b:a',
        '224k',
        'docs/qa35/Audio35.mp3',
      ],
      { input: Buffer.from(pcm, 'base64') },
    )
  }
} finally {
  await b.close()
}
