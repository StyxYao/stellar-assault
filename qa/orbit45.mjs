// Menu walkthrough. Keep normal DOM compositing and ship lighting. Sample
// the application RAF at 30Hz regardless of capture machine frame rate.
import {launch} from './base.mjs'
import {root,server} from './site.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const {p,b}=await launch()
const out='docs/qa45/Hangar.mp4'
const enc=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',out],{stdio:['pipe','ignore','inherit']})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
try{
 await p.setViewport({width:1280,height:720})
 await p.evaluateOnNewDocument(()=>{
   const live=window.requestAnimationFrame.bind(window)
   let clock=performance.now(), cb
   window.requestAnimationFrame=fn=>{
    if(fn===cb||String(fn).includes('window.qa?.freeze')){cb=fn;return 0}
    return live(fn)
   }
   window.capture45=()=>{if(cb){cb(clock+=1000/30);return true}return false}
 })
 await p.goto(root+'#qa')
 await p.waitForFunction(()=>!!window.qa && !!document.querySelector('.sa-title img')?.naturalWidth)
 await p.evaluate(async()=>{
  await document.fonts.ready
  Object.assign(qa.store,{music:0,quality:2,calm:false})
  for(let i=0;i<38;i++) if(!capture45())throw new Error('No tick RAF')
 })
 await p.waitForFunction(()=>document.querySelector('#sky').dataset.resolution==='full')
 for(const [id,frames] of [['menu',38],['school',43],['gallery',43],['dispatch',47],['gallery',30],['back',32],['next',22],['archive',43],['back',30],['next',22],['options',42],['access',36],['keys',38],['access',27],['toSettings',27],['back',30],['guide',38],['back',44]]){
  const state=await p.evaluate(key=>{if(key!=='menu')qa.act(key);return qa.state},id)
  console.log(id,state)
  assert.equal(state,({next:'menu',back:'menu',toSettings:'options'})[id]||id)
  for(let j=0;j<frames;j++){
   await p.evaluate(()=>capture45())
   const img=await p.screenshot({type:'jpeg',quality:95,optimizeForSpeed:true})
   if(!enc.stdin.write(img))await once(enc.stdin,'drain')
  }
 }
 assert.deepEqual(errors,[])
}finally{
 enc.stdin.end()
 console.log('encoder',await once(enc,'close'))
 await b.close()
 server.close()
}
