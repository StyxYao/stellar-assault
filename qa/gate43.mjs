// Exercise real matrices, shader masks and the chase camera. No texture bank,
// browser, random simulation timing or prebuilt game required.
import assert from 'node:assert/strict'
import {Group,Matrix4,PerspectiveCamera,Vector3} from 'three'
import {gateMode43} from '../src/gate43.js'
import {transit36,portals36,portals37} from '../src/transit36.js'
import {slipstream36} from '../src/slipstream36.js'
import {chase,resetRig} from '../src/chase.js'
import {Flight,course} from '../src/sim.js'
import {setRoute33} from '../src/corridor33.js'
const scene=new Group()
const camera = new PerspectiveCamera(54,16/9,.12,440)
const draw=slipstream36(scene,camera)
const root=scene.getObjectByName('gate43'), hull=root.parent, gate=hull.parent
const jaws=root.getObjectByName('gate43/jaw')
const rings=root.getObjectByName('gate43/rail')
const beam=root.getObjectByName('gate43/cannon')
const flare=root.getObjectByName('gate43/flare')
const chips=root.getObjectByName('gate43/shards')
const filament=root.getObjectByName('gate43/filaments')
const uniforms=hull.children.find(m=>m.material?.uniforms?.cut43).material.uniforms
const slot=new Matrix4(), m=new Matrix4(), p=new Vector3(), q=new Vector3()
const kinds=new Map([[255,'breach'],[118,'collapse'],[324,'rewind']])
let checks=0, minBore=100, peakCut=0, projected=0
const view=(g,time,calm=false,quality=2)=>{
  g.timer=time
  const j=transit36(g)
  const route=course(g,calm)
  setRoute33(route)
  draw(j,route,calm,quality)
  return j
}
const corners=mesh=>{
  mesh.geometry.computeBoundingBox()
  const {min,max}=mesh.geometry.boundingBox
  return Array.from({length:8},(_,i)=>new Vector3(i&1?min.x:max.x,i&2?min.y:max.y,i&4?min.z:max.z))
}
const bounds=new Map([jaws,rings].map(mesh=>[mesh,corners(mesh)]))
for(const windows of [portals36,portals37]){
  for(const [stage,times] of windows.entries()){
    const g=new Flight({stage,codes:[0],cinema:false})
    Object.assign(g,{entry:0,phase:'run',spawnTime:360})
    for (const time of times) {
      const mode=kinds.get(time)||''
      const j=view(g,time-3.5)
      assert.equal(gateMode43(j),mode)
      assert.equal(root.visible,!!mode)
      assert.equal(hull.children[0].visible,!mode)
      assert.equal(gate.visible,true)
      if(!mode) {
        assert.ok(uniforms.cut43.value.every(v=>v===0))
        continue
      }
      const cut=()=>Math.max(...uniforms.cut43.value)
      for(const [quality,calm] of [[0,false],[1,false],[2,false],[2,true]]) {
        const supply=[]
        for(let f=-650;f<=24;f++){
          const j=view(g,time+f/60,calm,quality)
          assert.equal(gateMode43(j),mode)
          assert.equal(gate.scale.x,1)
          assert.equal(root.visible,true)
          assert.equal(rings.count,28)
          assert.equal(jaws.count,28)
          assert.equal(hull.children[0].visible,false)
          assert.ok(filament.geometry.drawRange.count<=filament.geometry.attributes.position.count)
          for(const mesh of [flare,beam,chips])assert.ok(mesh.count<=mesh.instanceMatrix.count)
          if(calm||!quality) assert.equal(chips.count,0)
          if(mode==='rewind'){
            assert.equal(beam.count,0)
            if(f<-290)assert.equal(cut(),1)
            if(f>-108)assert.equal(cut(),0)
          }else{
            if (f<-288)assert.equal(cut(),0)
            if (f===-288||f===-108)assert.ok(beam.count>0 && flare.count>0)
            if (f===-230)assert.ok(cut()>.75)
          }
          assert.ok(cut()>=0 && cut()<=1)
          peakCut=Math.max(peakCut,uniforms.cut43.value.filter(v=>v>.8).length)
          for(let i=0;i<28;i++) {
            // The pistons keep extending on their displaced local rails.
            rings.getMatrixAt(i,slot)
            jaws.getMatrixAt(i,m)
            const lift=uniforms.cylinders39.value[i*2+1]*20
            p.set(lift,0,-.6*lift).applyMatrix4(slot)
            assert.ok(p.distanceTo(q.setFromMatrixPosition(m))<.00001)
            for(const mesh of [jaws,rings]){
              for(const corner of bounds.get(mesh)){
                p.copy(corner).applyMatrix4(mesh===jaws?m:slot)
                minBore=Math.min(minBore,Math.hypot(p.x,p.y))
              }
            }
          }
          if(f===-150)supply.push(...jaws.instanceMatrix.array)
          checks++
        }
        // Seek backwards from after the crossing, with no intermediate ticks.
        view(g,time-2.5,calm,quality)
        assert.deepEqual([...jaws.instanceMatrix.array],supply)
      }
      for(const aspect of [390/844,4/3,16/9,21/9]){
        camera.aspect=aspect
        for(const offset of [-4.8,-1.8]) {
          resetRig()
          view(g,time+offset)
          chase(camera,g,1/60,{view:0,shake:false},0,course(g))
          camera.updateProjectionMatrix()
          camera.updateMatrixWorld()
          scene.updateMatrixWorld(true)
          if(mode==='rewind')continue
          beam.getMatrixAt(0,m)
          p.set(1,0,0).applyMatrix4(m).applyMatrix4(beam.matrixWorld).project(camera)
          assert.ok(Math.abs(p.x)<1 && Math.abs(p.y)<1 && p.z<1,'impact outside '+[stage,offset,aspect,p.x,p.y])
          assert.ok((stage===2||offset===-1.8)?p.x<0:p.x>0)
          projected++
        }
      }
      view(g,time+.85)
      assert.equal(gate.visible,false)
    }
  }
}
assert.ok(minBore>10.5,'minimum bore: '+minBore)
assert.equal(peakCut,28)
console.log('PASS 20 passages, '+checks+' gate poses, '+projected+' projected cannon hits, minimum radius '+minBore.toFixed(2))
