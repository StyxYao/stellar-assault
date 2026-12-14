import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { b, p } = await launch()
try {
  const results = []
  for (const file of [
    '../stellar-assault-3d-alpha8/release/Stellar-Assault-3D.html',
    'release/Stellar-Assault-3D.html',
  ]) {
    if (!fs.existsSync(file)) continue
    await p.goto(pathToFileURL(file).href + '#qa')
    const out = await p.evaluate(async () => {
      qa.freeze = true
      const rate = 44100,
        c = new OfflineAudioContext(2, rate * 10, rate)
      await qa.samples(c)
      const a = { id: 12, x: 0, z: 28, kind: 2, type: 0 }
      const play = (k, t, extra = {}) => qa.synth(c, k, { ...a, ...extra }, 2, t)
      play('impact', 0.125)
      play('impact', 1.25, { guarded: true })
      play('explode', 2.5)
      for (let i = 0; i < 16; i++) {
        play('explode', 5 + Math.floor(i / 4) * 0.088, { id: i, silentTail: i % 4 !== 0 })
        play('shot', 5 + i * 0.12)
      }
      play('voice', 6, { line: 17 })
      play('warning', 6.65, { type: 2 })
      play('break', 7.8)
      const raw = await c.startRendering(),
        l = raw.getChannelData(0),
        r = raw.getChannelData(1)
      function check(start, end) {
        let peak = 0,
          delay = null,
          power = 0,
          count = 0
        for (let i = Math.round(start * rate); i < end * rate; i++) {
          const v = Math.max(Math.abs(l[i]), Math.abs(r[i]))
          if (v > 0.005 && delay === null) delay = +(1000 * (i / rate - start)).toFixed(2)
          peak = Math.max(peak, v)
          power += v * v
          count++
        }
        return { peak: +peak.toFixed(3), onset: delay, rmsDB: +(10 * Math.log10(power / count)).toFixed(2) }
      }
      const voices = []
      if (ASSETS.radio0)
        for (let j = 0; j < 24; j++) {
          const data = Uint8Array.from(atob(ASSETS['radio' + j].split(',')[1]), (s) => s.charCodeAt(0))
          const a = await c.decodeAudioData(data.buffer)
          voices.push(
            a.duration > 0.5 && a.duration < 4.1 && a.getChannelData(0).some((v) => Math.abs(v) > 0.08),
          )
        }
      return {
        impact: check(0.125, 0.7),
        guard: check(1.25, 1.9),
        burst: check(2.5, 4.8),
        stack: check(5, 10),
        voices: voices.filter(Boolean).length,
      }
    })
    results.push(out)
    console.log(file, JSON.stringify(out))
  }
  const fresh = results.at(-1)
  assert.equal(fresh.voices, 0)
  assert.ok(
    [fresh.impact, fresh.guard, fresh.burst].every((r) => r.onset !== null && r.peak > 0.01) &&
      fresh.impact.onset < 17 &&
      fresh.guard.onset < 17 &&
      fresh.burst.onset < 17 &&
      fresh.stack.peak < 1,
  )
  fs.writeFileSync('build/audio.json', JSON.stringify(results))
} finally {
  await b.close()
}
