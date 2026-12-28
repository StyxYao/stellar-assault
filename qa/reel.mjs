import { steer } from './pilot.mjs'
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs'
const { b, p } = await launch()
const trial = process.argv.includes('station17')
const salvo = process.argv.includes('salvo')
const intercept = process.argv.includes('intercept')
const quick = process.argv.includes('quick')
const encoder = quick
  ? null
  : spawn(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        trial ? '30' : '60',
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
        '-c:a',
        'aac',
        '-b:a',
        '160k',
        '-shortest',
        '-movflags',
        '+faststart',
        trial ? 'build/station17.mp4' : salvo ? 'build/salvo.mp4' : intercept ? 'build/intercept.mp4' : 'release/Stellar-Assault-3D-preview.mp4',
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    )
let count = 0
async function push(buf) {
  count++
  if (encoder && !encoder.stdin.write(buf)) await once(encoder.stdin, 'drain')
}
try {
  await p.setViewport({ width: 1280, height: 720 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await new Promise((r) => setTimeout(r, 1000))
  await p.evaluate(() => {
    qa.freeze = true
    qa.store.sound = 0
    qa.store.music = 0
  })
  await p.evaluate(() => {
    qa.store.cinema = false
    qa.store.quality = 2
  })
  await p.exposeFunction('pushFrame', async (name, jpeg) => {
    const data = Buffer.from(jpeg.split(',')[1], 'base64')
    if (name) fs.writeFileSync('qa/' + name + '.jpg', data)
    await push(data)
  })
  const ai = fs.readFileSync('qa/sim.mjs', 'utf8').split('export ')[1].split('function run(')[0]
  await p.evaluate(
    async (src, flight) => {
      window.steer = eval('(' + flight + ')')
      window.ai = eval('(' + src + ')')
      qa.freeze = true
      qa.store.sound = 0
      qa.store.music = 0
      window.audioFX = new OfflineAudioContext(2, 30 * 44100, 44100)
      await qa.samples(window.audioFX)
      window.cutStart = 0
    },
    ai,
    String(steer),
  )
  // Chapters, pilot, mode, start time, duration, co-op
  const chapters = trial ? [[0, 0, 1, 0, 16, false]] : salvo
    ? [0, 1, 2, 3, 4].map((s) => [s, [1, 8, 3, 2, 0][s], 1, 0, 6, false])
    : intercept
    ? [1,4,7,3,0,6,8].map((code,i)=>[Math.min(4,i),code,0,[0,1.8,2.9,3.2,2.4,1.9,0][i],i===6?6:4,false,Math.max(0,i-4)])
    : [0, 1, 2, 3, 4].map((s) => [s, [2, 8, 3, 6, 5][s], 1, 0, 6, false])
  for (let clip of chapters) {
    console.log(clip.join(' '), count)
    await p.evaluate(
      async ([stage, code, mode, start, duration, duo, group], quick, salvo, trial) => {
        let $ = (s) => document.querySelector(s)
        qa.act('home')
        if (!!$('[data-do=pilot]') !== duo) qa.act('team')
        qa.store.code = code
        qa.store.second = 3
        qa.act('mode' + (mode ? 1 : 0))
        qa.act(mode === 3 ? 'orbit' : mode === 2 ? 'train' : 'start')
        let g = qa.game
        if (mode !== 3) g.begin(stage)
        if (mode === 0) {
          g.nextWave = 3.6
          g.team[0].level = 4
          // D6: weapons are permanent, so no ammo timer is seeded here.
          g.team[0].weapon = [0, 1, 2, 3, 1][stage]
        }
        // Trailer only. Jump to the approach and stage the two final kills on the music.
        if (group !== undefined) {
          g.entry = 0
          g.nextWave = Infinity
          g.team[0].grace = 12
          g.miniRun.cleared = group
          const {at}=g.miniRun.schedule[group]
          g.timer=at-2.4
          g.step(1/60)
          g.timer=at
          g.team[0].weapon = [0,2,3,1,0,3,0][stage+group]
        }
        if (mode) {
          g.spawnBoss()
          g.boss.z = 36
          g.entry = 0
          if (mode === 4) {
            g.hit(g.boss, 1e6)
            g.opts.cinema = true
            g.boss.fire = 2.6
          } else {
            g.entry = 2.65
            g.boss.z = 44 + Math.sin(3.4 * 0.64) * 5
            g.boss.x = Math.sin(3.4 * [0.63, 0.74, 0.55, 0.58, 0.81][stage]) * (stage === 2 ? 5 : 4.3)
            if (stage === 2) g.boss.x = 5 * Math.tanh(0.6 * g.boss.x)
            g.boss.y = Math.sin(3.4 * (stage === 3 ? 1.28 : 0.87)) * 2.1
            g.boss.t = 3.4
            g.boss.fire = 0.74
            g.boss.beam = 0.34
            g.team[0].weapon = [0, 3, 2, 1, 0][stage]
          }
        }
        if (salvo) {
          g.entry = stage === 0 ? 1.08 : 0
          g.team[0].grace = 7
          g.team[0].level = 4 + stage
          if (stage === 3) g.team[0].weaponLock = true
        }
        if (trial) {
          g.boss.t = 0
          g.boss.beam = 3.25
          g.entry = 1.25
          g.team[0].grace = 17
        }
        let localT = 0
        const scene = () => {
          qa.render({ state: 'play', game: g, code, t: localT, dt: 1 / 60, settings: qa.store, stage })
          qa.hud(g, 'play', 1 / 60, localT)
        }
        scene()
        await $('#sky').decode()
        const el = document.createElement('canvas')
        el.width = 1280
        el.height = 720
        const c = el.getContext('2d', { alpha: false }),
          sky = $('#sky'),
          r = Math.max(1280 / sky.naturalWidth, 720 / sky.naturalHeight) * 1.09,
          sw = sky.naturalWidth * r,
          sh = sky.naturalHeight * r
        let wash = c.createLinearGradient(0, 0, 0, 720)
        wash.addColorStop(0, '#02081133')
        wash.addColorStop(0.48, '#07152c20')
        wash.addColorStop(1, '#01051587')
        for (let frame = -Math.round(start * 60); frame < duration * 60; frame++) {
          const i = frame * 0.5
          localT = start + i / 30
          if (!mode && group === undefined && stage === 0 && i === 1) {
            for (let [j, key] of ['power', 'flux', 'repair', 'laser', 'spread', 'missile'].entries())
              g.drop(key, (j - 2.5) * 2.53, j % 2 ? 1.97 : -1.25, 48 + j * 2)
          }
          if (i === 0) {
            qa.record = (k, o) => {
              const t = window.cutStart + Math.max(0, localT - start)
              if (o.laserCharge || (k === 'ray' && !o.minor))
                (window.laserLog ??= []).push([stage, k, +t.toFixed(3)])
              qa.synth(window.audioFX, k, o, 2, t)
            }
            if (mode === 1) qa.record('boss', g.boss)
          }
          if (mode === 4) {
            g.team[0].hp = g.team[0].max
            if (i === 150) g.hit(g.boss, 1e5)
            if ([537, 598, 662, 707, 740].includes(i)) {
              const shard = g.actors.find((a) => a.node && a.hp > 0)
              if (shard) g.hit(shard, 1e4)
            }
            if (i === 858) g.hit(g.boss, 1e5)
          }
          if(group!==undefined){
            if(stage===4 && group===2 && (i===90 || i===120)){
              const target=g.actors.find(a=>a.mini&&a.hp>0)
              if(target)g.hit(target,target.max*2)
            }else if(stage===3 && i===75){
              const target=g.actors.find(a=>a.mini&&a.hp>0)
              if(target)g.hit(target,target.max*2)
            }
          }
          if (mode === 1 && i === 162) g.hit(g.boss, g.boss.max * 0.56)
          for (let k = 0; k < 1; k++)
            g.step(
              1 / 60,
              g.team.map((p, j) => {
                if (mode === 3) return steer(g)
                if (mode === 2) {
                  const target = g.actors[0]
                  if (!g.lesson.step) return { x: 0.8 }
                  if (g.lesson.step === 1) return { tx: localT > 2.1 ? target?.x : p.x, ty: target?.y }
                  return { roll: true }
                }
                let a = ai(g, p)
                if (mode === 4 || mode === 1) {
                  a.bomb = false
                  if (mode === 4 && i >= 62 && i < 168 && g.boss?.crystal) {
                    a.tx = 5.7
                    a.ty = 0
                  }
                  if (mode === 4 && g.boss?.guard) {
                    const target = g.actors.find((a) => a.node && a.hp > 0)
                    if (target) {
                      a.tx = target.x
                      a.ty = target.y
                    }
                  }
                  if (mode === 4 && i === 783) a.bomb = true
                  if (mode === 1 && i === 154) a.roll = true
                }
                if (j) {
                  a.tx = -a.tx * 0.75
                  a.ty = -a.ty * 0.6
                }
                if (stage === 0) {
                  let pod = g.drops.find((o) => o.kind === 'pod')
                  if (pod && pod.z < 44) {
                    a.tx = pod.x
                    a.ty = pod.y
                  }
                }
                if (!mode) {
                  a.bomb = i === (j ? 93 : 62)
                  if (stage === 2) a.charge = i < 98
                }
                if(group!==undefined){
                  a.charge=p.type===1 && i===0
                  a.bomb=i===45
                  a.roll=i===75 && stage!==3
                  a.dash=i===15 && stage===2
                }
                if (i === 116 && !j && !mode) a.dash = true
                if ((i === 13 || i === 154) && !j && !mode) a.roll = true
                if (salvo) {
                  a.bomb = i === [126, 69, 86, 104, 124][stage]
                  a.charge = stage === 2 && (i === 5 || i === 97)
                  a.weaponLock = stage === 3
                  if (i === 17 && stage === 3) g.drop('missile',p.x,p.y,35)
                  if (i === 16 && stage === 0) g.drop('laser',p.x,p.y,24)
                }
                if (trial) {
                  const target = g.actors.find(o=>o.arrayGun && o.hp>0) || g.boss
                  if (target && i>134) { a.tx=target.x; a.ty=target.y }
                  if (i===354) a.bomb = true
                }
                return a
              }),
            )
          if (i < -60 && i % 25 !== 0) continue
          if (i < 0 && i % 3 !== 0) continue
          if (trial && frame%2) continue
          if (trial && i%30===0) console.log(i,g.boss?.arrayMask,g.boss?.hp)
          scene()
          if (i === duration * 30 - 1 && start > 70) console.log(g.phase)
          if (i < 0) continue
          const name = trial ? ([40,110,156,213,293,354,372,420,470].includes(i)?'../build/trial-'+i:null) : (mode === 4
            ? [
                31, 88, 114, 144, 180, 249, 290, 341, 385, 423, 473, 514, 556, 626, 682, 732, 767, 811, 853,
                874,
              ]
            : [13, 31, 44, 62, 75, 99, 119, 128, 135, 141, 146, 154, 163, 172]
          ).includes(i)
            ? (group!==undefined?'combat-'+group+'-':'shot-') + stage + '-' + mode + '-' + i
            : null
          const extra = null

          if (quick && !name && !extra) continue
          const m = new DOMMatrix(
            (sky.style.transform || 'matrix(1,0,0,1,0,0)').replace(
              /([-0-9.]+)%/g,
              (_, v) => Number(v) * 9 + 'px',
            ),
          )
          c.drawImage(sky, (1280 - sw) / 2 + m.e, (720 - sh) / 2 + m.f, sw, sh)
          c.fillStyle = wash
          c.fillRect(0, 0, 1280, 720)
          c.drawImage($('#view'), 0, 0, 1280, 720)
          c.drawImage($('#hud'), 0, 0, 1280, 720)
          if (i < 5) {
            c.fillStyle = 'rgba(154,211,255,' + (0.3 - i * 0.06) + ')'
            c.fillRect(0, 0, 1280, 720)
          }
          if ((trial || mode === 4 || group===2) && duration * 30 - i < 22) {
            c.fillStyle = 'rgba(0,4,10,' + (1 - (duration * 30 - i) / 22) + ')'
            c.fillRect(0, 0, 1280, 720)
          }
          await window.pushFrame(name || extra, el.toDataURL('image/jpeg', 0.94))
        }
        qa.record = null
        window.cutStart += duration
      },
      clip,
      quick,
      salvo, trial,
    )
  }
  if (!quick) {
    console.log('Laser timeline', await p.evaluate(() => window.laserLog))
    if (count !== (trial ? 480 : 1800)) throw Error('length')
    const chunks = await p.evaluate(async () => {
      const buf = await window.audioFX.startRendering(),
        a = buf.getChannelData(0),
        b = buf.getChannelData(1)
      let raw = new Int16Array(buf.length * 2)
      for (let j = 0; j < buf.length; j++) {
        raw[j * 2] = Math.tanh(a[j]) * 32767
        raw[j * 2 + 1] = Math.tanh(b[j]) * 32767
      }
      let data = new Uint8Array(raw.buffer),
        parts = []
      for (let i = 0; i < data.length; i += 24000)
        parts.push(btoa(String.fromCharCode(...data.subarray(i, i + 24000))))
      return parts
    })
    fs.writeFileSync(trial ? 'build/station17.raw' : salvo ? 'build/salvo.raw' : intercept ? 'build/intercept.raw' : 'build/effects.raw', Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64'))))
  }
} finally {
  if (encoder) {
    encoder.stdin.end()
    console.log('frames', count, 'exit', await once(encoder, 'close'))
  }
  await b.close()
}
