import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 350))
})
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  for (const id of ['school', 'gallery', 'watchAll']) await p.click('[data-do=' + id + ']')
  await p.evaluate(() => {
    const start = performance.now(),
      frames = []
    let prev = start
    window.live = { start, frames }
    function loop(t) {
      if (!qa.cut) {
        live.elapsed = (t - start) / 1000
        return
      }
      if (t > prev) (frames[qa.cut.i] ??= []).push(t - prev)
      prev = t
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  })
  for(let j=0;j<170;j++){
    if(await p.evaluate(()=>live.elapsed))break
    await new Promise(r=>setTimeout(r,1000))
  }
  const result = await p.evaluate(() => [
    qa.state,
    live.elapsed,
    live.frames.map((f) => [
      f.length,
      Math.round(f.sort((a, b) => a - b)[Math.floor(f.length * 0.95)] * 10) / 10,
      Math.max(...f),
    ]),
  ])
  console.log(JSON.stringify(result))
  assert.equal(result[2].length, 10)
  assert.equal(result[0], 'gallery')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
