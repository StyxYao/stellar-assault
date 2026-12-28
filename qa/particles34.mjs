// Exercise the actual WebGL batches without requiring a packed build.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { build } from 'esbuild'
import { launch } from './base.mjs'
const bundle = await build({
  stdin: { contents: `export * as T from 'three'
    export { debrisField } from './src/response.js'
    export { spectra } from './src/spectra.js'
    export { setRoute33,bend33 } from './src/corridor33.js'
    export { scaleAt } from './src/sim.js'`, resolveDir:process.cwd() },
  bundle: true, write:false, globalName:'fx34', format:'iife',
})
const {b,p} = await launch()
try {
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('console', e => { if (e.type()==='error') errors.push(e.text()) })
  await p.addScriptTag({content:bundle.outputFiles[0].text})
  const {frames, stats} = await p.evaluate((dart20) => {
    window.ASSETS = { dart20 }
    const {T,debrisField,spectra,bend33,setRoute33,scaleAt} = fx34
    const scene = new T.Scene()
    const field = debrisField(scene)
    const mesh = scene.getObjectByName('slag34')
    const renderer = new T.WebGLRenderer({preserveDrawingBuffer:true})
    const camera = new T.OrthographicCamera(-10,10,7,-7,.1,100)
    camera.position.z = 25
    renderer.setClearColor(0x080b15)
    scene.add(new T.HemisphereLight(0xefffff,0xed5613,2.2))
    renderer.setSize(440,308)
    const frames = document.createElement('canvas')
    frames.width = 1320; frames.height = 616
    const ctx = frames.getContext('2d')
    const snapshot = (i, title) => {
      renderer.render(scene,camera)
      const x = (i%3)*440, y = Math.floor(i/3)*308
      ctx.drawImage(renderer.domElement,x,y)
      ctx.font='14px monospace'
      ctx.fillStyle='#fff'
      ctx.fillText(title,x+10,y+24)
    }
    const stats = {}
    const config={quality:2,calm:false}, boss={x:0,y:0,z:0,big:true}
    const start = (options=config,n=1) => {
      field.draw(0,camera,true)
      for(let i=0;i<n;i++) field.add('explode',boss,options)
    }
    const run = fps => {
      start()
      for(let i=0;i<fps/5;i++) field.draw(1/fps,camera,false)
      const a=mesh.geometry.attributes.head.array
      return Array.from(a.slice(0,mesh.geometry.instanceCount*4))
    }
    const baseline=run(30)
    stats.maxDrift=Math.max(...[60,120].map(fps=>{
      const a=run(fps)
      return a.length===baseline.length ? Math.max(...a.map((x,i)=>Math.abs(x-baseline[i]))) : Infinity
    }))
    stats.samples=baseline.length/4
    start()
    let elapsed=0
    for(const [i,t] of [.065,.18,.31,.49,.84].entries()) {
      field.draw(t-elapsed,camera,false)
      elapsed=t
      snapshot(i,'HULL / '+Math.round(1000*t)+' ms')
    }
    for(const quality of [0,1,2]) {
      start({quality},40)
      field.draw(.245,camera,false)
      renderer.render(scene,camera)
      stats['q'+quality]=[mesh.geometry.instanceCount,renderer.info.render.calls]
    }
    start({calm:true,quality:2})
    field.draw(.2,camera,false)
    stats.calm=mesh.geometry.instanceCount
    start()
    field.draw(3,camera,false)
    renderer.render(scene,camera)
    stats.expired=renderer.info.render.calls
    start()
    field.draw(.1,camera,false)
    field.draw(0,camera,true)
    field.draw(0,camera,false)
    renderer.render(scene,camera)
    stats.cleared=renderer.info.render.calls
    const system=spectra(scene)
    const game={phase:'run',timer:0,team:[],shots:[]}
    for(let i=0;i<4;i++) {
      game.shots.push({kind:i%3,weapon:i,id:i+9,x:-2,y:(i-1.5)*2.3,z:6,vx:75,vy:12,vz:85,charged:true})
      system.launch('impact',{x:4,y:(i-1.5)*2.3,z:6,round:i%3,critical:i===2,missile:i===3})
    }
    for(let i=0;i<3;i++) {
      game.timer+=.024
      game.shots[3].x+=.55
      system.draw(game,game.timer,.024,config)
    }
    snapshot(5,'IMPACT / 72 ms')
    const ribbons=scene.getObjectByName('tracers34')
    stats.lines=ribbons.geometry.instanceCount
    setRoute33({active:true,bank:.15,yaw:.23,rise:-.19})
    system.draw(game,.12,.048,config)
    const s=game.shots[0],f=scaleAt(s.z)
    const expected=bend33(new T.Vector3(s.x*f,s.y*f,-s.z))
    stats.routeError=expected.distanceTo(new T.Vector3(...system.firstTip()))
    renderer.render(scene,camera)
    system.draw(null)
    stats.clearedTip=system.firstTip()
    renderer.dispose()
    return {frames:frames.toDataURL('image/jpeg',.92),stats}
  },'data:;base64,'+readFileSync('art/dart20.bin').toString('base64'))
  console.log(stats)
  mkdirSync('build',{recursive:true})
  writeFileSync('build/particles34.jpg',Buffer.from(frames.split(',')[1],'base64'))
  assert.deepEqual(errors,[])
  assert(stats.samples>20 && stats.maxDrift<.0001)
  for(const level of [0,1,2]) {
    const [particles,calls]=stats['q'+level]
    assert(particles>0 && particles<=(level?480:120))
    assert(calls<=(level?4:3))
  }
  assert.equal(stats.calm+stats.expired+stats.cleared,0)
  assert(stats.lines>32 && stats.routeError<.0001)
  assert.equal(stats.clearedTip,null)
} finally { await b.close() }
