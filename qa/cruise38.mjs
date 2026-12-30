import { pathToFileURL } from 'node:url'
// Run the actual Academy scenario. Measure presentation alongside the full HUD.
// Keep weapons silent so each angle can repeat even on the easiest difficulty.
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || /invalid_operation|shader error/i.test(m.text())) errors.push(m.text())
})
const output = []
try {
  for (const [w, h, quality, calm] of [
    [1280, 720, 2, false],
    [844, 390, 1, false],
    [390, 844, 0, true],
  ]) {
    await p.goto('about:blank')
    await p.setViewport({ width: w, height: h })
    await p.goto(pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href + '#qa')
    await p.waitForFunction(() => window.qa?.state === 'menu')
    await p.evaluate(
      (quality, calm) => {
        qa.freeze = true
        Object.assign(qa.store, { quality, calm, code: 0, cinema: true, sound: 0, music: 0, shake: false })
        qa.act('practice')
      },
      quality,
      calm,
    )
    await p.keyboard.press('Enter')
    const data = await p.evaluate(async () => {
      const g = qa.game,
        pilot = g.team[0]
      if (!g.boss?.crystal) throw Error('did not enter crystal')
      const hz = [],
        cpu = [],
        exposures = [],
        mem = [],
        shots = [],
        grants = []
      Object.assign(g.boss, { fire: 1.28, volley: 0 })
      Object.assign(pilot, { fire: 40, grace: 40 })
      let last = null
      for (let j = 0; j < 1000; j++) {
        const tick = await new Promise(requestAnimationFrame)
        if (j > 60) hz.push(tick - last)
        last = tick
        const t = performance.now()
        const boss = g.boss
        const angle = boss.windows?.[0]?.angle ?? (boss.volley * Math.PI) / 4
        const side = boss.volley % 2 ? 1 : -1
        const control = boss.windows?.[0]
          ? { tx: side * 5.7 * Math.cos(angle), ty: side * 3.4 * Math.sin(angle) }
          : { tx: 0, ty: 0 }
        g.step(1 / 60, [control])
        qa.render({ game: g, stage: 4, state: 'play', code: 0, t: g.timer, dt: 1 / 60, settings: qa.store })
        qa.hud(g, 'play', 1 / 60, g.timer)
        if (j > 60) cpu.push(performance.now() - t)
        if (j % 100 === 99) mem.push(qa.diagnostics().geometries)
        if (pilot.resonance37?.at === g.timer) grants.push(pilot.resonance37.side)
        if (j % 15 === 0) shots.push(g.shots.length)
        if (!boss.windows?.length && boss.fire <= 1.35 && boss.fire >= 0.5 && j % 10 === 0) {
          const a = (boss.volley * Math.PI) / 4
          const pts = [-1, 1].map((s) => qa.project(s * 5.7 * Math.cos(a), s * 3.4 * Math.sin(a), 0))
          const visible = pts.filter(([x, y]) => x > 0 && x < innerWidth && y > 0 && y < innerHeight).length
          exposures.push(visible)
        }
      }
      const rounded = (x) => Math.round(x * 10) / 10
      const pct = (a, k) => rounded(a.sort((x, y) => x - y)[Math.floor(a.length * k)])
      return {
        fps: rounded((1000 * hz.length) / hz.reduce((x, y) => x + y, 0)),
        p95: pct(hz, 0.95),
        cpu95: pct(cpu, 0.95),
        mem,
        grants,
        waves: g.boss.volley,
        shots: Math.max(...shots),
        sampleCount: exposures.length,
        atLeastOne: exposures.filter((x) => x > 0).length,
        both: exposures.filter((x) => x === 2).length,
      }
    })
    console.log(w, JSON.stringify(data))
    output.push({ w, h, quality, calm, ...data })
    assert.deepEqual(errors, [])
    assert.ok(data.waves >= 6 && data.shots >= 18)
    assert.ok(data.grants.includes(1) && data.grants.includes(-1))
    assert.ok(data.mem.at(-1) <= data.mem[4] + 5)
    assert.ok(data.sampleCount > 0)
  }
  writeFileSync(process.argv[3] || 'docs/qa38/cruise.json', JSON.stringify(output, null, 2) + '\n')
} finally {
  await b.close()
}
