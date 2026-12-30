// Alpha 45 trailer recorder. Rerunnable: node qa/trailer45.mjs [--preview]
import { launch } from './base.mjs'
import { root, server } from './site.mjs'
import { once } from 'node:events'
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const VERT = false
const PREVIEW = process.argv.includes('--preview')
const collapse = process.argv.includes('--collapse')
const DIR = collapse ? 'build/planet441' : 'build/trailer45'
fs.mkdirSync(DIR, { recursive: true })
const W = VERT ? 1080 : 1920,
  H = VERT ? 1920 : 1080,
  FPS = 60,
  DUR = collapse ? 9 : VERT ? 15 : 60

const SHOTS = Object.entries(collapse ? {COLLAPSE:9} : {
  BAY:2.5,ARK:3.5,GUN01:5,WRECK:2.5,ENTRY03:3.5,STORM:2,EXIT04:4,
  VECTOR:2.5,AEGIS:2.5,PHANTOM:3,FOLD04:7.5,MOON03:5.5,COLLAPSE:4,
  B0:1,B1:1,B2:1,B3:1,B4:1,CRYSTAL:3,WINGS:4,
}).map(([name,d])=>({name,frames:d*60,tail:false}))
const TOTAL = SHOTS.reduce((n, s) => n + s.frames, 0)
assert.equal(TOTAL, DUR * FPS)
// audio offset per shot
{
  let a = 0
  for (const s of SHOTS) {
    s.offset = a
    a += s.frames / FPS
  }
}

const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7)
const PREVAT = new Set((process.argv.find((a) => a.startsWith('--at=')) || '--at=0').slice(5).split(',').map(Number))
const tag = VERT ? 'vertical' : 'main'
const videoOut = DIR + '/video-' + tag + '.mp4'
const rawOut = DIR + '/sfx-' + tag + '.f32'

let encoder = null
if (!PREVIEW) {
  encoder = spawn(
    'ffmpeg',
    [
      '-loglevel', 'error', '-y',
      '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0',
      '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13',
      '-pix_fmt', 'yuv420p', '-r', String(FPS), videoOut,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
}

const { b, p } = await launch()
const errors = []
let frames = 0
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('INVALID_OPERATION')) errors.push(m.text().slice(0, 1200))
})

function boot(cfg) {
 const collapseMode=cfg.collapse
// Chromatic restrained lower thirds. Lettering is composed on the capture,
// leaving the game's UI and reticles outside the trailer title safe area.
function card44(T,j){
  const {c,W,H,name}=T, u=j/60
  const map={
   BAY:['00   /   FLIGHT RECORDER','爸的求救信号，只有六秒。'],
   ARK:['01   /   CONVOY','救援舰队已抵达星门。'],
   COLLAPSE:['07   /   EVENT HORIZON','这一次，整颗行星都没能逃出去。'],
   GUN01:['02   /   DAWN ORBIT','轨道炮锁定了救援舰。'],
   BREAK:['03   /   THUNDERHEAD','副门断裂'],
   WRECK:['03   /   DEAD TRANSIT','穿过残骸。别点火。'],
   ENTRY03:['04   /   FRACTURED MANTLE','门还亮着，冲！'],
   VECTOR:['VECTOR    /    01','全域爆破'],AEGIS:['AEGIS    /    02','护盾重构'],PHANTOM:['PHANTOM    /    03','极限闪避'],
   FOLD04:['05   /   TEMPORAL FAULT','等等。它刚才已经被击毁了。'],
   MOON03:['06   /   TIDAL REVERSAL','连相撞的星体也在倒退。'],
   CRYSTAL:['08   /   BEYOND THE CLOCK','谁在重写这六秒？'],
  }
  c.save()
  if(name==='TITLE'){
   c.fillStyle='#02050a'; c.fillRect(0,0,W,H)
   const a=Math.min(1,u*6,(3-u)*2.4)
   c.globalAlpha=a
   c.translate(W/2,H/2)
   c.scale(1+u*.022,1+u*.022)
   const g=c.createRadialGradient(0,-20,1,0,0,690)
   g.addColorStop(0,'#123353');g.addColorStop(1,'rgba(0,14,31,0)')
   c.fillStyle=g;c.fillRect(-900,-500,1800,1000)
   for(let i=0;i<480;i++){
     let b=i*2.399,d=(i*43%985)*(1+.054*u)
     c.fillStyle=i%4?'#88ceff77':'#ffe4bb99'
     c.fillRect(Math.cos(b)*d,Math.sin(b)*d,(i%5)*.45,.9)
   }
   c.textAlign='center'
   c.font='800 137px "PingFang SC",sans-serif'; c.letterSpacing='20px'
   c.fillStyle='#f2fbff';c.shadowColor='#4cb3ffab';c.shadowBlur=22
   c.fillText('星海强袭',10,8)
   c.font='600 27px Orbitron, sans-serif';c.letterSpacing='12px'
   c.fillStyle='#94ddff';c.fillText('STELLAR ASSAULT   3D',6,78)
   c.fillStyle='#ffc080';c.fillRect(-68,127,136,2)
   c.font='500 23px "PingFang SC",sans-serif';c.letterSpacing='8px'
   c.fillText('六秒之后',4,191)
  } else {
   const edge=c.createLinearGradient(0,710,0,H)
   edge.addColorStop(0,'#01071200');edge.addColorStop(1,'#0107129c')
   c.fillStyle=edge;c.fillRect(0,710,W,H-710)
   const item=name==='FOLD04'&&u<2 ? ['05   /   TEMPORAL FAULT','环舰右舷，来袭！'] : map[name]
   if(item){
    const delta=T.duration-u
    const k=Math.min(1,u*5,delta*4,name==="FOLD04"?Math.abs(u-2)*6:1)
    c.globalAlpha=Math.max(k,0)
    c.translate(102-(1-k)**2*55,894)
    c.fillStyle='#ffc685'; c.fillRect(0,-15,52*k,3)
    c.font='600 18px Orbitron, sans-serif'; c.letterSpacing='3px'
    c.shadowColor='#010611';c.shadowBlur=7;c.fillStyle='#b5e9ff'
    c.fillText(item[0],68,-7)
    c.font='600 46px "PingFang SC",sans-serif';c.letterSpacing='3px'
    c.fillStyle='#f3fcff';c.fillText(item[1],-2,60)
   }
  }
  c.restore()
}

  const { W, H, FPS } = cfg
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d', { alpha: false })
  const wash = c.createLinearGradient(0, 0, 0, H)
  wash.addColorStop(0, '#02081133')
  wash.addColorStop(0.48, '#07152c20')
  wash.addColorStop(1, '#01051587')
  const sky = document.querySelector('#sky')
  const T = (window.T43 = {
    W, H, FPS, c, canvas, wash, sky,
    g: null, stage: 0, code: 0, kind: 'play', hud: true, black: false, silent: false,
    offset: 0, start: 0, blackTail: false, name: '',
    audio: null,
    flight(stage, code, o = {}) {
      const C = qa.game.constructor
      const fresh = new C({ stage, codes: [code], cinema: true }, (window.live43 ??= qa.game.notify))
      const g = Object.assign(qa.game, fresh)
      Object.assign(g, {
        timer: o.timer ?? 20,
        travel: (o.timer ?? 20) * 36,
        entry: 0,
        nextWave: 999,
        wave: 18,
      })
      if (g.miniRun) g.miniRun.cleared = g.miniRun.schedule.length
      if (g.task) {
        g.task.brief = true
        g.task.disabled = true
      }
      const pilot = g.team[0]
      Object.assign(pilot, {
        level: o.level ?? 8,
        grace: 0,
        weaponLock: true,
        weapon: o.weapon ?? 0,
        x: 0,
        y: 0,
      })
      if (o.bombs !== undefined) pilot.bombs = o.bombs
      return g
    },
    async prepare(name, opt) {
      const $ = (s) => document.querySelector(s)
      T.name = name
      T.kind = 'play'
      T.hud = true
      T.black = false
      T.blackTail = !!opt.tail
      T.start = opt.start || 0
      T.offset = opt.offset || 0
      T.rolled = false
      T.perfectAt = undefined
      T.ph = null
      T.phase = 'drift'
      T.vert = !!opt.vert
      T.blackFrom = name === 'WINGS' && opt.tail !== false ? (opt.frames || 0) - 2 : Infinity
      let g = null
      T.duration=opt.frames/60
      if(name==='COLLAPSE')g=T.flight(4,0,{timer:collapseMode?131.55:133.8})
      else if(name==='ARK')g=T.flight(0,0,{timer:.2})
      else if(name==='ORBIT')g=T.flight(2,0,{timer:17.4})
      else if(name==='BREAK'){g=T.flight(1,0,{timer:126});g.witness41=7.48}
      else if(name==='WRECK')g=T.flight(3,3,{timer:60.58,weapon:3})
      else if(name==='STORM'){g=T.flight(1,6,{timer:94,weapon:2});g.addWave();g.addWave()}
      else if(/^B[0-4]$/.test(name)){
        g=qa.chapter25(Number(name[1])*3+1,0).seek(4.62)
      }else if(name==='CRYSTAL'){
        qa.act('home');qa.store.cinema=false;qa.act('practice');qa.store.cinema=true;g=qa.game; if(!g.beyond){g.warp=9.995;g.step(1/60)}
      }else if (name === 'FOLD04') {
        g = T.flight(3, 0, { timer: 150.55, weapon: 0 })
      } else if (name === 'BAY') {
        T.kind = 'menu'
        T.hud = false
      } else if (name === 'GUN01') {
        g = T.flight(0, 0, { timer: 47, weapon: 0 })
        g.witness41 = 9.6
        T.hud = false
      } else if (name === 'ENTRY03') {
        g = T.flight(2, 0, { timer: 251.62, weapon: 0 })
      } else if (name === 'EXIT04') {
        g = T.flight(3, 0, { timer: 114.66, weapon: 0 })
      } else if (name === 'MOON03') {
        g = T.flight(2, 0, { timer: 164, weapon: 0 })
        g.witness41 = 7.45
        T.hud = false
      } else if (name === 'VECTOR') {
        g = T.flight(0, 0, { timer: 22, weapon: 0 })
        g.addWave()
        g.addWave()
      } else if (name === 'AEGIS') {
        g = T.flight(0, 3, { timer: 22, weapon: 1 })
        g.addWave()
        g.addWave()
      } else if (name === 'PHANTOM') {
        g = T.flight(0, 6, { timer: 24, weapon: 0 })
        g.addWave()
      } else if (name === 'GUARD04') {
        g = T.flight(3, 0, { timer: 47, weapon: 0 })
        g.witness41 = 9.6 - 0.65
        T.hud = false
      } else if (name === 'WINGS') {
        qa.act('home')
        qa.act('fused28')
        g = qa.game
        for (const a of g.actors.filter((a) => a.node)) g.hit(a, a.max * 2)
      } else if (name === 'TITLE') {
        T.black = true
        T.hud = false
      }
      T.hud = collapseMode
      if (['ARK','COLLAPSE','ORBIT','WRECK','ENTRY03','EXIT04','FOLD04','CRYSTAL'].includes(name))g.team[0].fire=12
      T.g = g
      T.stage = g ? g.stage : 0
      T.code = g?.team?.[0]?.code || 0
      T.drawn = false
      T.drew = 0
      // first draw and backdrop decode
      if (!T.black) {
        T.paint(0)
        const timeout = performance.now() + 12000
        while (sky.dataset.resolution !== 'full' && performance.now() < timeout)
          await new Promise(requestAnimationFrame)
        await sky.decode().catch(() => {})
        // discard expired debris / warm caches
        const warm = name === 'WINGS' ? 0 : 10
        for (let k = 0; k < warm; k++) T.paint(k / 60)
      }
      // scene-specific pre-roll
      if (opt.start) {
        for (let j = 0; j < opt.start; j++) T.step(j, true)
      }
      T.frame = 0
    },
    input(name, j, t, g) {
      const p = g.team[0]
      if (name === 'FOLD04') {
        if (T.vert) return { tx: 5.0 + Math.sin(t * 1.2) * 0.8, ty: -0.5 }
        return { tx: Math.sin(t * 1.65) * 1.8, ty: 0.42 * Math.cos(t * 2) }
      }
      if (name === 'EXIT04')
        return { tx: Math.sin(t * 1.65) * 1.8, ty: 0.42 * Math.cos(t * 2) }
      if (name === 'ENTRY03') {
        return { tx: Math.sin(t * 1.55) * 1.5 + (t > 5.1 ? 2.6 : 0), ty: 0.36 * Math.cos(t * 1.9) }
      }
      if (name === 'VECTOR') return { tx: Math.sin(t * 1.65) * 1.6, ty: 0.4 * Math.cos(t * 2) }
      if (name === 'AEGIS') return { tx: Math.sin(t * 1.5) * 1.4, ty: 0.36 * Math.cos(t * 2) }
      if (name === 'PHANTOM') {
        if (T.phase === 'wait') return { tx: T.hold.x, ty: T.hold.y }
        if (T.phase === 'roll') return { tx: T.hold.x + 3.4, ty: T.hold.y, roll: true }
        if (T.phase === 'dodge') return { tx: T.hold.x + 2.4, ty: T.hold.y }
        if (T.phase === 'after') return { tx: Math.sin(t * 1.4) * 1.4, ty: 0.3 * Math.cos(t * 2) }
        return { tx: Math.sin(t * 1.4) * 1.0, ty: 0.3 * Math.cos(t * 2) }
      }
      return { tx: Math.sin(t * 1.6) * 1.5, ty: 0.36 * Math.cos(t * 2) }
    },
    audioHook() {
      const ctx = T.audio
      if (!ctx || !T.g || T.silent) return () => {}
      const t = T.offset + T.frame / T.FPS
      const g = T.g
      qa.record = (k, o) => {
        // Second ring-ship hit: drop the low end, leave only a metal shard.
        if (T.name === 'FOLD04' && k === 'fold43' && o?.kind === 'strike' && T.frame/T.FPS > 6.5) {
          qa.synth(ctx, 'crack', { x: o.x, z: o.z }, 2.4, t)
          qa.synth(ctx, k, o, 0.28, t)
          return
        }
        const gain =
          ['bomb', 'perfect', 'break', 'shieldBreak', 'shieldRestore', 'converge28'].includes(k)
            ? 1.75
            : k === 'shot'
              ? 0.9
              : 0.8
        qa.synth(ctx, k, o || {}, gain, t)
      }
      return () => {
        qa.record = null
      }
    },
    step(j, silent) {
      const g = T.g
      const t = j / T.FPS
      const name = T.name
      T.frame = j
      if (T.black) return
      if (T.kind === 'menu') return
      const release = silent ? () => {} : T.audioHook()
      if(name==='BREAK'){
        g.step(1/T.FPS)
      } else if (/^B[0-4]$/.test(name)){
        g.entry-=1/T.FPS
        if(!j&&!silent)qa.synth(T.audio,'boss',g.boss,1,T.offset)
      } else if (name === 'GUN01') {
        if (j === 0) g.event('spectacle41', { kind: 'charge', index: 0, x: -3 })
        else g.step(1 / T.FPS)
      } else if (name === 'MOON03') {
        if (j === 0) T.phase="moon"
        else g.step(1 / T.FPS)
      } else if (name === 'GUARD04') {
        if (j === 0) g.event('spectacle41', { kind: 'charge', index: 3, x: -3 })
        else g.step(1 / T.FPS)
      } else if (name === 'VECTOR') {
        if (j === 0) g.addWave()
        if (j === 58) g.useBomb(g.team[0])
        if (j === 96) g.addWave()
        if (j === 120) g.addWave()
        g.step(1 / T.FPS, [T.input(name, j, t, g)])
        if (!silent) qa.engine(T.audio, g, 1.2, qa.course(g), 0, T.offset + t)
      } else if (name === 'AEGIS') {
        const p = g.team[0]
        if (j === 0) g.addWave()
        if (j === 40) {
          Object.assign(p, { shield: 0, force: 'broken', forceT: 7 })
          g.event('shieldBreak', p)
        }
        if (j === 74) g.addWave()
        if (j === 104) g.addWave()
        if (j === 112) g.useBomb(p)
        g.step(1 / T.FPS, [T.input(name, j, t, g)])
        if (!silent) qa.engine(T.audio, g, 1.2, qa.course(g), 0, T.offset + t)
      } else if (name === 'PHANTOM') {
        const p = g.team[0]
        if (j === 0) g.addWave()
        if (j === 12) {
          T.hold = { x: p.x, y: p.y }
          T.phase = 'wait'
          g.shoot({ x: p.x, y: p.y, z: p.z + 10, typeId: 0, side: 1 }, p.x, p.y, 15, 0)
        }
        let close = null
        if (T.phase === 'wait') {
          for (const o of g.shots) {
            if (!o.hostile || o.dead || o.vz >= 0) continue
            if (Math.abs(o.x - p.x) > 0.9 || Math.abs(o.y - p.y) > 0.9) continue
            const eta = (o.z - p.z) / -o.vz
            if (eta > 0 && eta < 0.24 && (!close || eta < close.eta)) close = { eta, o }
          }
          if (close && p.cool <= 0) {
            T.phase = 'roll'
            T.rolled = true
          }
        }
        if (T.perfectAt !== undefined && j === T.perfectAt + 22) {
          p.od = 92
          g.gainOd(p, 12)
        }
        if (j === 96) g.addWave()
        if (j === 120) g.addWave()
        g.step(1 / T.FPS, [T.input(name, j, t, g)])
        if (T.perfectAt === undefined && p.perfect > 0.3) {
          T.perfectAt = j
          T.phase = 'dodge'
        }
        if (T.phase === 'roll' && j > 0 && p.perfect <= 0 && p.roll <= 0) T.phase = 'dodge'
        if (T.perfectAt !== undefined && j >= T.perfectAt + 30 && T.phase === 'dodge') T.phase = 'after'
        if (!silent) qa.engine(T.audio, g, 1.2, qa.course(g), 0, T.offset + t)
      } else if (name === 'WINGS') {
        g.step(1 / T.FPS, [T.input(name, j, t, g)])
        if (!silent) qa.engine(T.audio, g, 1.1, qa.course(g), 0, T.offset + t)
      } else {
        g.step(1 / T.FPS, [T.input(name, j, t, g)])
        if (!silent) qa.engine(T.audio, g, 1.2, qa.course(g), 0, T.offset + t)
      }
      release()
      if (!silent && !/^B[0-4]$/.test(name) && !['GUN01', 'MOON03', 'GUARD04', 'WINGS'].includes(name))
        qa.updateAlerts29(g, 'play', T.audio, 2, null, 1 / T.FPS, (ctx, pp, v) =>
          qa.strike29(ctx, pp, v, null, T.offset + t),
        )
    },
    paint(j) {
      const g = T.g
      const c = T.c
      const { W, H } = T
      if (T.black || T.frame >= T.blackFrom) {
        c.fillStyle = '#000'
        c.fillRect(0, 0, W, H)
        return
      }
      const tt = T.offset + j / T.FPS
      qa.render({
        game: g,
        state: T.kind, view45:T.kind==='menu'?(j<14?'menu':j<89?'school':'archive'):T.kind,
        code: T.code,
        t: tt,
        dt: 1 / T.FPS,
        settings: qa.store,
        stage: T.stage,
      })
      if (g && T.hud) {
        let boss = g.boss
        const quiet = ['FOLD04', 'ENTRY03', 'EXIT04'].includes(T.name)
        if (quiet && !boss) g.boss = { hp: 0 }
        qa.hud(g, 'play', 1 / T.FPS, g.timer)
        if (quiet && !boss) g.boss = boss
      }
      const sky = T.sky
      if (sky.naturalWidth) {
        const r = Math.max(W / sky.naturalWidth, H / sky.naturalHeight)
        const w = sky.naturalWidth * r
        const h = sky.naturalHeight * r
        c.save()
        const m = new DOMMatrix(getComputedStyle(sky).transform)
        c.translate(W / 2, H / 2)
        c.transform(m.a, m.b, m.c, m.d, m.e, m.f)
        c.drawImage(sky, -w / 2, -h / 2, w, h)
        c.restore()
        c.fillStyle = T.wash
        c.fillRect(0, 0, W, H)
      }
      c.drawImage(document.querySelector('#view'), 0, 0, W, H)
      if (g && T.hud) c.drawImage(document.querySelector('#hud'), 0, 0, W, H)
    },
    async frameToJpeg(j) {
      // For play shots the simulation advances here; menu/title just paint.
      T.frame = j
      if (T.black) {
        T.paint(j)
      } else {
        T.paint(j)
      }
      if (T.name === 'TITLE' || T.blackTail) {
        // nothing special; black tail handled by caller
      }
      return T.canvas.toDataURL('image/jpeg', 0.94)
    },
  })
  window.T43StepAndPaint = (j) => {
    const T = window.T43
    T.step(j)
    T.paint(j)
    if(!collapseMode)card44(T,j)
    return T.canvas.toDataURL('image/jpeg', 0.94)
  }
}

try {
  await p.setViewport({ width: W, height: H, deviceScaleFactor: 1 })
  await p.goto(root + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(async (cfg) => {
    qa.freeze = true
    Object.assign(qa.store, {
      quality: 2, view: 0, cinema: true, calm: false, sound: 2, music: 0,
    })
    await document.fonts.ready
    qa.act('mode0')
    qa.act('timing28')
  }, { W, H })
  await p.evaluate(boot, { W, H, FPS, collapse })
  await p.evaluate(
    (dur, rate) => {
      window.T43.audio = new OfflineAudioContext(2, Math.round(dur * rate), rate)
      window.T43.audioReady = qa.samples(window.T43.audio)
    },
    DUR,
    48000,
  )
  await p.evaluate(() => window.T43.audioReady)
  await p.exposeFunction('grab43', async (jpeg, label) => {
    const data = Buffer.from(jpeg.split(',')[1], 'base64')
    if (PREVIEW) {
      fs.writeFileSync(DIR + '/prev-' + label + '.jpg', data)
    } else if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    frames++
  })
  for (const shot of SHOTS) {
    if (PREVIEW && ONLY && shot.name !== ONLY) continue
    const n0 = frames
    await p.evaluate(
      async (name, opt) => {
        const T = window.T43
        await T.prepare(name, opt)
      },
      shot.name,
      { offset: shot.offset, start: shot.start || 0, tail: shot.tail !== false, frames: shot.frames, vert: VERT },
    )
    // optional pre-roll already done in prepare
    for (let j = 0; j < shot.frames; j++) {
      if(PREVIEW && ONLY && !PREVAT.has(j)){
        await p.evaluate(i=>window.T43.step(i,true),j)
        continue
      }
      if(PREVIEW && !ONLY && ![Math.floor(shot.frames*.6),shot.frames-5].includes(j)){
        if(!j)await p.evaluate(n=>{for(let i=0;i<n;i++)window.T43.step(i,true)},Math.floor(shot.frames*.6))
        if(j===Math.floor(shot.frames*.6)+1)await p.evaluate((a,b)=>{for(let i=a;i<b;i++)window.T43.step(i,true)},j,shot.frames-5)
        continue
      }
      const jpeg = await p.evaluate((j) => window.T43StepAndPaint(j), j)
      const data=Buffer.from(jpeg.split(',')[1],'base64')
      if (PREVIEW || j===Math.floor(shot.frames*.6)) fs.writeFileSync(DIR+'/prev-'+shot.name+'-'+j+'.jpg',data)
      if (!PREVIEW && !encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
      frames++
    }
    console.log(new Date().toISOString(),'shot', shot.name, 'frames', frames - n0, 'total', frames)
  }
  assert.deepEqual(errors, [])
  if (!PREVIEW) assert.equal(frames, DUR * FPS)
  if (!PREVIEW) {
    const chunks = await p.evaluate(async () => {
      const buf = await window.T43.audio.startRendering()
      const a = buf.getChannelData(0)
      const b = buf.getChannelData(1)
      const raw = new Float32Array(buf.length * 2)
      for (let j = 0; j < buf.length; j++) {
        raw[j * 2] = Math.tanh(a[j])
        raw[j * 2 + 1] = Math.tanh(b[j])
      }
      const data = new Uint8Array(raw.buffer)
      const parts = []
      for (let i = 0; i < data.length; i += 48000)
        parts.push(btoa(String.fromCharCode(...data.subarray(i, i + 48000))))
      return parts
    })
    fs.writeFileSync(rawOut, Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64'))))
    console.log('audio', rawOut, fs.statSync(rawOut).size)
  }
} finally {
  if (encoder) {
    encoder.stdin.end()
    console.log('frames', frames, 'exit', await once(encoder, 'close'))
  }
  server.close()
  await b.close()
  console.log('browser closed')
}
process.exit(0)
