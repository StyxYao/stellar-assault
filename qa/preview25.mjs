import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = [],
  fps = 30,
  duration = 74.5
let frames = 0
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 180))
})
const encoder = spawn(
  'ffmpeg',
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-framerate',
    String(fps),
    '-c:v',
    'mjpeg',
    '-i',
    'pipe:0',
    '-an',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '15',
    '-pix_fmt',
    'yuv420p',
    'build/album25.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(async (duration) => {
    qa.freeze = true
    Object.assign(qa.store, { quality: 2, view: 0, cinema: true, calm: false, sound: 2, music: 0 })
    window.ctx19 = new OfflineAudioContext(2, duration * 44100, 44100)
    await qa.samples(ctx19)
    await document.fonts.ready
    window.offset = 0
  }, duration)
  await p.exposeFunction('grab25', async (jpeg) => {
    const data = Buffer.from(jpeg.split(',')[1], 'base64')
    if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    frames++
  })
  for (let index = 0; index < 15; index++) {
    await p.evaluate(
      async (index, fps) => {
        const a = qa.chapter25(index, 0),
          g = a.g
        const $ = (s) => document.querySelector(s)
        const draw = (t) =>
          qa.render({
            game: g,
            state: 'play',
            code: 0,
            t: g.timer + t,
            dt: 1 / fps,
            settings: qa.store,
            stage: a.stage,
          })
        draw(0)
        const sky = $('#sky')
        await sky.decode()
        const el = document.createElement('canvas')
        el.width = 1280
        el.height = 720
        const c = el.getContext('2d', { alpha: false })
        const ratio = Math.max(1280 / sky.naturalWidth, 720 / sky.naturalHeight)
        const w = sky.naturalWidth * ratio,
          h = sky.naturalHeight * ratio
        const wash = c.createLinearGradient(0, 0, 0, 720)
        wash.addColorStop(0, '#02081133')
        wash.addColorStop(0.48, '#07152c20')
        wash.addColorStop(1, '#01051587')
        if (a.scene === 1) qa.synth(ctx19, 'boss', g.boss, 2, offset)
        for (let j = 0; j < Math.round(a.duration * fps); j++) {
          const t = j / fps
          a.seek(t)
          qa.syncContact25(g, 'play', qa.store, ctx19, offset + t)
          const v = $('#contact25')
          if (a.scene === 1 && t < 3.5 && !v) throw Error('missing insert')
          if (v) {
            if (v.readyState < 2)
              await new Promise((r) => v.addEventListener('loadeddata', r, { once: true }))
            v.pause()
            await new Promise((resolve) => {
              v.addEventListener('seeked', resolve, { once: true })
              v.currentTime = t
            })
          }
          draw(t)
          qa.hud(g, 'play', 1 / fps, g.timer + t)
          c.save()
          c.fillStyle = '#050811'
          c.fillRect(0, 0, 1280, 720)
          const m = new DOMMatrix(getComputedStyle(sky).transform)
          c.translate(640, 360)
          c.transform(m.a, m.b, m.c, m.d, m.e, m.f)
          c.drawImage(sky, -w / 2, -h / 2, w, h)
          c.restore()
          c.fillStyle = wash
          c.fillRect(0, 0, 1280, 720)
          c.drawImage($('#view'), 0, 0, 1280, 720)
          if (v) {
            c.globalAlpha = Math.min(1, t / 0.19, (3.5 - t) / 0.32)
            c.drawImage(v, 0, 0, 1280, 720)
            c.globalAlpha = 1
          }
          c.drawImage($('#hud'), 0, 0, 1280, 720)
          await grab25(el.toDataURL('image/jpeg', 0.944))
        }
        qa.syncContact25(null, 'gallery', qa.store, null)
        offset += a.duration
      },
      index,
      fps,
    )
    console.log('shot', index, 'frames', frames)
  }
  assert.deepEqual(errors, [])
  assert.equal(frames, Math.round(duration * fps))
  const chunks = await p.evaluate(async () => {
    const buf = await ctx19.startRendering(),
      a = buf.getChannelData(0),
      b = buf.getChannelData(1)
    const raw = new Int16Array(buf.length * 2)
    for (let j = 0; j < buf.length; j++) {
      raw[j * 2] = Math.tanh(a[j]) * 32767
      raw[j * 2 + 1] = Math.tanh(b[j]) * 32767
    }
    const data = new Uint8Array(raw.buffer),
      parts = []
    for (let i = 0; i < data.length; i += 24000)
      parts.push(btoa(String.fromCharCode(...data.subarray(i, i + 24000))))
    return parts
  })
  fs.writeFileSync('build/album25.raw', Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64'))))
} finally {
  if (encoder) {
    encoder.stdin.end()
    console.log('frames', frames, 'exit', await once(encoder, 'close'))
  }
  await b.close()
  console.log('browser closed')
}

// All file writes are synchronous and the encoder has exited.
process.exit(0)
