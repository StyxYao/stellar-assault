import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b, p } = await launch(),
  errors = []
const click = (id) => p.click('[data-do=' + id + ']')
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.evaluateOnNewDocument(() => {
    const anchor = HTMLAnchorElement.prototype,
      click = anchor.click
    anchor.click = function () {
      if (!this.download) return click.call(this)
      window.backup = fetch(this.href).then((x) => x.text())
    }
  })
  await p.goto(pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.store.cinema = false
    qa.store.code = 4
    qa.store.sound = 0
    qa.freeze = true
  })
  await click('start')
  await p.evaluate(() => {
    const g = qa.game
    g.task.done = true
    g.task.value = 2
    g.team[0].weapon = 3
    g.spawnBoss()
    g.boss.z = 33
    g.hit(g.boss, 1e6)
    for (let i = 0; i < 140; i++) g.step(1 / 60)
  })
  await click('mod3')
  await p.evaluate(() => qa.act('home'))
  await click('options')
  await click('files')
  await click('exportFile')
  const file = await p.evaluate(() => window.backup)
  assert.equal(JSON.parse(file).data.resume.stage, 1)
  await p.evaluate(() => {
    localStorage.clear()
  })
  await p.reload()
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.store.cinema = false
    qa.store.music = 0
    qa.store.sound = 1
    qa.freeze = true
  })
  await click('options')
  await click('files')
  const loadFile = async (data) => {
    const [dialog] = await Promise.all([p.waitForFileChooser(), click('importFile')])
    await dialog.accept([data])
  }
  const fs = await import('node:fs')
  fs.writeFileSync('build/profile15.json', file)
  await loadFile('package.json')
  await p.waitForFunction(() => document.body.innerText.includes('文件无效'), { timeout: 3000 })
  await loadFile('build/profile15.json')
  await p.waitForSelector('[data-do=applyFile]')
  assert.equal(await p.evaluate(() => !!qa.store.resume), false)
  await p.screenshot({ path: 'build/transfer15.jpg', quality: 94 })
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(() => !!qa.store.resume), false)
  for (let i = 0; i < 2; i++) {
    await loadFile('build/profile15.json')
    await p.waitForSelector('[data-do=applyFile]')
    await click('applyFile')
    assert.equal(await p.evaluate(() => qa.store.resume.stage), 1)
    if (!i) {
      await click('undoFile')
      assert.equal(await p.evaluate(() => !!qa.store.resume), false)
    }
  }
  await p.reload()
  await p.waitForSelector('[data-do=resume]')
  await click('resume')
  assert.deepEqual(
    await p.evaluate(() => {
      const g = qa.game,
        a = g.team[0]
      return [g.stage, g.rescued, a.code, a.coil, a.weapon, a.shield, qa.store.sound]
    }),
    [1, true, 4, 1, 3, 36, 1],
  )
  assert.deepEqual(errors, [])
  console.log(
    'PASS export, bad file, preview, cancel, undo, import, reload, resume, original audio preference',
  )
} finally {
  await b.close()
}
