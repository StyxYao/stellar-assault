import { launch } from './base.mjs'
import { root,server } from './site.mjs'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { b, p } = await launch()
const errors = [],
  fps = 30,
  duration = 32.5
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
    'build/album26.mp4',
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
    qa.store.cinema=false
    qa.act('mode0')
    qa.act('start')
    window.offset = 0
  }, duration)
  await p.exposeFunction('grab26', async (jpeg) => {
    const data = Buffer.from(jpeg.split(',')[1], 'base64')
    if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
    frames++
  })
  for (const [kind,key,code,stage,weapon,sec,label] of [
    ['bay','VECTOR',0,0,0,2,'矢量'],
    ['bay','AEGIS',3,0,0,2,'神盾'],
    ['bay','PHANTOM',6,0,0,2,'幻影'],
    ['film','inbound26',0,3,0,4,'护航'],
    ['fly','VECTOR',0,1,3,4,'追踪齐射'],
    ['fly','AEGIS',3,3,2,4,'离子折射'],
    ['fly','PHANTOM',6,2,1,4,'分身散射'],
    ['cross','',0,3,0,4.5,'缄默号'],
    ['film','lost26',0,3,0,3,'失火'],
    ['film','safe26',0,3,0,3,'签收'],
  ]) {
    await p.evaluate(async(kind,key,code,stage,weapon,sec,label,fps)=>{
      const $=s=>document.querySelector(s), el=document.createElement('canvas')
      el.width=1280;el.height=720
      const c=el.getContext('2d',{alpha:false}), sky=$('#sky'), bay=kind==='bay', film=kind==='film'
      const cut=kind==='cross'?qa.chapter25(9,code):null
      const g=cut?cut.g:bay||film?null:new qa.game.constructor({stage,codes:[code]},qa.game.notify)
      const v=document.createElement('video')
      if (film) {
        v.muted=true;v.playsInline=true
        const ready=new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=reject})
        v.src='./'+key+'.mp4'
        await ready
        qa.overture(ctx19,key==='inbound26'?6:7,0,{music:0,sound:2,arkFilm:true,rescued:key!=='lost26'},offset)
      }
      if (kind==='fly') {
        qa.store.code=code
        const ship=g.team[0]
        if(ship.code!==code) throw Error('wrong ship '+ship.code+' != '+code)
        Object.assign(g,{entry:0,timer:18.2,travel:690,nextWave:18.25})
        Object.assign(ship,{level:8,grace:200,weaponLock:true,weapon})
        for(let i=0;i<90;i++)g.step(1/60,[{tx:0,ty:0}])
      }
      const draw=t=>qa.render({game:g,state:g?'play':'menu',code,t:g?g.timer+(cut?t:0):t+code*3,dt:1/fps,settings:qa.store,stage})
      if(!film){draw(0);await sky.decode()}
      const wash=c.createLinearGradient(0,0,0,720)
      wash.addColorStop(0,'#02081133');wash.addColorStop(.48,'#07152c20');wash.addColorStop(1,'#01051587')
      for(let j=0;j<Math.round(fps*sec);j++) {
        const t=j/fps
        if(film) {
          await new Promise(r=>{v.onseeked=r;v.currentTime=t})
          c.drawImage(v,0,0,1280,720)
        } else {
          if(cut)cut.seek(t)
          if(kind==='fly'){
            qa.record=(k,o)=>qa.synth(ctx19,k,o||{},1,offset+t)
            if(!j)g.gainOd(g.team[0],150)
            for(let i=0;i<2;i++)g.step(1/60,[{tx:Math.sin(t*1.85)*2.65,ty:Math.sin(t*2.6)*1.25}])
            qa.record=null
          }
          draw(t)
          if(g)qa.hud(g,'play',1/fps,g.timer+t)
          const r=Math.max(1280/sky.naturalWidth,720/sky.naturalHeight),w=sky.naturalWidth*r,h=sky.naturalHeight*r
          c.save()
          const m=new DOMMatrix(getComputedStyle(sky).transform)
          c.translate(640,360);c.transform(m.a,m.b,m.c,m.d,m.e,m.f)
          c.drawImage(sky,-w/2,-h/2,w,h);c.restore()
          c.fillStyle=wash;c.fillRect(0,0,1280,720)
          c.drawImage($('#view'),0,0,1280,720)
          if(g)c.drawImage($('#hud'),0,0,1280,720)
        }
        if (kind!=='cross') {
          const x=bay?84:kind==='fly'?953:40,y=bay?284:kind==='fly'?35:564
          c.save()
          c.translate(x-Math.pow(Math.max(0,1-t*6),3)*38,y)
          c.shadowColor='#020310';c.shadowBlur=12
          if (!bay){
            const shade=c.createLinearGradient(-8,0,275,0)
            shade.addColorStop(0,'#030b1ac9');shade.addColorStop(1,'#030b1a00')
            c.fillStyle=shade;c.fillRect(-8,-11,284,77)
          }
          c.fillStyle=key==='lost26'?'#ff955d':'#8dfff4';c.fillRect(0,0,3, bay?99:56)
          c.font='bold 15px Arial'
          c.fillText(bay?'STELLAR ASSAULT    /    ALPHA 26':film?'UE 5.9     /     04   '+(key==='inbound26'?'INBOUND':key==='lost26'?'B':'A'):'WEBGL   /   '+key+'   OD',16,14)
          c.fillStyle='#fff'
          c.font=bay?'900 57px Arial':'bold 27px sans-serif'
          c.fillText(bay?key:label,14,bay?81:52)
          if(bay){c.font='bold 20px sans-serif';c.fillStyle='#acccdc';c.fillText('机库实机    /    '+label,16,135)}
          c.restore()
        }
        await grab26(el.toDataURL('image/jpeg',.95))
      }
      offset+=sec
    },kind,key,code,stage,weapon,sec,label,fps)
    console.log('shot',kind,key,'frames',frames)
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
  fs.writeFileSync('build/album26.raw', Buffer.concat(chunks.map((x) => Buffer.from(x, 'base64'))))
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
