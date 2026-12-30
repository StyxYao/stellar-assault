// Validate the four playable packs. No public deployment or outbound requests.
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = resolve('build/unpack401/Web'),
  types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript',
    '.jpg': 'image/jpeg',
    '.mp3': 'audio/mpeg',
    '.mp4': 'video/mp4',
    '.woff2': 'font/woff2',
  }
const server = createServer(async (req, res) => {
  try {
    const rel = new URL(req.url, 'http://127.0.0.1').pathname
    const file = resolve(dir, '.' + decodeURIComponent(rel))
    if (!file.startsWith(dir + sep) || !(await stat(file)).isFile()) throw Error()
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' })
    res.end(await readFile(file))
  } catch {
    res.writeHead(404)
    res.end()
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('response', (r) => {
  if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(r.url().slice(-85))
})
await p.setRequestInterception(true)
p.on('request', (r) => {
  if (/^https?:/.test(r.url()) && !r.url().startsWith('http://127.0.0.1:' + server.address().port + '/')) {
    errors.push('external')
    return r.abort()
  }
  r.continue()
})
try {
  for (const [key, file] of [
    ['Play', '00-启动游戏.html'],
    ['Chat', 'Stellar-Assault-Alpha40.1.html'],
    ['Chrome', 'Stellar-Assault-Alpha40.1.html'],
    ['Web', 'index.html'],
  ]) {
    const url =
      key === 'Web'
        ? 'http://127.0.0.1:' + server.address().port + '/index.html'
        : pathToFileURL('build/unpack401/' + key + '/' + file).href
    await p.goto(url)
    await p.waitForFunction(() => document.querySelector('#view') && document.body.innerText.length > 20)
    const final = p.url()
    await p.goto('about:blank')
    await p.goto(final + '#qa')
    await p.waitForFunction(() => window.qa?.state === 'menu')
    await p.evaluate(() => {
      Object.assign(qa.store, { quality: 1, cinema: false, sound: 0, music: 0 })
      qa.act('mode0')
      qa.act('start')
    })
    await p.waitForFunction(() => qa.state === 'play' && qa.game?.timer > 0.65)
    await p.screenshot({ path: 'build/pack' + key + '.jpg' })
    const check = await p.evaluate(() => [
      qa.game.stage,
      qa.game.team.length,
      document.querySelector('#view').width > 0,
    ])
    assert.deepEqual(check, [0, 1, true])
    assert.deepEqual(errors, [])
    console.log('PASS', key, 'menu and flight', check)
  }
} finally {
  await b.close()
  server.close()
}
