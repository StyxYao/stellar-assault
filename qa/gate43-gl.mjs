// Standalone shader check without building the game or starting a server.
// Node qa/gate43-gl.mjs [contact-sheet.png]
import assert from 'node:assert/strict'
import { readFileSync,writeFileSync } from 'node:fs'
import { launch } from './base.mjs'
const {b,p}=await launch()
try {
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.setRequestInterception(true)
  p.on('request',req=>{
    const {origin,pathname}=new URL(req.url())
    if (origin!=='http://gate43.test')return req.abort()
    if(pathname==='/')return req.respond({contentType:'text/html',body:
      '<link rel="icon" href="data:,"><script type="importmap">'+
      JSON.stringify({imports:{three:'/node_modules/three/build/three.module.js','three/addons/':'/node_modules/three/examples/jsm/'}})+'</script>'})
    if(!/^\/(src|node_modules\/three)\/[a-zA-Z0-9_./-]+\.js$/.test(pathname))return req.abort()
    return req.respond({contentType:'application/javascript',body:readFileSync('.'+pathname)})
  })
  await p.goto('http://gate43.test/')
  const png=await p.evaluate(async()=>{
    const T=await import('three')
    const {slipstream36}=await import('/src/slipstream36.js')
    const {transit36}=await import('/src/transit36.js')
    const {chase,resetRig}=await import('/src/chase.js')
    const {Flight,course}=await import('/src/sim.js')
    const {setRoute33}=await import('/src/corridor33.js')
    const width=480,height=270
    const renderer=new T.WebGLRenderer({antialias:true})
    renderer.setSize(width,height)
    const camera=new T.PerspectiveCamera(58,width/height,.1,900)
    const scene=new T.Scene()
    const draw=slipstream36(scene,camera)
    scene.background=new T.Color(0x071428)
    const sun=new T.DirectionalLight(0xffffff,2.15)
    sun.position.set(5,8,3)
    scene.add(sun,new T.AmbientLight(0xffffff,1.22))
    const sheet=document.createElement('canvas')
    sheet.width=width*3
    sheet.height=height*4
    const c=sheet.getContext('2d',{willReadFrequently:true})
    for (const [index,[stage,time]] of [[2,255],[3,118],[4,324]].entries()){
      const g=new Flight({stage,codes:[0],cinema:false})
      Object.assign(g,{phase:'run',entry:0,spawnTime:360})
      resetRig()
      for(const [row,offset] of [-4.73,-3.1,-1.66,-.65].entries()){
        g.timer=time+offset
        const route=course(g)
        setRoute33(route)
        chase(camera,g,1,{view:0,shake:false},0,route)
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        draw(transit36(g),route,false,2)
        renderer.render(scene,camera)
        const gl=renderer.getContext()
        if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error at '+g.timer)
        c.drawImage(renderer.domElement,index*width,row*height)
        if(!c.getImageData(index*width,row*height,width,height).data.some((v,i)=>i%4!==3&&v>90))
          throw Error('empty gate frame at '+g.timer)
      }
    }
    renderer.dispose()
    return sheet.toDataURL().split(',')[1]
  })
  assert.deepEqual(errors,[])
  if(process.argv[2]) writeFileSync(process.argv[2],Buffer.from(png,'base64'))
  console.log('PASS 12 gate views, WebGL shader compilation, nonempty frames')
} finally {await b.close()}
