import { launch } from './base.mjs'
import { build } from 'esbuild'
import { readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const assets = Object.fromEntries(
  ['armor18', 'vector18', 'foundry', 'station17', 'pulse31'].map((k) => [
    k,
    'data:;base64,' + readFileSync('art/' + k + '.bin').toString('base64'),
  ]),
)
const code = (
  await build({
    stdin: {
      contents: `
    import * as T from 'three'
    import {jet} from './src/models.js'
    import {pulse31} from './src/pulse31.js'
    import {riposte31} from './src/riposte31.js'
    const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.setSize(384,260)
    renderer.setClearColor(0x061327)
    const canvas=document.createElement('canvas')
    canvas.width=5*384;canvas.height=260*9
    document.body.style.margin=0
    document.body.append(canvas)
    const ctx=canvas.getContext('2d')
    const scene=new T.Scene()
    const camera=new T.PerspectiveCamera(39,384/260,.01,120)
    camera.position.set(.94,7.2,9.6)
    camera.lookAt(0,0,.7)
    const key=new T.DirectionalLight(0xeedfff,3.2)
    key.position.set(1,5,2)
    scene.add(key,new T.HemisphereLight(0xaacfff,0x515460,1.1))
    window.run32=()=>{
      const checks=[]
      const pixels=new Uint8Array(384*260*4)
      const gl=renderer.getContext()
      for(let i=0;i<9;i++){
        const ship=jet(i)
        scene.add(ship)
        const dir=i%2?1:-1
        for (const [j,t] of [.12,.26,.56,1.2,1.94].entries()){
          const options={quality:j===4?0:2,calm:j===3}
          const p={type:Math.floor(i/3),hp:3,vx:1,vy:-2,dir,riposte:2.1-t,perfect:Math.max(0,.52-t)}
          ship.rotation.z=dir*2*Math.PI*Math.max(0,1-t/.41)
          pulse31(ship,i,p,t,options)
          riposte31(ship,p,{phase:'run'},options)
          const fx=ship.getObjectByName('riposte31')
          fx.visible=false
          renderer.render(scene,camera)
          const calls=renderer.info.render.calls
          gl.readPixels(0,0,384,260,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
          fx.visible=true
          renderer.render(scene,camera)
          const ready=new Uint8Array(pixels.length)
          gl.readPixels(0,0,384,260,gl.RGBA,gl.UNSIGNED_BYTE,ready)
          let count=0
          for(let k=0;k<pixels.length;k+=4){
            if(ready[k]+ready[k+1]+ready[k+2]-pixels[k]-pixels[k+1]-pixels[k+2]>30)count++
          }
          checks.push({i,t,count,calls:renderer.info.render.calls-calls})
          ctx.drawImage(renderer.domElement,j*384,i*260)
        }
        scene.remove(ship)
      }
      return checks
    }`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    format: 'iife',
  })
).outputFiles[0].text
const { b, p } = await launch()
try {
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.setViewport({ width: 1920, height: 2340 })
  await p.evaluate((assets) => {
    window.ASSETS = assets
  }, assets)
  await p.addScriptTag({ content: code })
  const rows = await p.evaluate(() => window.run32())
  mkdirSync('build', { recursive: true })
  await p.screenshot({ path: 'build/boost32.jpg', quality: 94 })
  assert.deepEqual(errors, [])
  for (const row of rows) {
    assert.equal(row.calls, 1)
    assert(row.count > 4 && row.count < 5000, JSON.stringify(row))
  }
  console.log(
    'PASS 45 wing sweeps, one draw per pilot, changed pixel range',
    Math.min(...rows.map((r) => r.count)),
    Math.max(...rows.map((r) => r.count)),
  )
} finally {
  await b.close()
}
