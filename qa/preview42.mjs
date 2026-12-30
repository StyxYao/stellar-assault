import { at41, duration41 } from '../src/witness41.js'
import { launch } from './base.mjs'
import { root, server } from './site.mjs'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { b, p } = await launch()
p.on('console', (m) => {
  if (m.text().startsWith('recorded')) console.log(m.text())
})
const errors = [],
  fps = 30,
  duration = 60
let frames = 0
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('INVALID_OPERATION')) errors.push(m.text().slice(0, 1200))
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
    'build/album42.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(root + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(async (duration) => {
    qa.freeze = true
    Object.assign(qa.store, {
      quality: 2,
      view: 0,
      cinema: true,
      calm: false,
      sound: 2,
      music: 0,
    })
    window.ctx19 = new OfflineAudioContext(2, duration * 44100, 44100)
    await qa.samples(ctx19)
    await document.fonts.ready
    qa.store.cinema = false
    qa.act('mode0')
    qa.act('timing28')
    window.offset = 0
  }, duration)
  await p.exposeFunction('grab28', async (jpeg) => {
    const data = Buffer.from(jpeg.split(',')[1], 'base64')
    if ([73, 204, 301, 463, 615, 751, 865, 972, 1160, 1318, 1480, 1692].includes(frames))
      fs.writeFileSync('build/cue42-' + frames + '.jpg', data)
    if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    frames++
  })
  for (const [kind, key, code, stage, weapon, sec, label] of [
    ['turn', '01', 0, 0, 3, 4, 114.5],
    ['witness', '02', 0, 0, 0, duration41, at41[0]],
    ['witness', '03', 0, 1, 0, duration41, at41[1]],
    ['turn', '04', 3, 1, 0, 4, 84.5],
    ['witness', '05', 0, 2, 0, duration41, at41[2]],
    ['witness', '06', 0, 3, 0, duration41, at41[3]],
    ['turn', '07', 4, 3, 2, 4, 176.5],
    ['witness', '08', 0, 4, 0, duration41, at41[4]],
  ]) {
    await p.evaluate(
      async (kind, key, code, stage, weapon, sec, label, fps) => {
        const $ = (s) => document.querySelector(s),
          el = document.createElement('canvas')
        el.width = 1280
        el.height = 720
        const c = el.getContext('2d', { alpha: false }),
          sky = $('#sky'),
          rate = 1
        const g = Object.assign(
          qa.game,
          new qa.game.constructor({ stage, codes: [code], cinema: true }, (window.live41 ??= qa.game.notify)),
        )
        const pilot = g.team[0]
        {
          qa.store.code = code
          g.task.brief = true
          Object.assign(pilot, { level: 8, grace: 0, weaponLock: true, weapon })
          Object.assign(g, { timer: label, travel: label * 36, entry: 0, nextWave: 999, wave: 18 })
          if (kind === 'witness') g.witness41 = sec
          if (key === '07') Object.assign(pilot, { shield: 0, force: 'broken', forceT: 7 })
        }
        if (g.timer > 220) g.miniRun.cleared = g.miniRun.schedule.length
        const events = {}
        const notify = g.notify
        g.notify = (k, o) => {
          if (k === 'railBurst40') events.rings = (events.rings || 0) + 1
          notify.call(g, k, o)
        }
        const draw = (t) =>
          qa.render({
            game: g,
            state: 'play',
            code,
            t: offset + t * rate,
            dt: rate / fps,
            settings: qa.store,
            stage,
          })
        {
          draw(0)
          const timeout=performance.now()+6500
          while(sky.dataset.resolution!=='full' && performance.now()<timeout)await new Promise(requestAnimationFrame)
          await sky.decode()
          if(sky.naturalWidth<=512) throw Error('Unexpected fallback backdrop')
          // A seek bypasses up to twenty seconds of sim, clear expired debris before capture.
          for (let k = 0; k < (kind === 'witness' ? 4 : 52); k++) draw(0)
        }
        const wash = c.createLinearGradient(0, 0, 0, 720)
        wash.addColorStop(0, '#02081133')
        wash.addColorStop(0.48, '#07152c20')
        wash.addColorStop(1, '#01051587')
        for (let frame = 0; frame < Math.round(fps * sec); frame++) {
          const t = frame / fps
          const j = frame
          {
            qa.record = (k, o) => {
              events[k] = (events[k] || 0) + 1
              const gain =
                weapon === 3 && k === 'shot'
                  ? 1.45
                  : ['resonate', 'perfect', 'cloneDown', 'odClonesEnd'].includes(k)
                    ? 1.9
                    : 0.78
              qa.synth(ctx19, k, o || {}, gain, offset + t)
            }
            if (kind === 'witness') {
              if (j === 0) g.event('spectacle41', { kind: 'charge', index: stage, x: -3 })
              else g.step(1 / fps)
            } else {
              if (j === 0 || j === 87) g.addWave()
              if (j === 56) g.useBomb(pilot)
              const input = {
                tx: Math.sin(t * 1.65) * 1.8,
                ty: 0.42 * Math.cos(t * 2),
              }
              g.step(1 / fps, [input])
              qa.engine(ctx19, g, 1.2, qa.course(g), 0, offset + t)
            }
            qa.record = null
            qa.updateAlerts29(g, 'play', ctx19, 2, null, rate / fps, (ctx, p, v) =>
              qa.strike29(ctx, p, v, null, offset + t),
            )
            draw(t)
            qa.hud(g, 'play', rate / fps, g.timer)
            const r = Math.max(1280 / sky.naturalWidth, 720 / sky.naturalHeight),
              w = sky.naturalWidth * r,
              h = sky.naturalHeight * r
            c.save()
            const m = new DOMMatrix(getComputedStyle(sky).transform)
            c.translate(640, 360)
            c.transform(m.a, m.b, m.c, m.d, m.e, m.f)
            c.drawImage(sky, -w / 2, -h / 2, w, h)
            c.restore()
            c.fillStyle = wash
            c.fillRect(0, 0, 1280, 720)
            c.drawImage($('#view'), 0, 0, 1280, 720)
            qa.expose32(c)
            c.drawImage($('#hud'), 0, 0, 1280, 720)
          }
          const alpha = Math.min(1, offset === 0 ? 1 : 0.28 + t * 5, 0.18 + (sec - t) * 6)
          if (alpha < 1) {
            c.fillStyle = 'rgba(1,4,12,' + (1 - alpha) + ')'
            c.fillRect(0, 0, 1280, 720)
          }
          await grab28(el.toDataURL('image/jpeg', 0.95))
        }
        if ((kind === 'witness' ? events.spectacle41 !== 3 : !events.shot) || g.phase !== 'run')
          throw Error('Incomplete scene ' + key)
        console.log('recorded', key, JSON.stringify(events))
        offset += sec
      },
      kind,
      key,
      code,
      stage,
      weapon,
      sec,
      label,
      fps,
    )
    console.log('shot', kind, key, 'frames', frames)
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
  fs.writeFileSync('build/album42.raw', Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64'))))
} finally {
  if (encoder) {
    encoder.stdin.end()
    console.log('frames', frames, 'exit', await once(encoder, 'close'))
  }
  server.close()
  await b.close()
  console.log('browser closed')
}

// All file writes are synchronous and the encoder has exited.
process.exit(0)
