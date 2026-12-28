import assert from 'node:assert/strict'
import fs from 'node:fs'
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
const target = 'build/bomb16/'
fs.mkdirSync(target, { recursive: true })
const { p, b } = await launch()
try {
  await p.goto(pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => (qa.freeze = true))
  for (const [name, volume, pan, mode, rate] of [
    ['mono', 2, 0, 1, 44100],
    ['headphones', 2, -5, 1, 48000],
    ['flood', 3, 7, 6, 48000],
    ['mute', 0, 0, 1, 44100],
    ['dual', 2, 0, 2, 44100],
    ['low', 1, 0, 1, 44100],
  ]) {
    const result = await p.evaluate(
      async (volume, x, mode, sr) => {
        const ctx = new OfflineAudioContext(2, Math.ceil(sr * 2.5), sr)
        for (let i = 0; i < mode; i++)
          qa.synth(ctx, 'bomb', { x, z: 0, manual: i + 1, slot: i % 2 }, volume, mode === 2 ? 0 : i * 0.076)
        const clip = await ctx.startRendering()
        const l = clip.getChannelData(0),
          r = clip.getChannelData(1)
        const data = new Float32Array(l.length * 2)
        let peak = 0,
          ls = 0,
          rs = 0
        for (let i = 0; i < l.length; i++) {
          data[i * 2] = l[i]
          data[i * 2 + 1] = r[i]
          peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
          ls += l[i] * l[i]
          rs += r[i] * r[i]
        }
        const bytes = new Uint8Array(data.buffer)
        let raw = ''
        for (let i = 0; i < bytes.length; i += 8192)
          raw += String.fromCharCode(...bytes.subarray(i, i + 8192))
        function stats(t, end) {
          let mono = 0,
            diff = 0,
            hp = 0,
            low = 0,
            n = 0
          const decay = 1 - Math.exp((-2 * Math.PI * 220) / sr)
          for (let j = Math.floor(sr * t); j < Math.floor(sr * end); j++) {
            const mid = (l[j] + r[j]) * 0.5
            mono += mid * mid
            diff += ((l[j] - r[j]) * 0.5) ** 2
            low += decay * (mid - low)
            hp += (mid - low) ** 2
            n++
          }
          return [mono, diff, hp].map((v) => Number(Math.sqrt(v / n).toFixed(5)))
        }
        return {
          peak,
          ls,
          rs,
          onset: stats(0.052, 0.167),
          decay: stats(0.2, 0.6),
          tail: stats(0.6, 1.3),
          end: stats(2.4, 2.49),
          raw: btoa(raw),
        }
      },
      volume,
      pan,
      mode,
      rate,
    )
    const { raw, ...stats } = result
    console.log(name, stats)
    const buf = Buffer.from(raw, 'base64')
    fs.writeFileSync(target + name + '-' + rate + '.f32', buf)
    if (!volume) {
      assert.equal(stats.peak, 0)
      continue
    }
    assert.ok(Number.isFinite(stats.peak) && stats.peak > 0.15 && stats.peak < 0.84)
    assert.ok(stats.onset[0] > 0.075 && stats.onset[2] > 0.04, 'mono body and >220 Hz phone presence')
    assert.ok(stats.decay[0] > stats.tail[0] && stats.tail[0] > 0.0001)
    assert.ok(stats.decay[1] > 0.001, 'stereo tail')
    assert.deepEqual(stats.end, [0, 0, 0])
    if (name === 'headphones') assert.ok(stats.ls > stats.rs)
    if (name === 'dual')
      assert.ok(buf.equals(fs.readFileSync(target + 'mono-44100.f32')), 'deduplicate simultaneous discharges')
  }
  console.log('PASS VECTOR stereo, mono, volume, saturation, repeated and simultaneous discharges')
} finally {
  await b.close()
}
