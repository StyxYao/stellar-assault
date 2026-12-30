// Record navigation, first real menu draw and dispatch separately. No timing
// hooks in the game or changes to render settings. Fresh Chrome per sample.
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const name = process.argv[2] || 'cold'
const data = []
for (const file of ['release/Stellar-Assault-3D.html', 'build/site/index.html']) {
  for (const frames of [0, 1, 12, 54]) {
    const { b, p } = await launch()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    try {
      await p.setViewport({ width: 1920, height: 1080 })
      await p.evaluateOnNewDocument(() => {
        const now = () => +performance.now().toFixed(2)
        const orig = window.requestAnimationFrame.bind(window)
        const tr = (window.clock431 = { menu: null, dispatch: null, frames: [], boot: null })
        const obs = new MutationObserver(() => {
          if (document.querySelector('#ui button') && tr.menu == null) {
            tr.menu = now()
            obs.disconnect()
          }
        })
        obs.observe(document, { childList: true, subtree: true })
        window.requestAnimationFrame = (cb) => {
          if (!tr.boot) tr.boot = now()
          return orig((t) => {
            const start = now()
            cb(t)
            const cost = now() - start
            if (cost > 0.5 || tr.frames.length < 10) tr.frames.push([+t.toFixed(2), start, +cost.toFixed(2)])
          })
        }
        window.clockStep431 = async (n) => {
          const frame = () => new Promise((r) => orig(r))
          const wait = async (n) => {
            for (let i = 0; i < n; i++) await frame()
          }
          while (window.qa?.state !== 'menu') await frame()
          tr.ready = now()
          Object.assign(qa.store, {
            code: 1,
            quality: 2,
            cinema: false,
            calm: false,
            open: 4,
            music: 0,
            sound: 0,
          })
          qa.act('mode0')
          qa.act('stage')
          qa.act('stage')
          await wait(n)
          tr.dispatch = now()
          qa.act('start')
          tr.command = now()
          tr.present = +(await frame()).toFixed(2)
          tr.presented = now()
          tr.next = +(await frame()).toFixed(2)
          tr.paint = performance.getEntriesByType('paint').map((e) => [e.name, e.startTime])
          await wait(4)
          tr.state = qa.state
          return tr
        }
      })
      await p.goto(pathToFileURL(file).href + '#qa', { waitUntil: 'domcontentloaded' })
      const row = await p.evaluate((n) => clockStep431(n), frames)
      assert.equal(row.state, 'play')
      assert.deepEqual(errors, [])
      console.log(
        file,
        frames,
        'menu',
        row.menu,
        'ready',
        row.ready,
        'click',
        row.dispatch,
        'presented',
        row.presented,
        'following frame',
        row.next,
        'largest JS',
        Math.max(...row.frames.map((t) => t[2])),
      )
      data.push({ file, frames, ...row, stay: frames })
      writeFileSync('build/cold431-' + name + '.json', JSON.stringify(data, null, 2))
    } finally {
      await b.close()
    }
  }
}
