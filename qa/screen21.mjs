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
  await p.evaluate(()=>{qa.store.music=3;qa.store.calm=false;qa.act('gallery');qa.act('watch2')})
  await p.waitForFunction(()=>+document.querySelector('#reef21')?.style.opacity>.75,{timeout:7500})
  await p.evaluate(()=>qa.act('hold'))
  await p.waitForFunction(()=>document.querySelector('#reef21')?.paused,{timeout:3000})
  await p.evaluate(()=>qa.act('hold'))
  await p.waitForFunction(()=>document.querySelector('#reef21')?.paused===false)
  await p.evaluate(()=>qa.act('skip'))
  await p.waitForSelector('#reef21',{hidden:true,timeout:3000})
  console.log('PASS chapter 2 film, pause, resume and skip')
  await p.evaluate(()=>{qa.act('home');qa.store.music=3;qa.store.cinema=false;qa.act('start')})
  await p.waitForFunction(()=>window.scoreProbe?.()[1]>.5,{timeout:6500})
  console.log(await p.evaluate(()=>scoreProbe()))
  await p.waitForFunction(()=>{const [state,t,v,peak]=scoreProbe();return state==='running'&&Math.abs(v-.636)<.001&&peak>.001},{timeout:5000})
  assert.deepEqual(errors,[])
  console.log('PASS measured stage signal',await p.evaluate(()=>scoreProbe()))
}finally {await b.close()}
