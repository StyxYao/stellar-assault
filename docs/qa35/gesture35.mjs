import {launch} from '../../qa/base.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {b,p}=await launch(), errors=[]
p.on('pageerror',e=>errors.push(e.message))
try {
 await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true})
 await p.setOfflineMode(true)
 for(const [kind,file] of [['Play','Stellar-Assault-3D/release/Stellar-Assault-3D.html'],['Chrome','Stellar-Assault-Alpha35.html']]){
  for(const id of ['fused28']){
   await p.goto('about:blank')
   await p.goto(pathToFileURL('build/offline-'+kind+'/'+file).href+'#qa')
   await p.waitForFunction(()=>window.qa?.state==='menu')
   const result=await p.evaluate(async id=>{
    qa.freeze=true
    Object.assign(qa.store,{code:0,cinema:false,calm:false,quality:0,sound:0,music:0})
    let calls={}
    function sample(obj,key) {
     const orig=obj?.[key]
     if(typeof orig!=='function')return
     obj[key]=function(...args){
      const t=performance.now()
      try{return orig.apply(this,args)}
      finally{
       const v=calls[key]??=[0,0]
       v[0]++
       v[1]+=performance.now()-t
      }
     }
    }
    sample(Uint8Array,'from')
    sample(AudioContext.prototype,'decodeAudioData')
    sample(AudioContext.prototype,'createBuffer')
    for(const key of ['atob','createImageBitmap'])sample(window,key)
    for(const key of ['compileShader','linkProgram','getProgramParameter','getUniformLocation','texImage2D','texSubImage2D','bufferData','drawElements','drawArrays'])sample(WebGL2RenderingContext.prototype,key)
    for(const key of ['getImageData','putImageData','createImageData','drawImage','fillText'])sample(CanvasRenderingContext2D.prototype,key)
    const series=[]
    for(let n=0;n<2;n++){
     const phases=[]
     function run(label,fn){
      calls={}
      const t=performance.now()
      fn()
      phases.push([label,Math.round(performance.now()-t),Object.entries(calls).map(([key,[count,ms]])=>[key,count,Math.round(ms)]).sort((a,b)=>b[2]-a[2]).slice(0,5)])
     }
     await new Promise(requestAnimationFrame)
     run('firstGesture',()=>qa.act('options'))
     qa.act('home')
     await new Promise(r=>setTimeout(r,700))
     run('launch',()=>qa.act(id))
     const g=qa.game
     run('draw',()=>qa.render({game:g,state:'play',stage:g.stage,t:g.timer,dt:1/60,settings:qa.store}))
     run('hud',()=>qa.hud(g,'play',1/60,g.timer))
     series.push(phases)
     qa.act('home')
    }
    return series
   },id)
   console.log(kind,id,JSON.stringify(result))
  }
 }
 assert.deepEqual(errors,[])
} finally{await b.close()}
