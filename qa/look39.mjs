// Capture reference poses with identical geometry, camera clock and seeded effects.
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || /INVALID_OPERATION|shader error/i.test(m.text()))
    errors.push(m.text().slice(0, 1100))
})
const file = 'release/Stellar-Assault-3D.html',
  prefix = 'build/' + process.argv[2]
try {
  await p.setViewport({ width: +process.env.W || 1280, height: +process.env.H || 720, deviceScaleFactor: 1 })
  await p.evaluateOnNewDocument(() => {
    let seed = 341106
    Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  })
  await p.goto(pathToFileURL(file).href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.freeze = true
    qa.cost34 = location.hash.includes('profile')
    Object.assign(qa.store, { code: 0, cinema: false, sound: 0, music: 0, quality: 2, calm: false })
    qa.act('mode0')
    qa.act('timing28')
  })
  const shots = process.argv.slice(3).map((v) => {
    let [stage, t] = v.split(':').map(Number)
    return ['run', stage, 0, t]
  })
  for (const [type, stage, code, t] of shots) {
    const id = [type, stage, code, t].join('-')
    const row = await p.evaluate(
      async (type, stage, code, t) => {
        qa.store.code = code
        const g = Object.assign(
          qa.game,
          new qa.game.constructor({ stage, codes: [code], cinema: true }, () => {}),
        )
        Object.assign(g, { timer: t, travel: t * 36, entry: 0, nextWave: 999 })
        if (g.timer > 220) g.miniRun.cleared = g.miniRun.schedule.length
        const pilot = g.team[0]
        Object.assign(pilot, {
          grace: 0,
          x: -0.8,
          y: 0.3,
          level: 6,
          weapon: stage === 1 ? 2 : 0,
          weaponLock: true,
        })
        if (type === 'run') {
          g.timer -= 104 / 60
          g.wave = 7
          g.addWave()
          g.drop('power', 2, -0.3, 22)
          for (let i = 0; i < 104; i++) g.step(1 / 60, [{ tx: -1.4, ty: -0.4 }])
        }
        if (type === 'plasma') {
          for (let i = 0; i < 8; i++)
            g.shots.push({
              id: i + 1,
              hostile: true,
              kind: i,
              x: ((i % 4) - 1.5) * 2.1,
              y: i < 4 ? 0.4 : 2.5,
              z: 6,
              vx: 0,
              vy: 0,
              vz: -19,
              r: 0.49,
              startZ: 40,
            })
        }
        if (type === 'rail' || type === 'laser') {
          Object.assign(pilot, { level: 8, fire: 0, weapon: type === 'rail' ? 0 : 2 })
          for (let i = 0; i < 7; i++) g.step(1 / 60, [{}])
        }
        if (type === 'boss' || type === 'crystal' || type === 'fusion') {
          Object.assign(g, { timer: 360, travel: 11200 })
          g.spawnBoss()
          g.entry = 0
          Object.assign(g.boss, { z: 37, t: 20, deployed: true })
          if (type === 'crystal' || type === 'fusion') {
            g.hit(g.boss, 1e6)
            if (type === 'fusion') {
              g.warp = 9.99
              g.step(0.018)
              g.hit(g.boss, 1e6)
              if (!g.merging) throw Error('fusion')
            }
            if (g.phase !== 'rift') throw Error('no rift')
            if (t < 10) g.warp = t
            else {
              g.warp = 9.99
              g.step(0.018)
              g.timer += t - 10
            }
          }
        }
        const render = () =>
          qa.render({
            game: type === 'bay' ? null : g,
            state: type === 'bay' ? 'menu' : 'play',
            stage,
            code,
            t,
            dt: 1 / 60,
            settings: qa.store,
          })
        render()
        const sky = document.querySelector('#sky'),
          view = document.querySelector('#view')
        await sky.decode()
        for (let i = 0; i < 16; i++) render()
        const canvas = document.createElement('canvas')
        const W=innerWidth,H=innerHeight
        canvas.width = W
        canvas.height = H
        const c = canvas.getContext('2d')
        c.fillStyle = '#030716'
        c.fillRect(0, 0, W, H)
        const scale = Math.max(W / sky.naturalWidth, H / sky.naturalHeight)
        const m = new DOMMatrix(getComputedStyle(sky).transform)
        c.save()
        c.translate(W/2, H/2)
        c.transform(m.a, m.b, m.c, m.d, m.e, m.f)
        c.drawImage(
          sky,
          (-sky.naturalWidth * scale) / 2,
          (-sky.naturalHeight * scale) / 2,
          sky.naturalWidth * scale,
          sky.naturalHeight * scale,
        )
        c.restore()
        c.drawImage(view, 0, 0, W, H)
        const d = qa.diagnostics()
        return {
          png: canvas.toDataURL('image/png').split(',')[1],
          shadows: d.shadows,
          calls: d.calls,
          tri: d.triangles,
        }
      },
      type,
      stage,
      code,
      t,
    )
    fs.writeFileSync(prefix + '-' + id + '.png', Buffer.from(row.png, 'base64'))
    delete row.png
    console.log(id, JSON.stringify(row))
    assert.deepEqual(errors, [])
  }
} finally {
  await b.close()
}
