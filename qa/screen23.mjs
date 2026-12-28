import assert from 'node:assert/strict'
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
const {b,p}=await launch(),errors=[]
p.on('pageerror',e=>errors.push(e.message))
try {
  await p.setViewport({width:1280,height:720})
  await p.evaluateOnNewDocument(()=>{
    const orig=AudioContext.prototype.createMediaElementSource
    AudioContext.prototype.createMediaElementSource=function(el){
      const out=orig.call(this,el), a=this.createAnalyser()
      out.connect(a)
      window.scoreProbe=()=>{
        const sample=new Float32Array(a.fftSize)
        a.getFloatTimeDomainData(sample)
        return [this.state,el.currentTime,el.volume,Math.max(...sample)]
      }
      return out
    }
  })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
  await p.evaluate(()=>{qa.store.music=3;qa.store.calm=false;qa.act('gallery');qa.act('watch8')})
  await p.waitForFunction(()=>+document.querySelector('#rollcall23')?.style.opacity>.75,{timeout:7500})
  await p.evaluate(()=>qa.act('hold'))
  await p.waitForFunction(()=>document.querySelector('#rollcall23')?.paused,{timeout:3000})
  await p.evaluate(()=>qa.act('hold'))
  await p.waitForFunction(()=>document.querySelector('#rollcall23')?.paused===false)
  await p.evaluate(()=>qa.act('skip'))
  await p.waitForSelector('#rollcall23',{hidden:true,timeout:3000})
  console.log('PASS chapter 5 film, pause, resume and skip')
  await p.evaluate(()=>{qa.act('home');qa.store.calm=true;qa.act('gallery');qa.act('watch8')})
  await p.waitForSelector('[data-do=hold]')
  await new Promise(r=>setTimeout(r,400))
  assert.equal(await p.$('#rollcall23'),null)
  await p.evaluate(()=>qa.act("skip"))
  for (const [calm,w,h] of [[false,1280,720],[true,1280,720],[false,390,844]]) {
    await p.setViewport({width:w,height:h})
    await p.evaluate(c=>{qa.act('home');qa.store.calm=c;qa.act('gallery');qa.act('watch4')},calm)
    await p.waitForSelector('[data-do=hold]')
    if (!calm && w>h) {
      await p.waitForFunction(()=>+document.querySelector('#kiln24')?.style.opacity>.75,{timeout:6500})
      await p.evaluate(()=>qa.act('hold'))
      await p.waitForFunction(()=>document.querySelector('#kiln24')?.paused,{timeout:3000})
      assert.deepEqual(await p.$eval('#kiln24',v=>[v.videoWidth,v.videoHeight,v.duration,v.muted]),[1920,1080,3,true])
      await p.evaluate(()=>qa.act('hold'))
      await p.waitForSelector('#kiln24',{hidden:true,timeout:5600})
    } else {
      await new Promise(r=>setTimeout(r,600))
      assert.equal(await p.$('#kiln24'),null)
    }
    await p.evaluate(()=>qa.act('skip'))
  }
  console.log('PASS chapter 3 film, pause, return, calm and portrait')
  assert.deepEqual(errors,[])
  console.log('PASS restrained motion')
}finally {await b.close()}
