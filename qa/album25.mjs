import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 160))
})
try {
  await p.goto(pathToFileURL(process.env.ALBUM_PAGE || 'release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.click('[data-do=school]')
  await p.click('[data-do=gallery]')
  const saved = await p.evaluate(() => JSON.stringify(qa.store))
  await p.click('[data-do=albumStart]')
  await p.waitForFunction(() => qa.album25?.elapsed > 0.36, { timeout: 5000 })
  await p.keyboard.press('KeyP')
  const t = await p.evaluate(() => qa.album25.elapsed)
  await new Promise((r) => setTimeout(r, 260))
  assert.equal(await p.evaluate(() => qa.album25.elapsed), t)
  await p.click('[data-do=albumHold]')
  await p.evaluate(() => (qa.album25.elapsed = 4.48))
  await p.waitForFunction(() => qa.album25?.index === 1)
  await p.waitForFunction(() => qa.album25?.elapsed > 0.64)
  await p.click('[data-do=albumHold]')
  assert.equal(await p.evaluate(() => document.querySelector('#contact25')?.paused ?? true), true)
  await p.click('[data-do=albumNext]')
  for (let j = 2; j < 15; j++) {
    await p.waitForFunction((i) => qa.album25?.index === i && qa.album25.elapsed > 0.1, { timeout: 3500 }, j)
    await p.click('[data-do=albumNext]')
  }
  await p.waitForFunction(() => qa.state === 'gallery')
  assert.equal(await p.evaluate(() => qa.game), null)
  assert.equal(await p.evaluate(() => JSON.stringify(qa.store)), saved)
  await p.click('[data-do=albumStart]')
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(() => qa.state), 'gallery')
  assert.equal(await p.$('#contact25'), null)
  assert.deepEqual(errors, [])
  console.log('PASS album, auto advance, pause/resume, exit, 15 jumps and unchanged profile')
} finally {
  console.log(errors)
  await b.close()
}
