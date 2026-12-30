import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { launch } from './base.mjs'
const { outputFiles } = await build({
  stdin: {
    contents: `export { synth } from './src/audio.js'
 export { engine,connectScore } from './src/score.js'
 export { overture,prepareCue } from './src/overture.js'`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'sound42',
})
const cues = Object.fromEntries(
  Array.from({ length: 10 }, (_, i) => [
    'cue' + i,
    'data:audio/mpeg;base64,' + readFileSync('art/cues/0' + i + '.mp3').toString('base64'),
  ]),
)
const { b, p } = await launch()
try {
  await p.addScriptTag({ content: outputFiles[0].text })
  const result = await p.evaluate(async (cues) => {
    window.ASSETS = cues
    const sr = 48000
    const monoDb = (x) => 10 * Math.log10(Math.max(1e-12, x))
    function meter(buffer, lo, hi) {
      const left = buffer.getChannelData(0),
        right = buffer.getChannelData(1)
      const n = Math.round(hi * sr),
        j = Math.round(lo * sr),
        a = 1 - Math.exp((-Math.PI * 2 * 185) / sr)
      let peak = 0,
        body = 0,
        phone = 0,
        air = 0,
        filter = 0,
        filter2 = 0,
        side = 0
      for (let k = j; k < n; k++) {
        const l = left[k],
          r = right[k],
          mid = (l + r) * 0.5
        peak = Math.max(peak, Math.abs(l), Math.abs(r))
        body += mid * mid
        // Two high-pass sections at 185 Hz after mono fold-down.
        filter += a * (mid - filter)
        filter2 += a * (mid - filter - filter2)
        const v = mid - filter - filter2
        phone += v * v
        side += ((l - r) * 0.5) ** 2
      }
      return {
        peak,
        mono: monoDb(body / (n - j)),
        phone: monoDb(phone / (n - j)),
        side: monoDb(side / (n - j)),
      }
    }
    const result = { scenes: [], films: [] }
    // One real film cue per scene, at maximum level and all FX active.
    for (let i = 0; i < 10; i++) {
      const n = i === 9 ? 15 : 12
      const c = new OfflineAudioContext(2, sr * n, sr)
      await sound42.prepareCue(c, i)
      sound42.overture(c, i, 0, { music: 3, sound: 3, rescued: true }, 0)
      await Promise.resolve()
      result.films.push(meter(await c.startRendering(), 0, n))
    }
    const ctx = new OfflineAudioContext(2, sr * 106, sr)
    const create = ctx.createWaveShaper.bind(ctx)
    let control = false
    ctx.createWaveShaper = () => {
      const node = create(),
        connect = node.connect.bind(node)
      node.connect = (...args) => {
        if (control && node.curve?.length === 1025) node.curve = new Float32Array(1025)
        return connect(...args)
      }
      return node
    }
    for (let j = 0; j < 10; j++) {
      control = j >= 5
      for (const [kind, time] of [
        ['charge', 0],
        ['burst', 3.17],
        ['fall', 5.95],
      ])
        sound42.synth(ctx, 'spectacle41', { kind, index: j % 5 }, 2, j * 10 + time)
    }
    control = false
    const cue = await sound42.prepareCue(ctx, 1)
    const src = ctx.createBufferSource(),
      level = ctx.createGain()
    level.gain.value = 0.54
    src.buffer = cue
    src.connect(level)
    ctx.createMediaElementSource = () => level
    sound42.connectScore(ctx, { src: 'data:audio/mp3;base64,' }, 'm')
    src.start(100)
    src.stop(102.5)
    for (let j = 0; j < 90; j++) {
      if (j === 20) sound42.synth(ctx, 'bomb', {}, 3, 100 + j / 120)
      if (j === 30) sound42.synth(ctx, 'explode', { big: true }, 3, 100 + j / 120)
      sound42.synth(ctx, 'salvoImpact', { x: ((j % 3) - 1) * 6, z: 14 }, 3, 100 + j / 120)
    }
    sound42.synth(ctx, 'spectacle41', { kind: 'charge', index: 0 }, 2, 103)
    sound42.engine(ctx, null, 2, null, 0, 104)
    const r = await ctx.startRendering()
    for (let i = 0; i < 5; i++) {
      const t = i * 10,
        at = t + (i === 4 ? 6.14 : 3.17)
      const a = meter(r, at, at + 0.47),
        ref = meter(r, at + 50, at + 50.47)
      const pres = meter(r, at - 0.21, at)
      result.scenes.push({
        index: i,
        ...meter(r, t, t + 9.6),
        attack: a.phone,
        contrast: a.phone - pres.phone,
        phoneGain: a.phone - ref.phone,
        early: meter(r, at, at + 0.065).peak,
      })
    }
    result.dense = meter(r, 100, 102.5)
    result.skip = meter(r, 105, 106)
    return result
  }, cues)
  mkdirSync('build/audio42', { recursive: true })
  writeFileSync('build/audio42/report.json', JSON.stringify(result, null, 2))
  for (const o of result.scenes)
    console.log(
      o.index,
      ...Object.values(o)
        .slice(1)
        .map((v) => v.toFixed(3)),
    )
  console.log(
    'films',
    ...result.films.map((a) => a.peak.toFixed(3)),
    'dense',
    result.dense.peak,
    'skip',
    result.skip.peak,
  )
  for (const row of [...result.films, ...result.scenes, result.dense]) {
    assert.ok(row.peak < 0.98 && row.peak > 0.1)
    assert.ok(row.phone > -48 && row.side > -56)
  }
  for (const row of result.scenes) {
    assert.ok(row.attack > -36 && row.early > 0.07)
  }
  assert.ok(result.skip.peak < 0.001)
  assert.ok(result.scenes.reduce((s, r) => s + r.phoneGain, 0) > 0)
  console.log(
    'PASS 10 reels, 5 witness events, mono high-pass A/B, rail of 90 hits + Vector + rupture, interrupted scene',
  )
} finally {
  await b.close()
}
