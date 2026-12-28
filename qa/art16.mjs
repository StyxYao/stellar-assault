import { launch } from './base.mjs'
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Isolated model gallery with the game's HDR probes. No game state or audio.
const out = 'build/art16'
mkdirSync(out, { recursive: true })
const label = process.argv.includes('before') ? 'before' : 'after'
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import * as T from 'three'
    import { jet, drone, flagship, core } from './src/models.js'
    import { articulate } from './src/foundry.js'
    import { lighting } from './src/lighting.js'
    import { mechanize } from './src/rig.js'
    const r = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true})
    r.setSize(1320,990)
    r.setClearColor(0x0b1727)
    r.toneMapping=T.ACESFilmicToneMapping
    r.toneMappingExposure=1.32
    r.autoClear=false
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(30,1,0.1,160)
    camera.layers.enable(1)
    scene.environment=lighting(r)
    scene.environmentIntensity=.5
    const ambient=new T.HemisphereLight(0xedfaff,0x4f6896,1.15)
    const key=new T.DirectionalLight(0xfff1dc,2.61), back=new T.DirectionalLight(0x72cfff,2.9)
    key.position.set(5,8,3)
    back.position.set(-5,2,-7)
    scene.add(ambient,key,back)
    window.inspectGallery=(kind)=>{
      r.clear()
      const stats=[]
      const jets=kind==='flight'||kind==='hangar'
      const enemies=kind==='enemy'
      const [columns,rows]=jets?[3,3]:enemies?[5,3]:[2,3]
      const w=1320/columns,h=990/rows
      camera.aspect=w/h
      camera.updateProjectionMatrix()
      for (let i=0;i<(jets?9:enemies?15:5);i++) {
        const start=performance.now()
        const m=jets?jet(i):enemies?drone([0,1,1,2,2,3,1,3,2,0,2,3,2,1,2][i],i):flagship(i)
        if (!jets&&!enemies) {
          articulate(m,i)
          if(i===4)m.add(core(i))
          const b={t:4.2,hp:180,max:380,fire:0.41,stun:true}
          mechanize(m,b,{stage:i},{calm:false},()=>new T.Group())
        }
        const ms=performance.now()-start
        m.rotation.set(...(kind==='hangar'?[0.65,2.38,0.22]:jets?[0.44,0.22,0.08]:enemies?[0.14,-0.19,0.12]:[0.08,0.13,0.02]))
        scene.add(m)
        const box=new T.Box3().setFromObject(m,true)
        const dimensions=box.getSize(new T.Vector3())
        box.getCenter(m.position).negate()
        camera.position.z=jets?(kind==='flight'?13:11):enemies?8.6:kind==='distant'?58:Math.max(dimensions.x/camera.aspect,dimensions.y)*2.13+dimensions.z/2
        r.setViewport(i%columns*w,990-h-Math.floor(i/columns)*h,w,h)
        r.render(scene,camera)
        stats.push({i,ms:+ms.toFixed(2),calls:r.info.render.calls,tri:r.info.render.triangles,extent:dimensions.toArray().map(v=>+v.toFixed(2))})
        scene.remove(m)
      }
      return { image:r.domElement.toDataURL('image/jpeg',.94).split(',')[1], stats }
    }`,
  },
  bundle: true,
  write: false,
  format: 'iife',
})
const encoded = (path) => 'data:application/octet-stream;base64,' + readFileSync(path).toString('base64')
const assets = { armor18: encoded('art/armor18.bin'), vector18: encoded('art/vector18.bin'), station17: encoded('art/station17.bin'), foundry: encoded('art/foundry.bin'), orbitHDR: encoded('art/orbit.hdr') }
const { b, p } = await launch()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text().slice(0, 600))
})
try {
  await p.evaluate((a) => (window.ASSETS = a), assets)
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  const all = {}
  for (const kind of ['hangar', 'flight', 'enemy', 'capital', 'distant']) {
    const { image, stats } = await p.evaluate((k) => window.inspectGallery(k), kind)
    all[kind] = stats
    const max = (k) => Math.max(...stats.map((o) => o[k]))
    console.log(
      kind,
      stats.length,
      'max calls',
      max('calls'),
      'max triangles',
      max('tri'),
      'peak generation ms',
      max('ms'),
    )
    if (kind === 'flight' && label === 'after') {
      assert.ok(max('tri') < 17000)
      assert.equal(stats[0].calls,7)
      assert.ok(stats[0].tri>9000 && stats[0].tri<12500)
    }
    if (kind === 'enemy') assert.ok(max('calls') === 2)
    if (kind === 'distant' && label === 'after') assert.ok(max('tri') < 56000)
    assert.ok(stats.every((o) => o.extent.every((v) => v > 0 && isFinite(v)) && o.tri > 0))
    writeFileSync(out + '/' + label + '-' + kind + '.jpg', Buffer.from(image, 'base64'))
  }
  writeFileSync(out + '/' + label + '.json', JSON.stringify(all, null, 2))
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
