import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.evaluate(async () => {
    await document.fonts.ready
    qa.store.music = 0
    qa.store.sound = 0
    qa.store.shake = false
  })
  const shot = async (name) => {
    await p.screenshot({ path: 'qa/' + name + '.jpg', quality: 90 })
  }
  await new Promise((r) => setTimeout(r, 600))
  await shot('bay')
  await p.mouse.move(940, 320)
  await p.mouse.down()
  await p.mouse.move(1080, 310, { steps: 10 })
  await p.mouse.up()
  await p.evaluate(() => {
    qa.freeze = true
    qa.act('mode1')
    qa.act('start')
  })
  for (let stage = 0; stage < 5; stage++) {
    for (const [n, time] of [
      ['arrival', 1.43],
      ['destruction', 0.66],
    ]) {
      let result = await p.evaluate(
        async (stage, n, time) => {
          const g = qa.game
          let frame = () => {
            qa.render({ state: qa.state, game: g, t: 5, dt: 1 / 30, settings: qa.store, stage })
            qa.hud(g, qa.state, 1 / 30, 5)
          }
          if (n === 'arrival') {
            g.begin(stage)
            g.spawnBoss()
            for (let j = 0; j < 60 * time; j++) g.step(1 / 60)
          } else {
            g.entry = 0
            g.boss.z = 34
            g.hit(g.boss, 10000)
            for (let j = 0; j < 60 * time; j++) {
              g.step(1 / 60)
              if (!(j % 2)) frame()
            }
          }
          frame()
          await document.querySelector('#sky').decode()
          frame()
          return [g.phase, g.entry]
        },
        stage,
        n,
        time,
      )
      if (n === 'arrival') assert.ok(result[1] > 0)
      else assert.equal(result[0],stage===4?'rift':'exit')
      await shot('check' + stage + '-' + n)
    }
  }
  await p.evaluate(() => {
    qa.act('home')
    qa.act('mode0')
    qa.act('start')
    let g = qa.game
    g.begin(3)
    for (let j = 0; j < 222; j++) g.step(1 / 60, [{ focus: j === 205 }])
    qa.render({ state: qa.state, game: g, t: g.time, dt: 0.05, settings: qa.store, stage: 3 })
    qa.hud(g, qa.state, 0.05, g.time)
  })
  await shot('convoy')
  assert.deepEqual(errors, [])
  console.log('PASS five entrances, breakups, hangar and escort')
} finally {
  await b.close()
}
