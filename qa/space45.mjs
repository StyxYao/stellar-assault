// Inject a read-only probe in a separate development page, never the release.
import { launch } from './base.mjs'
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
// Transform each visible mesh into the carrier's local frame before comparing boxes.
// Exclude translucent VFX and follow the actual instance matrices (including lean).
const probe = `
  if(!menu && window.qa?.geometry45){
    const out=qa.geometry45
    const ship=stuff.get('carrier45')
    if(!ship?.visible || !play.visible) return
    world.updateMatrixWorld(true)
    const hull=new T.Box3().setFromObject(blueprints.get('ark'))
    const local=ship.matrixWorld.clone().invert()
    const a=new T.Matrix4(), b=new T.Matrix4(), rel=new T.Matrix4(), box=new T.Box3()
    out.frames++
    function test(o,kind) {
      if(!o?.isMesh || o.material?.transparent || !camera.layers.test(o.layers))return
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
      rel.multiplyMatrices(local,o.matrixWorld)
      for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
        if(o.isInstancedMesh){o.getMatrixAt(i,a); b.multiplyMatrices(rel,a)}
        box.copy(o.geometry.boundingBox).applyMatrix4(o.isInstancedMesh?b:rel)
        out.checked[kind]=(out.checked[kind]||0)+1
        if(!box.intersectsBox(hull))continue
        out.candidates++
        const triangle=new T.Triangle()
        const pos=o.geometry.attributes.position, index=o.geometry.index
        const xform=o.isInstancedMesh?b:rel
        const take=(v,j)=>v.fromBufferAttribute(pos,index?index.getX(j):j).applyMatrix4(xform)
        for(let k=0;k<(index||pos).count;k+=3){
          take(triangle.a,k)
          take(triangle.b,k+1)
          take(triangle.c,k+2)
          if(!hull.intersectsTriangle(triangle))continue
          out.hits++
          if(out.examples.length<4)out.examples.push({kind, t:game.timer, i, hull, box:box.clone(),triangle:triangle.clone()})
          break
        }
      }
    }
    if(rocks.visible) test(rocks,'rocks')
    if(field.visible) {
      for(const g of gates)g.traverseVisible(o=>test(o,'gates'))
      for(const m of terrain)m.traverseVisible(o=>test(o,'terrain'))
    }
    runway.panels431?.traverseVisible(o=>test(o,'panels'))
    return
  }
`
const packed = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  plugins: [
    {
      name: 'space45',
      setup(b) {
        b.onLoad({ filter: /[/]world\.js$/ }, ({ path }) => {
          const src = readFileSync(path, 'utf8')
          const tag = "  pass.draw(\n    world,\n"
          assert.ok(src.includes(tag))
          return { contents: src.replace(tag, probe + tag) }
        })
      },
    },
  ],
})
const html = readFileSync('build/site/index.html', 'utf8')
const i = html.indexOf(';\n', html.indexOf('const ASSETS=')),
  end = html.indexOf('</script>', i)
assert(i > 1000000 && end > i)
const output = 'build/space45.html'
writeFileSync(
  output,
  html.slice(0, i + 2).replace('<head>', '<head><base href="./site/">') +
    packed.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') +
    html.slice(end),
)
const { b, p } = await launch(),
  records = [],
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.goto(pathToFileURL(output).href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.freeze = true
    Object.assign(qa.store, { music: 0, sound: 0, cinema: false, shake: false })
    qa.act('mode0')
    qa.act('timing28')
  })

  for(const profile of ['fixed','flight','roll'])for(const calm of [false,true]) {
    const r=await p.evaluate(({calm,profile})=>{
      const g=Object.assign(qa.game,new qa.game.constructor({stage:0,codes:[0],cinema:true},()=>{}))
      Object.assign(g,{entry:0,phase:'run',spawnTime:360})
      Object.assign(qa.store,{quality:2,calm,autoView:true})
      g.nextWave=999
      qa.geometry45={calm,profile,frames:0,hits:0,candidates:0,checked:{},examples:[]}
      for(const [start,end] of [[0,11],[117,128],[193,210],[211,232],[302,331]]){
        for(let i=start*15;i<end*15;i++){
          if(profile==='fixed'){
            g.time=g.timer=i/15
            g.travel=36*g.timer
          }else{
            let steps=0
            while(g.timer<i/15-1e-6){
              if(++steps>40000||g.phase!=='run') throw Error('simulation stalled at '+g.timer+' '+g.phase)
              g.team[0].grace=4
              g.step(1/60,[{roll:profile==='roll'&&Math.floor(g.timer*60)%240===0}])
            }
          }
          qa.render({game:g,state:'play',stage:0,code:0,t:g.timer,dt:1/15,settings:qa.store})
        }
      }
      return qa.geometry45
    },{calm,profile})
    records.push(r)
    console.log(JSON.stringify(r))
  }
  writeFileSync('docs/qa45/space.json',JSON.stringify({records,errors},null,2))
  assert.deepEqual(errors,[])
  for(const r of records){
    assert.ok(r.frames>1000 && r.checked.gates && r.checked.terrain && r.checked.rocks)
    assert.equal(r.hits,0)
  }
}finally{await b.close()}
