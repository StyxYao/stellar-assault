import { launch } from './base.mjs'
import assert from 'node:assert/strict'
const { b, p, go } = await launch()
const errors = [],
  network = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('request', (r) => {
  if (/^https?:/.test(r.url())) network.push(r.url().split('?')[0])
})
try {
  await p.setOfflineMode(true)
  await go('build/verify431/00-启动游戏.html')
  await p.waitForFunction(
    () =>
      location.pathname.endsWith('/release/Stellar-Assault-3D.html') &&
      !!document.querySelector('#ui button'),
  )
  const item = await p.evaluate(() => [document.title, document.querySelector('#ui').innerText.slice(0, 140)])
  assert.ok(item[1].length > 5)
  assert.deepEqual(network, [])
  assert.deepEqual(errors, [])
  console.log('PASS offline desktop entry, no HTTP requests', item)
} finally {
  await b.close()
}
