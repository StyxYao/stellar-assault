import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch()
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.evaluate(() => {
    qa.freeze = true
    qa.store.shake = false
    qa.store.cinema = false
  })
  for (const [width, height] of [
    [1280, 720],
    [1024, 768],
    [390, 844],
  ]) {
    await p.setViewport({ width, height })
    console.log(
      width,
      await p.evaluate(() => {
        let data = []
        for (let duo of [false, true]) {
          qa.act('home')
          if (!!document.querySelector('[data-do=pilot]') !== duo) qa.act('team')
          qa.act('start')
          const g = qa.game
          g.timer = 3
          g.spawnBoss()
          g.boss.z = 34
          for (let view = 0; view < 4; view++) {
            qa.store.view = view
            let min = [1, 1],
              max = [0, 0]
            for (let a of [-1, 1])
              for (let b of [-1, 1])
                for (let z of [0, 9]) {
                  const p = g.team[0]
                  Object.assign(p, { x: a * 7.6, y: b * 3.7, z })
                  qa.render({ state: 'play', game: g, t: 3, dt: 2, settings: qa.store, stage: 0 })
                  const [u, v] = qa.project(p.x, p.y, p.z)
                  if (!(u > 0 && v > 0 && u < innerWidth && v < innerHeight))
                    throw new Error('Outside viewport')
                  min[0] = Math.min(min[0], u / innerWidth)
                  min[1] = Math.min(min[1], v / innerHeight)
                  max[0] = Math.max(max[0], u / innerWidth)
                  max[1] = Math.max(max[1], v / innerHeight)
                }
            data.push([duo ? 2 : 1, view, ...[...min, ...max].map((v) => Math.round(v * 100))].join('/'))
          }
        }
        return data
      }),
    )
  }
} finally {
  await b.close()
}
