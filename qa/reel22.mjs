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
  ['hangar',0,0,0,0,0,2],
  ['scene',0,0,0,0,2.4,9.6],
  ['arc',0,0,0,8,10.4,4.8],
  ['storm',1,3,2,8,41.9,4],
  ...['vec','aeg','pha'].flatMap((family,j)=>[0,1,2,3].map(w=>['od_'+family+'_'+w,[0,3,1][j],3*j,w,8,28,2])),
  ['crust',2,6,0,8,69.8,4],
  ...[0,1,2,3,4].map(i=>['raid_'+i,i,i%3*3,1,8,18,4.6]),
  ...[0,1,2,3,4].map(i=>['boss_'+i,i,i%3*3,0,8,20,2.8]),
  ['jump',4,6,0,8,331,5],
  ['merge',4,6,0,8,30,10],
  ['together',4,6,2,8,30,4],
]
const TITLES = {
  together:'并肩作战  /  时间线汇合',
  arc:'轨道疾转  /  穿越星门',
  crust:'地幔裂谷  /  减速下潜',
  jump:'最后冲刺  /  加力突破',
  raid_0:'双钳夹射  /  封锁航路',
  raid_1:'雷网  /  横扫',
  raid_2:'地幔投雷  /  延时引爆',
  raid_3:'四翼  /  剪刀激光',
  raid_4:'时痕  /  诱爆',

  od_vec_0: 'VECTOR · 过载机炮  /  三排弹幕',
  od_vec_1: 'VECTOR · 过载散射  /  环形扇面',
  od_vec_2: 'VECTOR · 过载光束  /  折射链',
  od_vec_3: 'VECTOR · 过载追踪  /  双排齐射',
  od_aeg_0: 'AEGIS · 过载  /  机炮',
  od_aeg_1: 'AEGIS · 过载  /  扇形弹幕',
  od_aeg_2: 'AEGIS · 过载  /  离子光束',
  od_aeg_3: 'AEGIS · 过载  /  追踪蜂群',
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
      'build/combat22.mp4',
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
    if (name) fs.writeFileSync('build/live22-' + name + '.jpg', data)
    if (encoder && !encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    frames++
  })
  for (const clip of clips) {
    const report = await p.evaluate(
      async ([name, stage, code, weapon, level, start, seconds], video, fps, title, idx) => {
        qa.act('home')
        qa.store.code = code
        const cine = name === 'scene', menu = name === 'hangar' || cine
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
          g.opts.practice = !name.startsWith('boss_')
          if(g.task) g.task.brief=true
          if(name.startsWith('raid_')){
            g.wave=4
            pilot.fire=99
            g.addWave()
          }else if(name==='merge'||name==='together') {
            g.opts.cinema=false
            g.spawnBoss()
            g.boss.z=36
            g.hit(g.boss,1e6)
            g.opts.cinema=name==='merge'
            g.hit(g.boss,1e6)
            if(name==='together'){
              for(const node of g.actors.filter(a=>a.echo!==undefined))g.hit(node,1e4)
              if(g.allies.length!==5)throw Error('timeline allies')
              pilot.grace=0
            }
          }else if(od) {
            while (g.actors.length < 7) g.addWave()
            g.actors.length = 7
          } else if (name === 'storm') {
            g.beams.push(g.uidFor({ type: 1, x: 1.7, y: 0, t: 2.5, r: .84, angle: -.32, total: 2.5, life: .13 }))
          } else if (name.startsWith('boss_')) {
            g.spawnBoss()
            Object.assign(g.boss, { t:3,z:44,fire:.22,beam:5.8,rage:true,enrageTime:3 })
          } else if (name === 'mini') {
            if (g.miniRun) { g.miniRun.warned[0] = true; g.miniRun.warnAt[0] = -Infinity }
            g.nextWave = Infinity
          } else {
            pilot.fire=99
          }
        }
        let time = 0
        qa.record = (k, o) => qa.synth(ctx19, k, o, 2, offset + time)
        const scene = () =>
          cine ? qa.cinema({i:0,t:start+time,success:true,codes:[0,4]},qa.store) : qa.render({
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
        for (let i = 0; i < Math.round(seconds * fps); i++) {
          time = i / fps
          if (g) {
            if ((od||name==='together') && i === 0) g.gainOd(pilot, 1000)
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
              if(!od) {inp.tx=3.6*Math.sin(time*1.47);inp.ty=1.38*Math.cos(time*1.35)}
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
          const save = [15, 48, 85, 110, 132, 174, 240, 278].includes(i)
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
          if (g||cine) c.drawImage($('#hud'), 0, 0, 1280, 720)
          if (menu && !cine) {
            c.fillStyle = '#a9f3ff'
            c.font = '600 17px sans-serif'
            c.fillText('S T E L L A R   /   A S S A U L T', 76, 255)
            c.fillStyle = 'white'
            c.font = '900 77px sans-serif'
            c.fillText('第七秒', 70, 349)
            c.fillStyle = '#b8d5de'
            c.font = '500 20px sans-serif'
            c.fillText('ALPHA 22    /    THE SEVENTH SECOND', 76, 400)
          }
          if (!menu && name!=='merge') {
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
            c.fillText('STELLAR ASSAULT     /     ALPHA 22', -18, 7)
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
    fs.writeFileSync('build/combat22.raw', Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64'))))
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
