import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
const { b, p } = await launch()
try {
  const { outputFiles } = await build({
    entryPoints: ['src/score.js'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'score33',
  })
  await p.addScriptTag({ content: outputFiles[0].text })
  for (const rate of [32000, 44100, 48000]) {
    const v = await p.evaluate(async (rate) => {
      const ctx = new OfflineAudioContext(2, rate * 5, rate)
      let loops = 0
      const make = ctx.createBufferSource.bind(ctx)
      ctx.createBufferSource = () => {
        const s = make()
        loops++
        return s
      }
      const p = { hp: 1, type: 0, z: 0, vx: 0, vy: 0 },
        g = { phase: 'run', team: [p, { ...p, type: 1 }] }
      const r = { active: true, sprint: 1, split: 0, yaw: 0.38, rise: 0.15 }
      score33.engine(ctx, g, 2, null, 0, 0)
      for (let i = 60; i < 180; i++) {
        r.yaw = i < 120 ? 0.38 : -0.38
        score33.engine(ctx, g, 2, r, 0, i / 60)
      }
      score33.engine(ctx, null, 2, null, 0, 3)
      score33.engine(ctx, g, 0, r, 1, 4)
      const buf = await ctx.startRendering()
      const channels = [buf.getChannelData(0), buf.getChannelData(1)]
      function power(time) {
        return channels.map((c) => {
          let sum = 0
          for (let j = 0; j < rate * 0.4; j++) sum += c[Math.floor(rate * time) + j] ** 2
          return Math.sqrt(sum / (rate * 0.4))
        })
      }
      return {
        rate,
        loops,
        idle: power(0.5),
        right: power(1.55),
        left: power(2.55),
        off: power(3.55),
        muted: power(4.55),
      }
    }, rate)
    console.log(JSON.stringify(v))
    assert.equal(v.loops, 1)
    assert.ok(v.right[1] > v.right[0] * 1.1 && v.left[0] > v.left[1] * 1.1)
    assert.ok(Math.min(v.right[1], v.left[0]) > v.idle[0] * 1.1)
    assert.ok(Math.max(...v.left, ...v.right) < 0.09)
    assert.ok(Math.max(...v.muted, ...v.off) < 1e-6)
  }
} finally {
  await b.close()
}
