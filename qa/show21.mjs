// Directed in-engine weapon range and campaign captures. No glow/beam compositing.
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
const clips = [
  ['hangar', 0, 0, 0, 0, 0, 2],
  ['storm', 1, 0, 0, 6, 13, 3],
  ['fan', 1, 0, 1, 8, 75, 2],
  ['missile', 0, 1, 3, 8, 12, 4],
  ['ion', 1, 6, 2, 1, 42, 4],
  ['range', 0, 0, 2, 8, 93, 3],
  ['prism', 2, 0, 2, 8, 0, 3],
  ['charge', 3, 3, 2, 7, 155, 3],
]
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
      'build/director21.mp4',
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
    if (name) fs.writeFileSync('build/shot-' + name + '.jpg', data)
    if (encoder && !encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    frames++
  })
  for (const clip of clips) {
    const report = await p.evaluate(
      async ([name, stage, code, weapon, level, start, seconds], video, fps) => {
        qa.act('home')
        qa.store.code = code
        const menu = name === 'hangar'
        if (!menu) {
          qa.act('mode0')
          qa.act('start')
        }
        const g = menu ? null : qa.game,
          pilot = g?.team[0]
        if (g) {
          g.begin(stage)
          Object.assign(g, { entry: 0, timer: start, travel: start * 35, nextWave: Infinity })
          Object.assign(pilot, { weapon, level, grace: 0, weaponLock: true })
          if (name === 'break' || name === 'echo') g.miniRun.cleared = g.miniRun.schedule.length
          if (name === 'storm') {
            g.beams.push(g.uidFor({ type: 1, x: 1.7, y: 0, t: 2.5, r: .84, angle: -.32, total: 2.5, life: .13 }))
          } else if (name === 'range') {
            g.nextWave = Infinity
          } else if (name === 'intercept') {
            g.timer = start - 2.4
            g.step(1 / 60)
            g.timer = start
          } else if (['prism', 'ion', 'missile', 'fan', 'charge'].includes(name)) {
            while (g.actors.length < 7) g.addWave()
            g.actors.length = 7
          } else g.nextWave = start + 0.05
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
        const metrics = { links: 0, hop: 0, lance: false, clones: 0, shots: 0, mini: 0 }
        for (let i = 0; i < seconds * fps; i++) {
          time = i / fps
          if (g) {
            if (name === 'ion') pilot.level = Math.min(8, 1 + Math.floor(time * 2))
            if ((i === 0 && ['echo', 'prism', 'range'].includes(name)) || (i === 60 && name === 'missile'))
              g.gainOd(pilot, 1000)
            for (let j = 0; j < 2; j++) {
              if (['ion', 'missile', 'fan', 'prism', 'charge'].includes(name)) {
                // Hold formation for a repeatable view of real chain selection and damage.
                g.actors.forEach((a, k) => {
                  Object.assign(a, {
                    x: [0, -3, 3, -6, 6, -4, 4][k] + (name === 'missile' ? 1.3 : 0.4) * Math.sin(time * 2 + k),
                    y: [0, 2, -2, -2, 2, -3, 3][k],
                    z: [29, 32, 34, 35, 37, 39, 39][k],
                    dummy: true,
                    hp: 2000,
                    max: 2000,
                    fire: 10,
                  })
                })
              }
              const charge = name === 'charge' && (i === 3 || i === 46)
              const tx = name === 'prism' ? 0 : name === 'storm' ? -2 : name === 'bomb' ? 0 : name === 'break' ? Math.sin(time * 2) * 4.2 : Math.sin(time * 1.7) * 0.8
              g.step(1 / 60, [
                { tx, ty: name === 'prism' || name === 'bomb' ? 0 : Math.sin(time * 1.24) * 0.7, bomb: name === 'bomb' && i === 18, charge, dash: name === 'break' && i === 13 },
              ])
            }
            metrics.shots = Math.max(metrics.shots, g.shots.filter((o) => o.weapon === 3).length)
            metrics.links = Math.max(metrics.links, pilot.odLinks?.length || 0)
            metrics.hop = Math.max(metrics.hop, ...(pilot.odLinks || []).map((a) => a.hop))
            metrics.lance ||= !!pilot.lance19
            metrics.clones = Math.max(metrics.clones, pilot.clones?.length || 0)
            metrics.mini = Math.max(metrics.mini, g.actors.filter((o) => o.mini).length)
          }
          const save =
            [4, 15, 27, 48, 66, 86, 109].includes(i) || (name === 'charge' && pilot.lance19 && i % 3 === 0)
          if (!video && !save && i % 5) continue
          if (g && ['missile', 'fan', 'ion', 'prism', 'charge'].includes(name))
            for (const a of g.actors) a.dummy = false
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
            const number =
              ['storm','fan','missile','ion','range','prism','charge'].indexOf(name) + 1
            const sub = {
              missile: pilot.odT > 0 ? '过载齐射    /    19 枚双排' : '多目标锁定    /    11 枚齐射',
              fan: '散射弹    /    扇形覆盖',
              bomb: '全屏炸弹    /    VECTOR',
              ion: '脉冲光束    /    LV. 0' + pilot.level,
              prism: '离子主束    /    三级折射',
              charge: pilot.charging
                ? '神盾蓄力    /    ' + Math.round(pilot.charge * 100) + '%'
                : pilot.lance19
                  ? '蓄力释放    /    轴向贯穿'
                  : '神盾    /    主动蓄力',
              storm: '晶簇放电    /    转弯直射',
              range: '过载主束    /    远场脉冲',
              echo: '幻影过载    /    分身协同',
              break: '高速追逐    /    航道解体',
              intercept: '双机截击    /    时钟奇点',
            }[name]
            const color = ['', '#ffa34a', '#69f3ff', '#91f6ff', '#ffd87e', '#f0a8ff', '#6afffb', '#ffb679'][
              number
            ]
            c.save()
            c.translate(1238 + Math.max(0, 6 - i) ** 2, 46)
            c.globalAlpha = Math.min(1, i * 0.24)
            c.fillStyle = '#031124de'
            c.fillRect(-319, -17, 319, 80)
            c.fillStyle = color
            c.fillRect(-3, -17, 3, 80)
            c.fillRect(-319, 61, (316 * i) / (seconds * fps), 2)
            c.textAlign = 'right'
            c.font = 'bold 14px sans-serif'
            c.fillText('0' + number + '     /     ' + (number < 6 ? 'WEAPON TEST' : 'FLIGHT TEST'), -18, 7)
            c.fillStyle = '#ffffff'
            c.font = '700 23px sans-serif'
            c.fillText(sub, -18, 41)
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
    )
    console.log(clip[0], JSON.stringify(report))
    if (clip[0] === 'missile') assert.ok(report.shots >= 19)
    if (clip[0] === 'echo') assert.equal(report.clones, 5)
    if (clip[0] === 'prism') assert.equal(report.hop, 3)
    if (clip[0] === 'charge') assert.ok(report.lance)
    if (clip[0] === 'break') assert.ok(report.route.shards > 0)
    if (clip[0] === 'intercept') assert.equal(report.mini, 2)
  }
  assert.deepEqual(errors, [])
  if (video) {
    assert.equal(frames, duration * fps)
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
    fs.writeFileSync('build/director21.raw', Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64'))))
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
