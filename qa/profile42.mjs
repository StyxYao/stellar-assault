// Development only. Instrumented wall time in the JS thread is not GPU time.
// Keep this separate from the uninterrupted rAF benchmark (cost42.mjs).
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { at41, duration41 } from '../src/witness41.js'

const report=[]
for (const stage of [0, 2, 4, 1, 3]) {
  const { b, p } = await launch()
  try {
    await p.setViewport({width:1920,height:1080})
    await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
    await p.waitForFunction(()=>window.qa?.state==='menu')
    const data=await p.evaluate(async(stage,at,duration)=>{
      qa.freeze=true
      Object.assign(qa.store,{quality:2,code:0,cinema:false,calm:false,music:0,sound:0,open:4})
      const raf=()=>new Promise(r=>requestAnimationFrame(r))
      await document.fonts.ready
      qa.act('mode0')
      for(let i=0;i<stage;i++) qa.act('stage')
      for(let i=0;i<30;i++) await raf()
      const result={}
      let section
      const next=key=>{section=result[key]={gl:{},blocking:[],cpu:0}}
      next('setup')
      const groups={
        compile:'compileShader linkProgram',
        sync:'getShaderParameter getProgramParameter getActiveUniform getActiveAttrib getAttribLocation getUniformLocation getProgramInfoLog checkFramebufferStatus',
        geometry:'bufferData bufferSubData createVertexArray',
        textures:'texSubImage2D texImage2D texStorage2D generateMipmap',
        draw:'drawElements drawArrays drawElementsInstanced drawArraysInstanced',
      }
      const proto=WebGL2RenderingContext.prototype
      for(const [key,names] of Object.entries(groups))for(const name of names.split(' ')){
        const orig=proto[name]
        if(!orig) continue
        proto[name]=function(...args){
          const t=performance.now()
          const out=orig.apply(this,args)
          const dt=performance.now()-t
          const stats=section.gl[key]??={n:0,ms:0}
          stats.n++
          stats.ms+=dt
          if(dt>=1) section.blocking.push([name,dt])
          return out
        }
      }
      let t=performance.now()
      qa.act('start')
      const g=qa.game
      g.opts.cinema=true
      g.nextWave=999
      section.cpu=performance.now()-t
      const run=()=>{
        const t=performance.now()
        qa.render({game:g,state:'play',stage,code:0,t:g.timer,dt:1/60,settings:qa.store})
        section.cpu+=performance.now()-t
      }
      for (let j=0;j<124;j++){
        if(j===0) next('first')
        if(j===1) next('second')
        if(j===2) next('cruise')
        if(j===20) {next('prime');g.timer=at-10}
        if(j===21) next('idle')
        if(j===119) next('approach')
        if(j===120) next('insert')
        if(j===121) next('repeat')
        if(j>=120){g.timer=at;g.witness41=duration-(j-120)/60}
        else g.timer+=1/60
        g.travel=g.timer*36
        run()
        await raf()
      }
      return {stage:g.stage,...result}
    },stage,at41[stage],duration41)
    assert.equal(data.stage,stage)
    assert(data.first.gl.draw?.n>0 && data.insert.gl.draw?.n>0)
    report.push(data)
    writeFileSync('docs/qa42/profile.json',JSON.stringify(report,(k,v)=>typeof v==='number'?+v.toFixed(2):v,2))
    for(const key of ['first','insert']){
      console.log(stage,key,Math.round(data[key].cpu),Object.entries(data[key].gl).map(([k,v])=>k+' '+v.n+'/'+Math.round(v.ms)).join(' '))
    }
  } finally { await b.close() }
}
