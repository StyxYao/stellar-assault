import { build } from 'esbuild'
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { musicGain } from '../src/level41.js'
const measured = {
  '00': [-14.6, -1.2],
  '01': [-14.3, -2.7],
  '02': [-14.2, -0.7],
  '03': [-14.2, -2.5],
  '04': [-14.5, -1.7],
  '05': [-14.3, -2.1],
  '06': [-14.8, -2.9],
  '07': [-13.7, -1.7],
  '08': [-14.8, -2.3],
  '09': [-14.5, -2.9],
  'bgm-a': [-17.4, -5.4],
  'bgm-b': [-17.4, -5.3],
  'bgm-boss2': [-15.2, -1.5],
  'bgm-boss3': [-16.0, -4.4],
  'bgm-boss4': [-15.9, -1.8],
  'bgm-boss5': [-16.8, -6.3],
  'bgm-c': [-17.4, -4.4],
  'bgm-encore1': [-17.9, -6.6],
  'bgm-encore2': [-17.8, -6.7],
  'bgm-encore3': [-17.9, -6.5],
  'bgm-ending-kaleidoscope': [-16.6, -4.8],
  'bgm-m': [-17.5, -6.4],
  'bgm-menu-m': [-17.0, -5.9],
  'bgm-menu-singularity': [-16.6, -5.1],
  'bgm-stage4': [-16.5, -3.4],
  'bgm-stage5': [-16.6, -4.6],
}
const result = {}
for (const [filename, [lufs]] of Object.entries(measured)) {
  const name = filename.startsWith('bgm-') ? filename.slice(4) : 'cue' + Number(filename)
  const gains = [0, 1, 2, 3].map((l) => musicGain(name, l))
  assert.ok(gains[0] === 0 && gains[1] > 0 && gains[1] < gains[2] && gains[2] < gains[3] && gains[3] < 1)
  result[name] = gains.slice(1).map((g) => lufs + 20 * Math.log10(g))
}
for (const a of Object.values(result)) a.forEach((v, i) => assert.ok(Math.abs(v - result.m[i]) < 0.01))
const dir = 'build/audio41/'
mkdirSync(dir, { recursive: true })
const { outputFiles } = await build({
  entryPoints: ['src/audio.js'],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'fx41',
})
const { b, p } = await launch()
try {
  await p.addScriptTag({ content: outputFiles[0].text })
  await p.exposeFunction('capture41', (name, data) => {
    const raw = Buffer.from(data, 'base64')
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
        '-b:a',
        '192k',
        dir + name + '.mp3',
      ],
      { input: raw },
    )
  })
  const stats = await p.evaluate(async () => {
    const cases = [
      ['silent', 'salvoImpact', { x: -4, z: 13 }],
      ['missile', 'salvoImpact', { x: -4, z: 13 }],
      ['shield', 'force', { repaired: true }],
      ['free', 'force', { repaired: false }],
      ['Vector', 'bomb', { type: 0 }],
      ['charge', 'spectacle41', { kind: 'charge', index: 1 }],
      ['burst', 'spectacle41', { kind: 'burst', index: 3 }],
      ['fall', 'spectacle41', { kind: 'fall', index: 2 }],
      ['heavy', 'explode', { big: true }],
      ['stress', 'salvoImpact', { x: -4, z: 13 }],
    ]
    const sr = 48000,
      n = sr * 3
    const ctx = new OfflineAudioContext(2, n * cases.length, sr)
    cases.forEach(([name, key, o], i) => {
      const time = i * 3
      if (name === 'stress') {
        for (let j = 0; j < 81; j++) fx41.synth(ctx, key, { x: ((j % 3) - 1) * 5, z: 14 }, 3, time + j / 120)
        fx41.synth(ctx, 'bomb', { type: 0 }, 3, time)
        fx41.synth(ctx, 'spectacle41', { index: 1, kind: 'burst' }, 3, time)
      } else fx41.synth(ctx, key, o, name === 'silent' ? 0 : 2, time)
    })
    const sound = await ctx.startRendering()
    const a = sound.getChannelData(0),
      b = sound.getChannelData(1)
    const rows = []
    for (const [idx, [name]] of cases.entries()) {
      const raw = new Int16Array(n * 2)
      let peak = 0,
        power = 0,
        tail = 0,
        stereo = 0
      for (let j = 0; j < n; j++) {
        const h = idx * n + j,
          l = a[h],
          r = b[h]
        peak = Math.max(peak, Math.abs(l), Math.abs(r))
        const e = (l * l + r * r) / 2
        power += e
        if (j > sr * 0.5) tail += e
        stereo += (l - r) ** 2
        raw[j * 2] = l * 32767
        raw[j * 2 + 1] = r * 32767
      }
      rows.push({
        name,
        peak,
        rms: Math.sqrt(power / n),
        tail: Math.sqrt(tail / n),
        side: Math.sqrt(stereo / n),
      })
      if (name !== 'silent' && name !== 'stress') {
        const bytes = new Uint8Array(raw.buffer)
        let text = ''
        for (let i = 0; i < bytes.length; i += 8192)
          text += String.fromCharCode(...bytes.subarray(i, i + 8192))
        await capture41(name, btoa(text))
      }
    }
    return rows
  })
  writeFileSync(dir + 'report.json', JSON.stringify({ measured, result, stats }, null, 2))
  for (const row of stats) {
    console.log(row.name, row.peak.toFixed(4), row.rms.toFixed(6), row.tail.toFixed(7))
    assert.ok(row.peak < 0.98)
    if (row.name === 'silent') assert.equal(row.peak, 0)
    else assert.ok(row.rms > 0.0004 && row.side > 0)
    if (['burst', 'fall', 'Vector'].includes(row.name)) assert.ok(row.tail > 0.00025)
  }
  console.log('PASS', Object.keys(result).length, 'music sources and', stats.length, 'SFX tests')
} finally {
  await b.close()
}
