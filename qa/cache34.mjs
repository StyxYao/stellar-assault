import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('INVALID_OPERATION')) errors.push(m.text().slice(0, 280))
})
try {
  await p.setOfflineMode(true)
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(
    pathToFileURL(process.env.SA_ALLOC ? 'build/audit34.html' : 'release/Stellar-Assault-3D.html').href +
      '#qa',
  )
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.freeze = true
    Object.assign(qa.store, { code: 0, cinema: false, sound: 0, music: 0, quality: 2 })
    qa.act('mode0')
    qa.act('timing28')
  })
  const counts = []
  for (let cycle = 0; cycle < 3; cycle++)
    for (let stage = 0; stage < 5; stage++) {
      const row = await p.evaluate(async (stage) => {
        const codes = [[0], [3, 6], [7, 4], [8], [2, 5]][stage]
        Object.assign(qa.store, { code: codes[0], view: stage % 4 })
        const g = Object.assign(
          qa.game,
          new qa.game.constructor({ stage, codes, cinema: false }, qa.game.notify),
        )
        const result = {
          sim: 0,
          frames: 0,
          shots: 0,
          curves: 0,
          drops: 0,
          actors: 0,
          peakGeometry: 0,
          err: 0,
          over: 0,
          guard: 0,
        }
        const check = (o, xyz, r) => {
          if (!xyz || !o) throw Error('missing ' + g.timer)
          const { x, y, z } = o,
            cos = Math.cos(r.bank),
            sin = Math.sin(r.bank),
            f = 1 + 0.023 * z,
            d = z * (1 - 31.2 / (52 + Math.max(0, z)))
          const expected = [(cos * x - sin * y) * f + d * r.yaw, (sin * x + cos * y) * f + d * r.rise, -z]
          const error = Math.hypot(...expected.map((value, i) => value - xyz[i]))
          if (!(error < 0.00003))
            throw Error('alignment ' + JSON.stringify({ time: g.timer, x, y, z, expected, xyz, error }))
          result.err = Math.max(result.err, error)
        }
        for (let i = 0; i < 25800 && !g.boss; i++) {
          const inputs = g.team.map((a, k) => {
            a.hp = a.max
            a.level = 6
            a.weaponLock = true
            if (i % 640 === 0) a.weapon = (i / 640 + stage + k) % 4
            const t = i / 60
            return {
              tx: 4.6 * Math.sin(0.73 * t + 3 * k),
              ty: 2.1 * Math.sin(1.05 * t + k),
              roll: i % 229 === k * 44,
              trim: Math.sin(0.41 * t),
              bomb: i % 1320 === 80 + k * 60,
              focus: i % 4200 === 310,
            }
          })
          g.step(1 / 60, inputs)
          result.sim++
          if (g.phase !== 'run') throw Error('phase ' + g.phase + ' at ' + g.timer)
          if (i % (globalThis.alloc34 ? 48 : 12) !== 0 && !g.boss) continue
          qa.render({
            game: g,
            state: 'play',
            stage,
            code: codes[0],
            t: i / 60,
            dt: 1 / 60,
            settings: qa.store,
          })
          qa.hud(g, 'play', 1 / 60, g.timer)
          const r = qa.course(g, qa.store.calm),
            a = qa.formation33(g)
          if (g.boss && r.active) throw Error('active during boss arrival')
          if (!g.boss) {
            for (const pilot of g.team) {
              check(pilot, a.pilots[pilot.slot]?.pos, r)
              if (pilot.odT > 0) result.over++
              if (pilot.guard33) result.guard++
            }
            if (g.drops.length) {
              check(g.drops[0], a.drop?.pos, r)
              result.drops++
            }
            const enemy = g.actors[0]
            if (enemy && a.enemy) {
              const pos = a.enemy.pos
              pos[2] += (enemy.flash || 0) * 4.2
              check(enemy, pos, r)
              result.actors++
            }
            const h = g.shots.find((s) => s.hostile && !s.dead)
            if (h) {
              check(h, a.incoming, r)
              result.shots++
            }
            if (Math.abs(r.yaw) > 0.1) result.curves++
          }
          result.frames++
          result.peakGeometry = Math.max(result.peakGeometry, qa.diagnostics().geometries)
          if (result.frames % 15 === 0) await new Promise(requestAnimationFrame)
        }
        if (
          !g.boss ||
          result.curves < (globalThis.alloc34 ? 25 : 130) ||
          result.shots < 20 ||
          result.drops < 20
        )
          throw Error('coverage ' + JSON.stringify(result))
        if (globalThis.alloc34) {
          const bins = {}
          for (const name of alloc34.values()) bins[name] = (bins[name] || 0) + 1
          const previous = (globalThis.hist34 ??= [])[stage]
          hist34[stage] = bins
          return previous
            ? Object.keys({ ...previous, ...bins })
                .map((n) => [(bins[n] || 0) - (previous[n] || 0), n])
                .filter(([v]) => v !== 0)
            : []
        }
        return { ...result, time: g.timer, boss: g.boss.kind }
      }, stage)
      console.log(stage, row)
      if (process.env.SA_ALLOC) {
        if (cycle === 2) assert.deepEqual(row, [])
      } else {
        counts.push(row.peakGeometry)
        if (cycle === 2)
          assert.ok(row.peakGeometry <= counts[5 + stage], 'growing geometry cache at stage ' + stage)
      }
      assert.deepEqual(errors, [])
    }
} finally {
  await b.close()
}
