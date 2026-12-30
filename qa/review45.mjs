// Export camera-only views from the five live gallery paths. The game clock
// advances monotonically, including through the local fleet reversal.
import {launch} from './base.mjs'
import {root,server} from './site.mjs'
import {once} from 'node:events'
import {spawn,execFileSync} from 'node:child_process'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='docs/qa45/scenes'
mkdirSync(dir,{recursive:true})
const {b,p}=await launch()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
let child
try {
 await p.setViewport({width:1280,height:720})
 await p.goto(root+'#qa')
 await p.waitForFunction(()=>window.qa?.state==='menu'&&document.querySelector('#sky').dataset.resolution==='full')
 await p.evaluate(()=>{
    qa.freeze=true
    Object.assign(qa.store,{quality:2,calm:false,autoView:true,music:0,sound:0,code:0})
    for(const k of ['school','gallery','dispatch'])qa.act(k)
    const c=document.createElement('canvas')
    c.width=1280;c.height=720
    const context=c.getContext('2d',{alpha:false})
    window.sample45=(frame,encode)=>{
      const a=qa.album25
      const t=a.elapsed=frame/60
      const g=a.seek(t)
      qa.syncContact25(g,'play',qa.store,null)
      qa.render({state:'play',game:g,code:0,t:a.clock+t,dt:1/60,settings:qa.store,stage:a.stage})
      if(!encode)return
      const sky=document.querySelector('#sky')
      context.fillStyle='#020812'
      context.fillRect(0,0,1280,720)
      if(sky.naturalWidth){
        const r=Math.max(1280/sky.naturalWidth,720/sky.naturalHeight)
        const w=sky.naturalWidth*r,h=sky.naturalHeight*r
        const m=new DOMMatrix(getComputedStyle(sky).transform)
        context.save()
        context.translate(640,360)
        context.transform(m.a,m.b,m.c,m.d,m.e,m.f)
        context.drawImage(sky,-w/2,-h/2,w,h)
        context.restore()
      }
      context.drawImage(document.querySelector('#view'),0,0,1280,720)
      return c.toDataURL('image/jpeg',.94).split(',')[1]
    }
 })
 for(const index of [1,3,0,2,4]){
    const fps=index===1?60:30
    const total=await p.evaluate(i=>{
      qa.act('field45-'+i)
      if(qa.album25?.index!==i)throw Error('wrong scene')
      return Math.round(qa.album25.duration*60)
    },index)
    await p.evaluate(async()=>{
      sample45(0,false)
      await new Promise(r=>setTimeout(r,330))
      await document.querySelector('#sky').decode().catch(()=>{})
    })
    const file=dir+'/shot-'+index+'.mp4'
    child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-crf','18','-g','30','-pix_fmt','yuv420p','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit']})
    const done=once(child,'close')
    for(let frame=0;frame<total;frame++){
      const key=frame%(60/fps)===0
      const data=await p.evaluate((n,k)=>sample45(n,k),frame,key)
      if(!key)continue
      const jpg=Buffer.from(data,'base64')
      if(index===1&&[168,183,188,189,190,191,192,195,202,224].includes(frame))
        writeFileSync(dir+'/hit-'+frame+'.jpg',jpg)
      if(!child.stdin.write(jpg))await once(child.stdin,'drain')
    }
    child.stdin.end()
    assert.equal((await done)[0],0)
    child=null
    const count=Number(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-count_frames','-show_entries','stream=nb_read_frames','-of','csv=p=0',file]).toString().split(',')[0])
    assert.equal(count,Math.ceil(total*fps/60))
    console.log(file,count,fps,total/60)
    await p.evaluate(()=>qa.act('albumExit'))
 }
 assert.deepEqual(errors,[])
}finally{
 child?.stdin.end()
 await b.close()
 server.close()
}
