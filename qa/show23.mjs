// Directed in-engine showcase: 3 ship classes x 4 weapons in OVERDRIVE, flight course,
// enemy attacks. Same capture pipeline as show21.mjs (no glow/beam compositing).
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const video = process.argv.includes('video')
const fps = 30,
  errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})

// [name, stage, code, weapon, level, start, seconds]
const clips = [
  ['hangar', 0, 0, 0, 0, 0, 1.8],
  ['od_vec_0', 0, 0, 0, 8, 8, 1.9],
  ['od_vec_1', 0, 0, 1, 8, 8, 1.9],
  ['od_vec_2', 0, 0, 2, 8, 8, 1.9],
  ['od_vec_3', 0, 0, 3, 8, 8, 1.9],
  ['od_aeg_0', 0, 3, 0, 8, 8, 1.9],
  ['od_aeg_1', 0, 3, 1, 8, 8, 1.9],
  ['od_aeg_2', 0, 3, 2, 8, 8, 1.9],
  ['od_aeg_3', 0, 3, 3, 8, 8, 1.9],
  ['od_pha_0', 0, 6, 0, 8, 8, 1.9],
  ['od_pha_1', 0, 6, 1, 8, 8, 1.9],
  ['od_pha_2', 0, 6, 2, 8, 8, 1.9],
  ['od_pha_3', 0, 6, 3, 8, 8, 1.9],
  ['boss_0', 0, 0, 0, 8, 20, 2.2],
  ['boss_1', 1, 0, 0, 8, 20, 2.2],
  ['boss_2', 2, 0, 0, 8, 20, 2.2],
  ['boss_3', 3, 0, 0, 8, 20, 2.2],
  ['boss_4', 4, 0, 0, 8, 20, 2.2],
  ['focus', 1, 0, 0, 8, 20, 2.0],
  ['bomb', 1, 0, 0, 8, 13, 2.2],
  ['storm', 1, 0, 0, 8, 13, 2.2],
  ['mini', 3, 0, 0, 8, 198.0, 3.2],
]
const TITLES = {
  od_vec_0: 'VECTOR · 过载机炮  /  三排弹幕',
  od_vec_1: 'VECTOR · 过载散射  /  环形扇面',
  od_vec_2: 'VECTOR · 过载光束  /  折射链',
  od_vec_3: 'VECTOR · 过载追踪  /  19 枚双排',
  od_aeg_0: 'AEGIS · 过载蓄力  /  贯通光矛',
  od_aeg_1: 'AEGIS · 过载蓄力  /  扇形弹幕',
  od_aeg_2: 'AEGIS · 过载蓄力  /  离子光束',
  od_aeg_3: 'AEGIS · 过载蓄力  /  追踪蜂群',
  od_pha_0: 'PHANTOM · 过载分身  /  机炮',
  od_pha_1: 'PHANTOM · 过载分身  /  散射',
  od_pha_2: 'PHANTOM · 过载分身  /  光束',
  od_pha_3: 'PHANTOM · 过载分身  /  追踪',
  boss_0: '首领 · 虚空君王',
  boss_1: '首领 · 深渊吞噬者',
  boss_2: '首领 · 星辰巨兽',
  boss_3: '首领 · 炽天之翼',
  boss_4: '首领 · 时钟回响',
  focus: '折时  /  时间减速',
  bomb: '屏幕炸弹  /  全屏清场',
  storm: '敌方 · 晶体放电',
  mini: '小 Boss 截击  /  AXIS CORE',
}
const duration = clips.reduce((s, a) => s + a.at(-1), 0)
let frames = 0
const encoder =
  video &&
  spawn(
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
      '-crf',
      '18',
      '-preset',
      'fast',
      '-pix_fmt',
      'yuv420p',
      'build/director23.mp4',
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.evaluate(async (duration) => {
    qa.freeze = true
    Object.assign(qa.store, { sound: 0, music: 0, cinema: false, quality: 2, calm: false, view: 0 })
    window.ctx19 = new OfflineAudioContext(2, duration * 44100, 44100)
    await qa.samples(ctx19)
    window.offset = 0
  }, duration)
  await p.exposeFunction('take19', async (name, jpeg) => {
    const data = Buffer.from(jpeg.split(',')[1], 'base64')
    if (name) fs.writeFileSync('build/shot23-' + name + '.jpg', data)
    if (encoder && !encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    frames++
  })
  for (const clip of clips) {
    const report = await p.evaluate(
      async ([name, stage, code, weapon, level, start, seconds], video, fps, title, idx) => {
        qa.act('home')
        qa.store.code = code
        const menu = name === 'hangar'
        if (!menu) {
          qa.act('mode0')
          qa.act('start')
        }
        const g = menu ? null : qa.game,
          pilot = g?.team[0]
        const od = name.startsWith('od_')
        if (g) {
          g.begin(stage)
          Object.assign(g, { entry: 0, timer: start, travel: start * 35, nextWave: Infinity })
          Object.assign(pilot, { weapon, level, grace: 0, weaponLock: true })
          if (od) {
            while (g.actors.length < 7) g.addWave()
            g.actors.length = 7
          } else if (name === 'storm') {
            g.beams.push(g.uidFor({ type: 1, x: 1.7, y: 0, t: 2.5, r: .84, angle: -.32, total: 2.5, life: .13 }))
          } else if (name.startsWith('boss_')) {
            g.spawnBoss()
            Object.assign(g.boss, { fire: 0.4, beam: 5.8 })
          } else if (name === 'mini') {
            if (g.miniRun) { g.miniRun.warned[0] = true; g.miniRun.warnAt[0] = -Infinity }
            g.nextWave = Infinity
          } else {
            g.nextWave = start + 0.05
          }
        }
        let time = 0
        qa.record = (k, o) => qa.synth(ctx19, k, o, 2, offset + time)
        const scene = () =>
          qa.render({
            state: menu ? 'home' : 'play',
            game: g,
            code,
            t: time + start,
            dt: 1 / fps,
            settings: qa.store,
            stage,
          })
        const $ = (s) => document.querySelector(s)
        scene()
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
        const metrics = { shots: 0, links: 0, hop: 0, clones: 0, enemies: 0, hate: 0 }
        for (let i = 0; i < seconds * fps; i++) {
          time = i / fps
          if (g) {
            if (od && i === 0) g.gainOd(pilot, 1000)
            for (let j = 0; j < 2; j++) {
              if (od) {
                // Hold a repeatable target formation for the weapon comparison.
                g.actors.forEach((a, k) => {
                  Object.assign(a, {
                    x: [0, -3, 3, -6, 6, -4, 4][k] + 0.4 * Math.sin(time * 2 + k),
                    y: [0, 2, -2, -2, 2, -3, 3][k],
                    z: [29, 32, 34, 35, 37, 39, 39][k],
                    dummy: true,
                    hp: 2000,
                    max: 2000,
                    fire: 10,
                  })
                })
              }
              const inp = { tx: Math.sin(time * 1.7) * 0.8, ty: Math.sin(time * 1.24) * 0.7 }
              if (name === 'focus') inp.focus = i >= 12
              if (name === 'bomb') inp.bomb = i === 20
              g.step(1 / 60, [inp])
            }
            metrics.shots = Math.max(metrics.shots, g.shots.filter((o) => !o.hostile && !o.dead).length)
            metrics.links = Math.max(metrics.links, pilot.odLinks?.length || 0)
            metrics.hop = Math.max(metrics.hop, ...(pilot.odLinks || []).map((a) => a.hop), 0)
            metrics.clones = Math.max(metrics.clones, pilot.clones?.length || 0)
            metrics.enemies = Math.max(metrics.enemies, g.actors.length)
            metrics.hate = Math.max(metrics.hate, g.shots.filter((o) => o.hostile && !o.dead).length)
          }
          const save = [4, 15, 27, 48, 66].includes(i)
          if (!video && !save && i % 5) continue
          scene()
          if (g) qa.hud(g, 'play', 1 / fps, time + start)
          if (!video && !save) continue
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
          if (g) c.drawImage($('#hud'), 0, 0, 1280, 720)
          if (menu) {
            c.fillStyle = '#a9f3ff'
            c.font = '600 17px sans-serif'
            c.fillText('S T E L L A R   /   A S S A U L T', 76, 255)
            c.fillStyle = 'white'
            c.font = '900 77px sans-serif'
            c.fillText('穿越雷晶', 70, 349)
            c.fillStyle = '#b8d5de'
            c.font = '500 20px sans-serif'
            c.fillText('ALPHA 21    /    FLIGHT TEST', 76, 400)
          }
          if (!menu) {
            const color = '#8fe9ff'
            c.save()
            c.translate(1238 + Math.max(0, 6 - i) ** 2, 46)
            c.globalAlpha = Math.min(1, i * 0.24)
            c.fillStyle = '#031124de'
            c.fillRect(-359, -17, 359, 80)
            c.fillStyle = color
            c.fillRect(-3, -17, 3, 80)
            c.fillRect(-359, 61, (356 * i) / (seconds * fps), 2)
            c.textAlign = 'right'
            c.font = 'bold 14px sans-serif'
            c.fillText('0' + String(idx).padStart(2, '0') + '     /     PROMO 23', -18, 7)
            c.fillStyle = '#ffffff'
            c.font = '700 23px sans-serif'
            c.fillText(title, -18, 41)
            c.restore()
          }
          await take19(save ? name + '-' + i : null, el.toDataURL('image/jpeg', 0.94))
        }
        qa.record = null
        offset += seconds
        return { ...metrics, route: qa.diagnostics().route }
      },
      clip,
      video,
      fps,
      TITLES[clip[0]] || clip[0],
      clips.indexOf(clip),
    )
    console.log(clip[0], JSON.stringify(report))
  }
  assert.deepEqual(errors, [])
  if (video) {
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
    fs.writeFileSync('build/director23.raw', Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64'))))
  }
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
