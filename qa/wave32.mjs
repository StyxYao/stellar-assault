import assert from 'node:assert/strict'
import { launch } from './base.mjs'
import { build } from 'esbuild'
const script = await build({
  stdin:{contents:"export * as T from 'three';export {debrisField} from './src/response.js'",resolveDir:process.cwd()},
  bundle:true,write:false,globalName:'wave32',format:'iife'
})
const {b,p}=await launch()
try {
  await p.addScriptTag({content:script.outputFiles[0].text})
  const rows=await p.evaluate(()=>{
    const {T,debrisField}=wave32
    const renderer=new T.WebGLRenderer({alpha:true})
    const target=new T.WebGLRenderTarget(256,256)
    renderer.setRenderTarget(target)
    const scene=new T.Scene(), camera=new T.OrthographicCamera(-5,5,5,-5,.1,20)
    camera.position.z=10
    const f=debrisField(scene), px=new Uint8Array(256*256*4)
    const sample=(a)=>{
      renderer.setClearColor(0,a)
      renderer.render(scene,camera)
      renderer.readRenderTargetPixels(target,0,0,256,256,px)
      let light=0,opaque=0,dark=0,holes=0
      for(let k=0;k<px.length;k+=4){
        const l=Math.max(px[k],px[k+1],px[k+2])
        if(l>15)light++
        if(px[k+3]>190)opaque++
        if(px[k+3]>l+2)dark++
        if(px[k+3]<255)holes++
      }
      return {light,opaque,dark,holes}
    }
    const rows=[]
    for(const kind of ['perfect','shieldHit','impact','overdrive','shieldRestore']){
      f.draw(0,camera,true)
      f.add(kind,{x:0,y:0,z:0,hp:1},{quality:2})
      f.draw(.026,camera,false)
      const first=sample(0), solid=sample(1)
      f.draw(kind==='impact'?.112:.43,camera,false)
      const end=sample(0)
      rows.push([kind,first.light,first.dark,solid.holes,end.opaque])
    }
    target.dispose()
    renderer.dispose()
    return rows
  })
  console.log('event, luminous pixels, dark veil, opaque holes, residual coverage',rows)
  for(const [,l,d,h,e] of rows)assert(l>20&&d===0&&h===0&&e===0)
}finally{await b.close()}
