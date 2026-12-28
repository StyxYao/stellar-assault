// Render the production shader and measure its draw count in isolation.
import { build } from 'esbuild'
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
const bundle = await build({
  stdin: {
    contents: "export * as T from 'three';export {debrisField} from './src/response.js'",
    resolveDir: process.cwd(),
  },
  format: 'iife', globalName:'probe', bundle: true, write:false,
})
const { b,p }=await launch(), errors=[]
try {
  p.on('console',m=>{ if(m.type()==='error') errors.push(m.text()) })
  await p.addScriptTag({content:bundle.outputFiles[0].text})
  const test=await p.evaluate(()=>{
    const {T,debrisField}=probe
    const scene=new T.Scene(), eye=new T.PerspectiveCamera(50,2,0.1,200)
    const renderer=new T.WebGLRenderer()
    renderer.setSize(960,480)
    const fx=debrisField(scene)
    const shots=[]
    for(let i=0;i<32;i++) {
      fx.add('impact',{x:((i%8)-3.5)*4.4,y:(1.5-Math.floor(i/8))*4.4,z:40,hp:50,
        critical:i%2,missile:i<24},{quality:2,shake:false,calm:i>=16})
    }
    const draw=(dt,hide=false)=>{
      fx.draw(dt,eye,hide)
      renderer.render(scene,eye)
      const {calls,triangles}=renderer.info.render
      shots.push([calls,triangles])
    }
    draw(.04)
    const url=renderer.domElement.toDataURL()
    draw(.12)
    draw(.1)
    fx.add('impact',{x:0,y:0,z:20,hp:10},{quality:1})
    draw(.01,true)
    draw(.01)
    return {shots,url}
  })
  mkdirSync('build',{recursive:true})
  writeFileSync('build/shockfronts20.png',Buffer.from(test.url.split(',')[1],'base64'))
  assert.deepEqual(errors,[])
  assert.deepEqual(test.shots,[[1,64],[1,32],[0,0],[0,0],[0,0]])
  console.log('PASS 32 rings in one draw, reduced motion, expiration and cleanup')
} finally { await b.close() }
