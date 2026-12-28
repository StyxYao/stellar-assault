import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { launch } from './base.mjs'
import { edits, shotAt } from '../src/edits.js'
import { reelFor } from '../src/story.js'

const out = 'build/op25'
fs.mkdirSync(out, { recursive: true })
const shots = [0, 2, 4, 6, 8].map((i) =>
  edits[i].map(([start, name], k) => {
    const end = edits[i][k + 1]?.[0] ?? 12
    const t = (start + end) / 2
    assert.equal(shotAt(i, t).name, name)
    assert.ok(!['station', 'angel', 'clock'].includes(name))
    return { i, t, name, line: t > 8.25 && t < 11.5 ? reelFor(i, true)[4] : null }
  }),
)
for (const mod of ['cinema', 'coverage', 'passage22']) {
  assert.doesNotMatch(fs.readFileSync('src/' + mod + '.js', 'utf8'), /\bflagship\s*\(/)
}
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text().slice(0, 200))
})
try {
  await p.setViewport({ width: 960, height: 540 })
  await p.goto(
    pathToFileURL((process.env.CINE_ROOT || '.') + '/release/Stellar-Assault-3D.html').href + '#qa',
  )
  await p.waitForFunction(() => window.qa?.state === 'menu', { timeout: 15000 })
  const { sheet, missing } = await p.evaluate(async (shots) => {
    await document.fonts.ready
    qa.freeze = true
    Object.assign(qa.store, { quality: 2, calm: false })
    const view = document.querySelector('#view')
    const hud = document.querySelector('#hud')
    const ctx = hud.getContext('2d')
    const original = ctx.fillText.bind(ctx)
    const calls = []
    ctx.fillText = (text, ...args) => {
      calls.push(text)
      original(text, ...args)
    }
    const canvas = document.createElement('canvas')
    const w = 320,
      h = 180
    canvas.width = Math.max(...shots.map((row) => row.length)) * w
    canvas.height = shots.length * h
    const c = canvas.getContext('2d')
    const missing = []
    shots.forEach((row, y) =>
      row.forEach(({ i, t, line, name }, x) => {
        calls.length = 0
        qa.cinema({ i, t, success: true, codes: [i % 9, 4] }, qa.store)
        if (line && !calls.join('').includes(line)) missing.push({ i, t, line })
        for (const layer of [view, hud]) c.drawImage(layer, x * w, y * h, w, h)
        c.fillStyle = '#fff'
        c.fillText(name, x * w + 4, y * h + 11)
      }),
    )
    return { sheet: canvas.toDataURL('image/jpeg', 0.91).split(',')[1], missing }
  }, shots)
  fs.writeFileSync(out + '/shots.jpg', Buffer.from(sheet, 'base64'))
  assert.deepEqual(errors, [])
  assert.deepEqual(missing, [])
  console.log('PASS', shots.flat().length, 'opening shots', out + '/shots.jpg')
} finally {
  await b.close()
}
