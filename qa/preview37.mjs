import { launch } from './base.mjs'
import { root, server } from './site.mjs'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = [],
  fps = 30,
  duration = 30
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
    'build/album37.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(root + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(async (duration) => {
    qa.freeze = true
    Object.assign(qa.store, { quality: 2, view: 0, cinema: true, calm: false, sound: 2, music: 0 })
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
    if ([146, 446, 741, 976, 1157, 1305, 1429, 1640].includes(frames))
      fs.writeFileSync('build/cue37-' + frames + '.jpg', data)
    if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    frames++
  })
  for (const [kind, key, code, stage, weapon, sec, label] of [
    ['turn','01',0,0,0,6,'入门'],
    ['turn','02',3,1,2,4,'亚空间'],
    ['turn','03',6,2,3,5,'返航门'],
    ['turn','04',0,4,0,5,'钟面折射'],
    ['charge','05',0,4,0,4,'晶核'],
    ['merge','06',0,4,0,6,'分形畸体'],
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
          new qa.game.constructor({ stage, codes: [code], cinema: true }, qa.game.notify),
        )
        const pilot = g.team[0]
        {
          qa.store.code = code
          g.task.brief = true
          Object.assign(pilot, { level: 8, grace: 0, weaponLock: true, weapon })
          Object.assign(g, {
            timer: 360,
            travel: 11200,
            nextWave: 999,
          })
          if (kind === 'rift') {
            g.spawnBoss()
            g.entry = 0
            Object.assign(g.boss, { z: 37, t: 20, deployed: true })
            g.hit(g.boss, 1e6)
          } else if (kind === 'charge' || kind === 'merge') {
            g.spawnBoss()
            g.entry = 0
            Object.assign(g.boss, { z: 37, t: 20, deployed: true })
            g.hit(g.boss, 1e6)
            g.warp = 9.99
            g.step(0.018)
            if (!g.boss.crystal) throw Error('crystal missing')
            Object.assign(g.boss, { fire: 0.43, volley: 0 })
            Object.assign(pilot, { level: 3, x: 2.6, fire: 5.15, grace: 0 })
            if (kind === 'merge') {
              g.hit(g.boss, 1e6)
              if (!g.merging) throw Error('transition missing')
              g.warp = 7.8
            }
          } else {
            Object.assign(g, {
              wave: 18,
              travel: 2830,
              timer: [254,279,296,0,306][stage],
              nextWave: 999,
              entry: 0,
            })
            if (kind === 'evade') Object.assign(pilot, { fire: 1.78, level: 3, grace: 0 })
            if (kind === 'phantom') pilot.fire = 4.28
          }
        }
        const events = {}
        const film = document.createElement('video')
        if (kind === 'rift') {
          film.muted = true
          await new Promise((resolve, reject) => {
            film.onloadeddata = resolve
            film.onerror = () => reject(Error('iris27 decode'))
            film.src = './iris27.mp4'
          })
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
          await sky.decode()
          // A seek bypasses up to twenty seconds of sim, clear expired debris before capture.
          for (let k = 0; k < 65; k++) draw(0)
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
            if (kind === 'evade' && j === 19) g.shoot({ x: pilot.x, y: pilot.y, z: 20 }, 0, 0, 20)
            if (kind === 'evade' && j === 55) g.addWave()
            if (kind === 'phantom') {
              if (j === 9) {
                g.phantomClones(pilot, 2)
                for (const c of pilot.clones) c.age = c.life - 1.38
              }
              if (j === 64) pilot.odT = 1.58
            }
            if (kind === 'turn') {
              if (j === 0 || j === 44 || j === 90) g.addWave()
              if (j === 6) g.drop('flux', 1.9, -0.4, 49)
              if (stage === 1 && j === 20)
                g.beams.push(
                  g.uidFor({
                    x: -4,
                    y: -0.8,
                    z: 0,
                    origin: [-3, 1, 48],
                    type: 5,
                    r: 0.54,
                    t: 0.98,
                    total: 0.98,
                    life: 0.89,
                    minor: true,
                    sweep: 4,
                  }),
                )
              if (stage === 4 && j === 12) pilot.odT = 3.4
            }
            const input =
              kind === 'charge'
                ? t < 2.63
                  ? { tx: 5.7, ty: 0 }
                  : { tx: 4.03, ty: 2.4 }
                : kind === 'evade' && j < 48
                  ? { roll: j === 43, x: j >= 43 ? 1 : 0 }
                  : { tx: Math.sin(t * 1.7) * 2, ty: 0.48 * Math.cos(t * 2.7) }
            g.step(1 / fps, [input])
            if(kind==='merge' && j===Math.floor(fps*3)) for(const a of g.actors.filter(a=>a.echo!=null))g.hit(a,1e6)
            if (kind === 'evade' && j === 44 && g.evades !== 1) throw Error('missed evade')
            if (kind === 'rift') qa.syncContact25(g, 'play', { ...qa.store, calm: true }, ctx19, offset + t)
            qa.engine(ctx19, g, 1.2, qa.course(g), 0, offset + t)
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
            if (kind === 'rift' && g.phase === 'rift') {
              const age = g.warp - 2.25
              if (age > 0 && age < 4) {
                await new Promise((resolve) => {
                  film.onseeked = resolve
                  film.currentTime = Math.min(film.duration - 0.02, age)
                })
                c.globalAlpha = Math.min(1, age / 0.19, (4 - age) / 0.32)
                c.drawImage(film, 0, 0, 1280, 720)
                c.globalAlpha = 1
              }
            }
            c.drawImage($('#hud'), 0, 0, 1280, 720)
          }
          const alpha = Math.min(1, offset === 0 ? 1 : 0.28 + t * 5, 0.18 + (sec - t) * 6)
          if (alpha < 1) {
            c.fillStyle = 'rgba(1,4,12,' + (1 - alpha) + ')'
            c.fillRect(0, 0, 1280, 720)
          }
          await grab28(el.toDataURL('image/jpeg', 0.95))
        }
        if (kind === 'charge' && !events.resonate) throw Error('induction ' + JSON.stringify(events))
        if (kind === 'phantom' && (!events.cloneDown || events.odClonesEnd !== 1))
          throw Error('clone ' + JSON.stringify(events))
        if (weapon === 3 && !events.shot) throw Error('no missiles')
        if (kind === 'merge' && (g.phase !== 'run' || g.allies.length !== 5)) throw Error('finale missing')
        if (kind === 'rift' && !g.boss?.crystal) throw Error('no crystal')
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
  fs.writeFileSync('build/album37.raw', Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64'))))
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
