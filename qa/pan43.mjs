import {launch} from './base.mjs'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {at41,duration41} from '../src/witness41.js'
const {b,p}=await launch()
const errors=[],rows=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,130))})
try{
 await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
 await p.waitForFunction(()=>window.qa?.state==='menu')
 await p.evaluate(()=>{
  qa.freeze=true
  Object.assign(qa.store,{music:0,sound:0,code:0,cinema:false,shake:false})
  qa.act('mode0')
  qa.act('timing28')
 })
 for(const [width,height,q,calm] of [[768,432,2,false],[390,844,1,false],[780,360,0,true]]){
  await p.setViewport({width,height,deviceScaleFactor:1})
  for(const stage of [0,1,2,3,4]){
   const row=await p.evaluate(async(stage,at,duration,q,calm)=>{
    const g=Object.assign(qa.game,new qa.game.constructor({stage,codes:calm?[0,4]:[0],cinema:true},()=>{}))
    Object.assign(qa.store,{quality:q,calm})
    Object.assign(g,{timer:at,travel:at*36,entry:0,nextWave:999})
    const lens=(age,left)=>{
     g.witness41=left
     qa.render({game:g,state:'play',stage,code:0,t:at+age,dt:1/24,settings:qa.store})
     return qa.diagnostics().lens43
    }
    for(let k=0;k<12;k++)lens(0,0)
    let last=lens(0,0)
    const distance=(a,b)=>Math.acos(Math.min(1,Math.abs(a.slice(0,4).reduce((s,v,i)=>s+b[i]*v,0))))*360/Math.PI
    const steps=[],fov=[],n=Math.round(duration*24)
    for(let j=0;j<=n;j++){
     const age=duration*j/n
     const current=lens(age,Math.max(.00001,duration-age))
     steps.push(distance(last,current))
     fov.push(Math.abs(last[4]-current[4]))
     last=current
     if(j%16===0)await new Promise(r=>requestAnimationFrame(r))
    }
    const end=lens(duration,0)
    return {stage,q,calm,first:steps[0],last:distance(last,end),peak:Math.max(...steps),fov:Math.max(...fov),out:Math.abs(last[4]-end[4])}
   },stage,at41[stage],duration41,q,calm)
   rows.push(row)
   writeFileSync('docs/qa431/pan.json',JSON.stringify(rows,null,2))
   console.log(stage,q,...[row.first,row.last,row.peak,row.fov,row.out].map(x=>x.toFixed(3)))
  }
 }
 assert.deepEqual(errors,[])
 for(const row of rows){
  assert(row.peak<6 && row.first<.8 && row.last<.8 && row.out<1 && row.fov<2,JSON.stringify(row))
 }
}finally{await b.close()}
