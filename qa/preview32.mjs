import { launch } from './base.mjs'
import { root, server } from './site.mjs'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = [],
  fps = 60,
  duration = 36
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
    'build/album32.mp4',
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
    ['evade','lens',0,0,0,3,'白热星芒'],
    ['evade','macro',6,1,1,4,'半速回放'],
    ['evade','01',0,0,0,5,'VECTOR'],
    ['evade','02',3,3,2,5,'AEGIS'],
    ['evade','03',6,1,1,5,'PHANTOM'],
    ['shift','04',0,2,2,4,'裂颚'],
    ['final','05',0,4,2,10,'回响突入'],
  ]) {
    await p.evaluate(
      async (kind, key, code, stage, weapon, sec, label, fps) => {
        const $ = (s) => document.querySelector(s),
          el = document.createElement('canvas')
        el.width = 1280
        el.height = 720
        const c = el.getContext('2d', { alpha: false }),
          sky = $('#sky'),
          macro = key === 'macro', isolate = key === 'lens', rate = macro ? .5 : 1
        const g=Object.assign(qa.game,new qa.game.constructor({stage,codes:[code],cinema:true},qa.game.notify))
        const pilot=g.team[0]
        {
          qa.store.code = code
          Object.assign(pilot, { level: 6, grace: 20, weaponLock: true, weapon })
          Object.assign(g, {
            timer: 360,
            travel: 11200,
            nextWave: 999,
          })
          if (kind === 'evade') {
            Object.assign(g, { wave: 18, travel: 2830, timer: 71, nextWave: 999, entry: 0 })
            Object.assign(pilot, { grace: 0, fire: macro || isolate ? 12 : 1.78, level: 3 })
          } else {
            g.spawnBoss()
            g.entry = 0
            const b = g.boss
            Object.assign(b, { z: 37, t: 20, deployed: true, hp: b.max * 0.51 })
            if(kind==='final'){
              g.hit(b,1e6)
              for(let step=0;step<2;step++){
                g.warp=9.99
                g.step(.018)
                if(!step)g.hit(g.boss,1e6)
              }
              pilot.fire=8.1
              g.boss.cycle=1
              if(g.boss.guard!==5)throw Error('Missing echoes')
            }
          }
        }
        const draw = (t) =>
          qa.render({
            game: g,
            state: 'play',
            code,
            t: offset + t*rate,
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
          const j = frame * rate/2 + (isolate ? 19 : macro ? 12 : 0)
          {
            qa.record = (k, o) =>
              qa.synth(ctx19, k, o || {}, kind === 'evade' && k === 'perfect' ? 2 : 0.87, offset + t)
            // Controlled cut points, actual hit, wingman, roll and exit paths.
            if (kind === 'final') {
              if ([68, 115, 166, 206, 236].includes(j)) {
                const target = g.actors.find((a) => a.echo != null && a.hp > 0)
                if (target) g.hit(target, 1e6)
              }
              if (j === 282 && !g.boss.salvo28) throw Error('No combined salvo')
            }
            if (kind === 'shift' && j === 12) {
              g.boss.hp = 0.51 * g.boss.max
              g.hit(g.boss, g.boss.max * 0.035)
              if (!g.shift25) throw Error('shift missing')
            }
            if (kind === 'evade' && j === 19) g.shoot({ x: pilot.x, y: pilot.y, z: isolate ? 12.55 : 20 }, 0, 0, 20)
            if (!macro && !isolate && kind === 'evade' && j === 55) g.addWave()
            if (kind === 'shift') qa.syncContact25(g, 'play', qa.store, ctx19, offset + t)
            const at = isolate ? 32 : 43
            g.step(rate / fps, [
              kind === 'evade' && j < at+5
                ? { roll:j===at, x:j>=at?(code===3?-1:1):0 }
                : { tx:Math.sin(t*rate*1.7)*2, ty:.48*Math.cos(t*rate*2.7) },
            ])
            if(kind==='evade' && j===at+1 && g.evades!==1)
              throw Error('missed evade ' + code + ' ' + g.evades)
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
            if (!macro && !isolate) c.drawImage($('#hud'), 0, 0, 1280, 720)
          }
          if (isolate || macro) {
            const [cx,cy]=qa.coreProject31(pilot)
            if(isolate){
              c.fillStyle='black'
              c.fillRect(0,0,1280,720)
              c.save()
              c.translate(640,343)
              c.scale(1.74,1.74)
              c.translate(-cx,-cy)
              qa.expose32(c)
              c.restore()
              c.save()
              c.textAlign='center'
              c.font='bold 18px Orbit, sans-serif'
              c.fillStyle='#8edfff'
              c.fillText('S T E L L A R    A S S A U L T      /      3 2',640,632)
              if(t>.92){
                c.globalAlpha=Math.min(1,(t-.92)*3.1)
                c.font='bold 52px sans-serif'
                c.fillStyle='#f0fbff'
                c.fillText('白   热   星   芒',640,343)
                c.font='bold 19px Raj, sans-serif'
                c.fillStyle='#82caff'
                c.fillText('P E R F E C T     E V A D E',640,392)
              }
              c.restore()
            } else {
              const width=706+122*Math.min(1,Math.max(0,(t-2)*.5)), height=width*9/16
              c.drawImage(el,Math.max(0,Math.min(1280-width,cx-width/2)),Math.max(0,Math.min(720-height,cy-height*.64)),width,height,0,0,1280,720)
              c.save()
              c.font='bold 21px Raj, sans-serif'
              c.shadowColor='#001327'
              c.shadowBlur=6
              c.fillStyle='#d4fbff'
              c.fillText('0.5 ×    /    半速回放',42,57)
              c.font='bold 24px sans-serif'
              c.fillStyle='#ecfdff'
              c.fillText(pilot.riposte>0?'完美规避     /     反击 +45%':j<33?'PHANTOM     /     弹道接近':j<40?'白光亮起     /     准备':'闪避窗口     /     翻滚',42,669)
              c.restore()
            }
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
  fs.writeFileSync('build/album32.raw', Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64'))))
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
