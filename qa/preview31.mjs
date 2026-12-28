import { launch } from './base.mjs'
import { root, server } from './site.mjs'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = [],
  fps = 30,
  duration = 42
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
    'build/album31.mp4',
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
    if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    frames++
  })
  for (const [kind, key, code, stage, weapon, sec, label] of [
    ['evade', '01', 0, 0, 0, 5, '星芒反击'],
    ['evade', '02', 3, 3, 2, 5, '金色预警'],
    ['evade', '03', 6, 1, 1, 5, '反击增幅'],
    ['shift', '04', 0, 2, 2, 4, '裂颚'],
    ['run', '05', 6, 2, 1, 4, '熔岩航道'],
    ['fury', '06', 3, 4, 2, 5, '逆时钟摆'],
    ['final', 'III', 0, 4, 2, 14, '回响突入'],
  ]) {
    await p.evaluate(
      async (kind, key, code, stage, weapon, sec, label, fps) => {
        const $ = (s) => document.querySelector(s),
          el = document.createElement('canvas')
        el.width = 1280
        el.height = 720
        const c = el.getContext('2d', { alpha: false }),
          sky = $('#sky'),
          film = kind === 'film'
        const g = film
          ? null
          : kind === 'timing'
            ? qa.game
            : Object.assign(
                qa.game,
                new qa.game.constructor({ stage, codes: [code], cinema: true }, qa.game.notify),
              )
        const pilot = g?.team[0]
        if (g && kind !== 'timing') {
          qa.store.code = code
          Object.assign(pilot, { level: 6, grace: 20, weaponLock: true, weapon })
          Object.assign(g, {
            timer: stage === 0 && kind === 'rescue' ? 25 : 360,
            travel: 11200,
            nextWave: 999,
          })
          if (kind === 'evade') {
            Object.assign(g, { wave: 18, travel: 2830, timer: 71, nextWave: 999, entry: 0 })
            Object.assign(pilot, { grace: 0, fire: 1.78, level: 3 })
          } else if (kind === 'run') {
            Object.assign(g, {
              wave: stage === 1 ? 18 : 20,
              travel: 2830,
              timer: stage === 1 ? 77 : 132,
              nextWave: 999,
            })
            g.addWave()
            if (stage === 2) {
              pilot.od = 99
              g.gainOd(pilot, 3)
            }
          } else if (kind === 'rescue') {
            g.drop('pod', 3.25, 1, 51)
          } else {
            g.spawnBoss()
            g.entry = 0
            const b = g.boss
            Object.assign(b, { z: 37, t: 20, deployed: true, hp: b.max * 0.51 })
            if (kind === 'fury') {
              Object.assign(b, { hp: b.max, guard: 0 })
              g.hit(b, b.max * 0.51)
              g.shift25 = 0
              if (!b.rage) throw Error('missing rage')
              if (code === 6) {
                pilot.od = 99
                g.gainOd(pilot, 3)
              }
            } else if (kind !== 'shift') {
              g.hit(b, 1e6)
              g.warp = 9.99
              g.step(0.018)
              if (kind !== 'core') g.hit(g.boss, 1e6)
              if (kind === 'merge') g.warp = 4
              if (kind === 'final') {
                g.warp = 9.99
                g.step(0.018)
                g.team[0].fire = 8.1
                g.boss.cycle = 1
                if (g.boss.guard !== 5) throw Error('Missing echoes')
              }
            }
          }
        }
        const v = document.createElement('video')
        if (film) {
          v.muted = true
          v.playsInline = true
          const ready = new Promise((resolve, reject) => {
            v.onloadeddata = resolve
            v.onerror = reject
          })
          v.src = './' + key + '.mp4'
          await ready
          for (const [t, k] of [
            [0.11, 'pass'],
            [1.79, 'roll'],
            [2.95, 'pulse'],
          ])
            qa.synth(ctx19, k, { x: 1, stage, dir: -1 }, 0.84, offset + t)
        }
        const draw = (t) =>
          qa.render({
            game: g,
            state: 'play',
            code,
            t: offset + t,
            dt: 1 / fps,
            settings: qa.store,
            stage,
          })
        if (!film) {
          draw(0)
          await sky.decode()
          // A seek bypasses up to twenty seconds of sim, clear expired debris before capture.
          if (kind !== 'timing') for (let k = 0; k < 65; k++) draw(0)
        }
        const wash = c.createLinearGradient(0, 0, 0, 720)
        wash.addColorStop(0, '#02081133')
        wash.addColorStop(0.48, '#07152c20')
        wash.addColorStop(1, '#01051587')
        for (let j = 0; j < Math.round(fps * sec); j++) {
          const t = j / fps
          if (film) {
            await new Promise((r) => {
              v.onseeked = r
              v.currentTime = t
            })
            c.drawImage(v, 0, 0, 1280, 720)
          } else {
            qa.record = (k, o) =>
              qa.synth(ctx19, k, o || {}, kind === 'evade' && k === 'perfect' ? 2 : 0.87, offset + t)
            // Controlled cut points, actual hit, wingman, roll and exit paths.
            if (kind === 'final') {
              if ([68, 115, 166, 206, 236].includes(j)) {
                const target = g.actors.find((a) => a.echo != null && a.hp > 0)
                if (target) g.hit(target, 1e6)
              }
              if (j === 282 && !g.boss.salvo28) throw Error('No combined salvo')
              if (j === 323) g.hit(g.boss, g.boss.max * 0.5)
              if (j === 355) g.hit(g.boss, 1e6)
              if (j === 405 && g.phase !== 'exit') throw Error('Missing collapse ' + g.phase)
            }
            if (kind === 'core' && j === 23) {
              g.shots.push(
                g.uidFor({
                  hostile: true,
                  x: pilot.x,
                  y: pilot.y,
                  z: 14,
                  vx: 0,
                  vy: 0,
                  vz: -19,
                  r: 0.32,
                  kind: 0,
                }),
              )
            }
            if (kind === 'shift' && j === 12) {
              g.boss.hp = 0.51 * g.boss.max
              g.hit(g.boss, g.boss.max * 0.035)
              if (!g.shift25) throw Error('shift missing')
            }
            if (kind === 'evade' && j === 19) g.shoot({ x: pilot.x, y: pilot.y, z: 20 }, 0, 0, 20)
            if (kind === 'evade' && j === 55) g.addWave()
            if (kind === 'run' && j === 72) g.addWave()
            if (kind === 'shift') qa.syncContact25(g, 'play', qa.store, ctx19, offset + t)
            for (let i = 0; i < 2; i++)
              g.step(1 / 60, [
                kind === 'evade' && j < 48
                  ? { roll: j === 43 && i === 0, x: j >= 43 ? (code === 3 ? -1 : 1) : 0 }
                  : kind === 'timing'
                    ? { roll: j === 72 }
                    : kind === 'rescue'
                      ? { tx: Math.min(1, t * 0.55) * 2.8, ty: 0.7 }
                      : kind === 'core' && j < 53
                        ? { tx: 0, ty: 0, roll: j === 40 }
                        : { tx: Math.sin(t * 1.7) * 2, ty: 0.48 * Math.cos(t * 2.7) },
              ])
            if (kind === 'evade' && j === 44 && g.evades !== 1)
              throw Error('missed evade ' + code + ' ' + g.evades)
            qa.record = null
            qa.updateAlerts29(g, 'play', ctx19, 2, null, 1 / fps, (ctx, p, v) =>
              qa.strike29(ctx, p, v, null, offset + t),
            )
            draw(t)
            if (g) qa.hud(g, 'play', 1 / fps, g.timer + t)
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
            if (g) c.drawImage($('#hud'), 0, 0, 1280, 720)
          }
          if (film) {
            c.save()
            c.translate(45, 573)
            c.shadowColor = '#000'
            c.shadowBlur = 10
            c.fillStyle = '#020919c4'
            c.fillRect(-10, -12, 315, 89)
            c.fillStyle = '#88efff'
            c.fillRect(0, 0, 3, 58)
            c.font = 'bold 15px Arial'
            c.fillText('STELLAR ASSAULT    /    ALPHA 31', 16, 14)
            c.font = 'bold 29px sans-serif'
            c.fillStyle = '#fff'
            c.fillText(label, 14, 55)
            c.restore()
          }
          if (offset === 0 && t < 2.25) {
            c.save()
            c.globalAlpha = Math.min(1, (2.25 - t) * 2)
            c.translate(942, 56)
            const g30 = c.createLinearGradient(-16, 0, 290, 0)
            g30.addColorStop(0, '#020912ed')
            g30.addColorStop(1, '#02091200')
            c.fillStyle = g30
            c.fillRect(-16, -10, 327, 79)
            c.fillStyle = '#74f0ff'
            c.fillRect(-8, -6, 3, 61)
            c.font = 'bold 15px Arial'
            c.fillText('STELLAR ASSAULT     /     ALPHA 31', 6, 12)
            c.font = 'bold 28px sans-serif'
            c.fillStyle = '#edfbff'
            c.fillText('星  芒  反  击', 6, 49)
            c.restore()
          }
          const alpha = Math.min(1, offset === 0 ? 1 : 0.28 + t * 5, 0.18 + (sec - t) * 6)
          if (alpha < 1) {
            c.fillStyle = 'rgba(1,4,12,' + (1 - alpha) + ')'
            c.fillRect(0, 0, 1280, 720)
          }
          await grab28(el.toDataURL('image/jpeg', 0.95))
        }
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
  fs.writeFileSync('build/album31.raw', Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64'))))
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
