// Policy decisions are Chrome's. Test both without raising the system volume.
import {root,server} from './site.mjs'
import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const sleep=t=>new Promise(r=>setTimeout(r,t)),results=[]
try {
 for(const mode of ['automatic','touch','keyboard']){
  const auto=mode==='automatic', touch=mode==='touch'
  const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--mute-audio','--enable-webgl','--ignore-gpu-blocklist','--autoplay-policy='+(auto?'no-user-gesture-required':'document-user-activation-required')]})
  try {
   const p=await b.newPage()
   const errors=[]
   p.on('pageerror',err=>errors.push(err.message))
   await p.setViewport({width:touch?390:1280,height:touch?844:720,isMobile:touch,hasTouch:touch})
   await p.evaluateOnNewDocument(()=>{
    const Native=Audio
    window.music45=[]
    window.Audio=class extends Native{
      constructor(...args){super(...args); if(args[0]?.includes('bgm-menu'))music45.push(this)}
    }
   })
   await p.goto(root+'#qa')
   await p.waitForFunction(()=>music45[0] && (music45[0].currentTime>0 || document.body.classList.contains('audio-wait')))
   if(!auto){
    const prompt=await p.evaluate(()=>{
     const hint=document.querySelector('.bottom>span')
     const rect=hint.getBoundingClientRect()
     return [rect.width,rect.height,rect.bottom,innerHeight,getComputedStyle(hint,'::before').content]
    })
    console.log(mode,prompt)
    assert.ok(prompt[0]>15 && prompt[1]>5 && prompt[2]<=prompt[3] && prompt[4].includes('音乐'))
    if(touch)await p.touchscreen.tap(25,288)
    else await p.keyboard.press('Shift')
   }
   await p.waitForFunction(()=>music45[0].currentTime>.25 && !document.body.classList.contains('audio-wait'))
   const other=await b.newPage()
   await other.bringToFront()
   await p.waitForFunction(()=>document.hidden&&music45[0].paused,{polling:100,timeout:5000})
   const at=await p.evaluate(()=>music45[0].currentTime)
   await sleep(220)
   await p.bringToFront()
   await p.waitForFunction(t=>!document.hidden&&music45[0].currentTime>t+.16,{},at)
   for(let i=0;i<3;i++){
    await p.evaluate(()=>{qa.act('school');qa.act('back');qa.act('guide');qa.act('back')})
   }
   await sleep(380)
   const end=await p.evaluate(()=>[music45.length,music45[0].paused,music45[0].currentTime,qa.state])
   assert.deepEqual([end[0],end[1],end[3]],[1,false,'menu'])
   assert.deepEqual(errors,[])
   results.push({mode,at,end})
   console.log('PASS',mode,at,end)
  }finally{await b.close()}
 }
 fs.writeFileSync('docs/qa45/resume.json',JSON.stringify(results,null,2))
}finally{server.close()}
