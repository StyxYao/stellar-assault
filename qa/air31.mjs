import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { launch } from './base.mjs'
import { strike29 } from '../src/warning29.js'
const plate = readFileSync(new URL('../src/plume32.js', import.meta.url), 'utf8').replace(/^export /gm, '')
const { b, p } = await launch()
try {
  // Exercise the production router and buffer generator and shared reverb. No clips or music.
  const router = readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8')
    .replace(/^import .*$/gm, '')
    .replace(/^export /gm, '')
  await p.addScriptTag({
    content:
      plate +
      '\n' +
      router +
      '\n' +
      strike29.toString() +
      '\nfunction master(ctx){return ctx.destination} function effects(){throw Error("extra voice")}',
  })
  const rows = await p.evaluate(async () => {
    const rate = 48000
    const rows = []
    for (const sound of ['ping', 'perfect', 'roll'])
      for (const volume of [0, 1, 2, 3])
        for (const dir of [-1, 1]) {
          let seed = 917
          Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
          const ctx = new OfflineAudioContext(2, rate * 1.5, rate)
          const actor = { x: 0, type: 0, dir, perfect: 0.52 }
          const t = 0.02
          if (sound === 'ping') window.strike29(ctx, actor, volume, ctx.destination, t)
          else window.synth(ctx, sound, actor, volume, t)
          const audio = await ctx.startRendering()
          const [l, r] = [0, 1].map((i) => audio.getChannelData(i))
          const rms = (data, a, b) => {
            const s = data.slice(Math.round(a * rate), Math.round(b * rate))
            return Math.sqrt(s.reduce((v, x) => v + x * x, 0) / s.length)
          }
          const crosses = (a, b) => {
            let n = 0
            for (let i = Math.round(a * rate); i < Math.round(b * rate); i++)
              if (l[i - 1] < 0 && l[i] >= 0) n++
            return n / (b - a)
          }
          const [from, to] = dir < 0 ? [r, l] : [l, r]
          rows.push({
            sound,
            volume,
            dir,
            peak: Math.max(Math.max(...l.map(Math.abs)), Math.max(...r.map(Math.abs))),
            before: rms(l, 0, t) + rms(r, 0, t),
            after: rms(l, 1.35, 1.5) + rms(r, 1.35, 1.5),
            bloom: rms(l, 0.26, 0.34) + rms(r, 0.26, 0.34),
            room: rms(l, 0.58, 0.66) + rms(r, 0.58, 0.66),
            attack: rms(from, t, t + 0.008),
            other: rms(to, t, t + 0.008),
            tail: rms(to, 0.065, 0.1),
            back: rms(from, 0.065, 0.1),
            hz: crosses(0.06, 0.12),
            onsetHz: crosses(0.023, 0.034),
          })
        }
    return rows
  })
  for (const row of rows) {
    const { volume, sound, peak, attack, other, tail, back, before, after, hz, onsetHz, dir } = row
    assert.equal(before, 0)
    assert(after < 1e-10) // FFT roundoff after the end of the finite impulse
    if (!volume || sound === 'roll') {
      assert.equal(peak, 0)
      continue
    }
    assert(row.bloom > 0.0006 && row.room > 0.00004 && row.bloom > row.room)
    assert(peak < 0.98 && attack > 0.012)
    if (volume > 1) {
      const prev = rows.find((r) => r.volume === volume - 1 && r.dir === dir && r.sound === sound)
      assert(peak > prev.peak * 1.2)
    }
    if (sound === 'ping') assert(Math.abs(hz - 2480) < 20)
    else {
      assert(attack > 1.6 * other && tail > back * 2 && tail > 0.009)
      assert(onsetHz > hz * 1.45)
    }
  }
  console.log(
    'PASS Chrome Web Audio',
    rows.filter((r) => r.volume === 2 && r.dir === 1 && r.sound !== 'roll'),
  )
} finally {
  await b.close()
}
