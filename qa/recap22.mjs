import assert from 'node:assert/strict'
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
const {b,p} = await launch()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
try{
 for(const [width,height] of [[844,390],[568,320],[390,844],[1440,810]]){
   await p.setViewport({width,height,hasTouch:width<1000,isMobile:width<1000})
   await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
   await p.waitForFunction(()=>window.qa?.state==='menu')
   const status=await p.evaluate(async()=>{
     qa.freeze=true
     Object.assign(qa.store,{cinema:false,large:true,sound:0,music:0})
     qa.act('mode0');qa.act('start')
     const g=qa.game
     g.medals=[{task:{done:true,name:'接回逃生舱'}}]
     g.begin(3)
     g.task.failed=true
     qa.act('pause')
     await document.fonts.ready
     const panel=document.querySelector('.panel'), card=document.querySelector('.rescue'), resume=panel.querySelector('[data-do=continue]')
     const br=resume.getBoundingClientRect()
     return {resumeVisible:br.bottom<=panel.getBoundingClientRect().bottom+1,overflow:panel.scrollWidth-panel.clientWidth,scroll:panel.scrollHeight-panel.clientHeight,body:card.innerText}
   })
   console.log(width,status)
   assert.ok(status.resumeVisible);assert.equal(status.overflow,0)
   assert.ok(status.body.includes('已回收')&&status.body.includes('缺失'))
   await p.screenshot({path:'build/recap'+width+'.jpg'})
   await p.click('[data-do=continue]')
   await p.waitForFunction(()=>qa.state==='play',{timeout:3000})
   await p.goto('about:blank')
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
