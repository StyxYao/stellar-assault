import assert from 'node:assert/strict'
import {Group,PerspectiveCamera} from 'three'
import {course,Flight} from '../src/sim.js'
import {setRoute33} from '../src/corridor33.js'
import {portals36,portals37,transit36,peaks40} from '../src/transit36.js'
import {slipstream36} from '../src/slipstream36.js'
import {theatre37} from '../src/theatre37.js'
import {lensImpulse37} from '../src/chase.js'
const g=new Flight({stage:0,codes:[0],cinema:true})
Object.assign(g,{phase:'run',entry:0,spawnTime:360})
const root=new Group(),draw=slipstream36(root,new PerspectiveCamera(54,16/9,.12,440))
const damage=root.getObjectByName('gate43'),hull=damage.parent,gate=hull.parent
const cuts=hull.children.find(m=>m.material?.uniforms?.cut43).material.uniforms.cut43
function paint(t) {
  g.timer=t
  const j=transit36(g),route=course(g)
  setRoute33(route)
  draw(j,route,false,2,g)
  return j
}
let maxStep=0
for(const table of [portals36,portals37])for(const [stage,passages] of table.entries()){
  g.stage=stage
  for(const t of passages){
    let prev=0
    for(let i=-60;i<=60;i++){
      const j=transit36({...g,timer:t+i/30})
      const f=lensImpulse37(j.surge,j.lag,j.kick44)
      maxStep=Math.max(maxStep,Math.abs(prev-f))
      prev=f
    }
    assert.ok(paint(t-.115).kick44>.999)
    assert.equal(paint(t+.1).kick44,0)
  }
}
assert.ok(maxStep<1.95)
g.stage=2
paint(254.95)
assert.equal(cuts.value.filter(v=>v>0).length,4)
assert.equal(cuts.value.filter(v=>v>.4).length,1)
g.stage=3
let last=-Infinity
for(let f=0;f<600;f++){
  let j=paint(56+f/60)
  assert.ok(!j.active && !j.inside)
  if(f>0&&f<597){
    assert.ok(gate.visible && damage.visible && gate.parent.visible)
    assert.ok(cuts.value.every(x=>x===1))
    assert.ok(gate.position.z>last)
    last=gate.position.z
  }else assert.ok(!gate.parent.visible)
}
const space=new Group(),show=theatre37(space)
for(const [stage,leg] of [[0,1],[1,1],[2,0],[2,1],[2,2],[4,1]]){
  g.stage=stage
  for(const aspect of [16/9,9/16]){
    last=-Infinity
    for(let i=-209;i<=209;i++){
      g.timer=peaks40[leg][stage]+i/30
      setRoute33(course(g))
      show(transit36(g),g,false,2,aspect)
      const r=space.children[0]
      assert.ok(r.visible&&r.position.z>last)
      last=r.position.z
      assert.ok(r.scale.x===r.scale.y && r.scale.y===r.scale.z)
    }
    assert.ok(last>60)
  }
}
const moon=space.children[0].children.find(m=>m.geometry.type==='SphereGeometry'&&m.material.uniforms?.collapse44)
assert.ok(moon)
for(const [stage,timer,phase] of [[4,136,.47],[4,137.5,.98],[4,134,0],[2,136,0]]){
  Object.assign(g,{stage,timer})
  show(transit36(g),g,false,2)
  assert.ok(Math.abs(moon.material.uniforms.collapse44.value-phase)<.02)
  assert.ok(moon.count>0)
}
console.log('PASS 20 gate kicks, peak optical step',maxStep,'one lost lock, wreck never transits, six orbital passes × two aspects')
