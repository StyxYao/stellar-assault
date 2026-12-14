import { edits } from '../src/edits.js'
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
const { b, p } = await launch(),
  errors = [],
  film = process.argv.includes('film')
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-700))
})
try {
  const width = 1280,
    height = (width * 9) / 16
  await p.setViewport({ width, height })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.evaluate(async () => {
    await document.fonts.ready
    qa.freeze = true
    qa.store.quality = 2
    window.composite = document.createElement('canvas')
    composite.width = innerWidth
    composite.height = innerHeight
    window.draw = (i, t, success = true) => {
      const codes = [(Math.floor(i / 2) * 2) % 9, 4]
      qa.cinema({ i, t, codes, success }, qa.store)
      const ctx = composite.getContext('2d')
      for (let sel of ['#view', '#hud'])
        ctx.drawImage(document.querySelector(sel), 0, 0, innerWidth, innerHeight)
      return composite.toDataURL('image/jpeg', 0.956).split(',')[1]
    }
  })
  if (!film) {
    for (let i = 0; i < 10; i++) {
      let index = 0
      for (let [j, [start, name]] of edits[i].entries()) {
        const time = (start + (edits[i][j + 1]?.[0] ?? (i === 9 ? 15 : 12))) / 2
        let img = await p.evaluate((i, t) => draw(i, t), i, time)
        fs.writeFileSync('qa/shot' + i + '-' + index++ + '.jpg', Buffer.from(img, 'base64'))
        if (errors.length) throw Error(errors[0])
      }
    }
  } else {
    const fps = 30,
      len = 123
    const enc = spawn(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        '-f',
        'image2pipe',
        '-c:v',
        'mjpeg',
        '-framerate',
        String(fps),
        '-i',
        'pipe:0',
        '-an',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-preset',
        'fast',
        '-crf',
        '17',
        'build/movies.mp4',
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    )
    const done = once(enc, 'exit')
    await p.exposeFunction('feed', async (data) => {
      if (!enc.stdin.write(Buffer.from(data, 'base64'))) await once(enc.stdin, 'drain')
    })
    for (let i = 0; i < 10; i++) {
      await p.evaluate(
        async (i, fps) => {
          for (let j = 0; j < qa.runtime(i) * fps; j++) await feed(draw(i, j / fps))
        },
        i,
        fps,
      )
      console.log(i, Date.now())
      if (errors.length) throw Error(errors[0])
    }
    enc.stdin.end()
    const [code] = await done
    if (code) throw Error('encode')
  }
} finally {
  await b.close()
}
