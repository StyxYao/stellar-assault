// Compare only the shader-key experiment. Seek BEFORE the prewarm interval,
// then run continuously through idle preparation, the insert and resume.
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { at41, duration41 } from '../src/witness41.js'
const results=[]
for(const [trial,src] of [[false,'release/Stellar-Assault-3D.html'],[true,'build/trial42.html']]){
  const {b,p}=await launch()
  try{
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION|shader error/i.test(m.text()))errors.push(m.text().slice(0,120))})
    await p.setViewport({width:1366,height:768})
    await p.goto(pathToFileURL(src).href+'#qa')
    await p.waitForFunction(()=>window.qa?.state==='menu')
    await p.evaluate(()=>{
      qa.freeze=true
      Object.assign(qa.store,{code:0,cinema:false,music:0,sound:0,quality:2})
      qa.act('mode0');qa.act('start')
    })
    for(const i of [0,1,2,3,4]){
      const row=await p.evaluate(async(i,at,dur)=>{
        const g=Object.assign(qa.game,new qa.game.constructor({stage:i,codes:[0],cinema:true},()=>{}))
        Object.assign(g,{nextWave:999,entry:0})
        Object.assign(qa.store,{calm:i===2,quality:[2,1,2,0,2][i]})
        const wait=()=>new Promise(requestAnimationFrame)
        const frame=t=>{
          g.timer=Math.min(at,t)
          g.travel=g.timer*36
          g.witness41=Math.max(0,t>=at&&t<at+dur-1e-6?dur-(t-at):0)
          qa.render({game:g,state:'play',stage:i,code:0,t,dt:1/60,settings:qa.store})
          qa.hud(g,'play',1/60,t)
        }
        const peak={idle:0,insert:0,play:0,resume:0}
        const times=[],js=[]
        let prev=await wait()
        for(let j=-132;j<108;j++){
          const t=at+j/10
          const start=performance.now()
          frame(t)
          js.push(+(performance.now()-start).toFixed(1))
          const now=await wait(),dt=+(now-prev).toFixed(1)
          times.push(dt)
          prev=now
          if(j>=-120){
            const key=j<0?'idle':j===0?'insert':j<96?'play':'resume'
            peak[key]=Math.max(peak[key],dt)
          }
        }
        return {stage:i,quality:qa.store.quality,calm:qa.store.calm,peak,times,js}
      },i,at41[i],duration41)
      assert.deepEqual(errors,[])
      results.push({trial,...row})
      console.log(trial,i,row.peak)
      writeFileSync('docs/qa42/steady.json',JSON.stringify(results))
    }
  }finally{await b.close()}
}
