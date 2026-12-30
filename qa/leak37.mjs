// Isolate the two cues on the real game renderer, including rotated axes,
// simultaneous pilots and the frame after a pulse is removed.
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || /shader error|invalid_operation/i.test(m.text()))
    errors.push(m.text())
})
try {
  await p.goto(pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.freeze = true
    Object.assign(qa.store, { music: 0, sound: 0, quality: 2, cinema: false, shake: false })
    qa.act('fused28')
    const g = qa.game
    g.actors = [g.boss]
    Object.assign(g.boss, { guard: 0, crystal: true, windows: [], z: 36, x: 0, y: 0, fire: 1.3 })
    g.team.push({ ...g.team[0], slot: 1, code: 4 })
    g.traces.push([])
    for (const pilot of g.team) Object.assign(pilot, { z: 0, grace: 0, fire: 20 })
    g.anchorTime = g.timer - 10
    window.leakShot = (angle, stage, calm) => {
      Object.assign(qa.store, { calm, quality: calm ? 0 : 2 })
      g.opts.calm = calm
      if (stage === 0) {
        Object.assign(g.boss, {
          volley: Math.round((angle * 4) / Math.PI),
          fire: 1.18, windows: [],
        })
        g.shots.length = 0
        g.timer += .4
      }
      const controls = g.team.map((pilot) => {
        const side = pilot.slot ? 1 : -1
        pilot.x = stage === 0 ? side * 1.93 : side * 5.7 * Math.cos(angle)
        pilot.y = stage === 0 ? -1.12 : side * 3.4 * Math.sin(angle)
        if (stage===0) pilot.resonance37 = null
        return {tx:pilot.x, ty:pilot.y}
      })
      if (stage === 1) g.boss.fire = .001
      if (stage === 3) g.boss.windows[0].eta = .01
      for (let i=0; i<[0,15,18,15][stage]; i++) g.step(1/60, controls)
      const w=g.boss.windows[0]
      if(stage===1 && !(w?.hold37?.every(x=>x>0 && x<.38) && g.shots.some(x=>x.hostile)))
        throw Error('Expected a live pulse, progressing on both pilots')
      if(stage===2 && !(w?.taken37?.[0]===-1 && w.taken37[1]===1))
        throw Error('Expected both grants')
      if(stage===3 && (w || g.team.some(p=>p.resonance37?.side!==(p.slot?1:-1))))
        throw Error('Expected aftermath')
      const canvas = document.querySelector('#hud')
      const ctx = canvas.getContext('2d')
      const arcs = []
      const stroke = ctx.stroke
      ctx.stroke = function (...args) {
        arcs.push(this.strokeStyle)
        stroke.apply(this, args)
      }
      for (let i = 0; i < 4; i++)
        qa.render({ game: g, stage: 4, state: 'play', t: g.timer, dt: 1 / 60, settings: qa.store })
      qa.hud(g, 'play', 1 / 60, g.timer)
      ctx.stroke = stroke
      return ['#57edff', '#ffbb47'].map((colour) => arcs.filter((ink) => ink === colour).length)
    }
  })
  for (const [width, height, angle, calm] of [
    [1280, 720, 0, false],
    [844, 390, Math.PI * 0.75, false],
    [390, 844, Math.PI * 0.5, true],
  ]) {
    await p.setViewport({ width, height, deviceScaleFactor: 1 })
    for (let stage = 0; stage < 4; stage++) {
      const samples = await p.evaluate((...args) => leakShot(...args), angle, stage, calm)
      console.log(width, stage, samples)
      assert(samples.every((x) => x > 0))
      assert.deepEqual(errors, [])
      if (stage !== 3)
        writeFileSync(
          'build/leak37-' + width + '-' + stage + '.jpg',
          await p.screenshot({ type: 'jpeg', quality: 91 }),
        )
    }
  }
} finally {
  await b.close()
}
