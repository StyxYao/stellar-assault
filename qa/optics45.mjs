import assert from 'node:assert/strict'
import * as T from 'three'
import {OBB} from 'three/addons/math/OBB.js'
import {position45,clearLane45,install45,thrust45} from '../src/carrier45.js'
import {carrier,landscape,collar431} from '../src/models.js'
import {course,Flight} from '../src/sim.js'
import {setRoute33,bend33} from '../src/corridor33.js'
import {arc} from '../src/route19.js'
import {witnessRenderer} from '../src/setpiece41.js'
import {transit36} from '../src/transit36.js'
import {hangarDirector} from '../src/hangar45.js'

const g=new Flight({codes:[0],stage:0,cinema:true})
Object.assign(g,{entry:0,phase:'run',spawnTime:360})
const m=carrier(),base=new OBB().fromBox3(new T.Box3().setFromObject(m))
const tile=landscape(0),rail=new OBB().fromBox3(new T.Box3().setFromObject(tile))
const gate=collar431(0),rim=new OBB().fromBox3(new T.Box3().setFromObject(gate))
const h=new OBB(),block=new OBB(),stone=new T.Sphere()
const flare=()=>new T.Sprite()
install45(m,flare)
let overlaps=0,rocks=0,frames=0,rings=0
for(const calm of [false,true]){
 for(let i=0;i<360*30;i++){
  const t=g.timer=i/30,r=course(g,calm)
  setRoute33(r)
  if(!position45(m,t)) continue
  assert.ok(!transit36(g).gate)
  m.updateMatrix()
  h.copy(base).applyMatrix4(m.matrix)
  h.center.copy(base.center).applyMatrix4(m.matrix)
  thrust45(m,t,calm)
  frames++
  for(let j=0;j<96;j++){
    const a=j*2.399,r=14+(j*31%60)
    const pos=stone.center.set(r*Math.cos(a),r*Math.sin(a),m.position.z+(j*3.79%112)-56)
    stone.radius=.25+Math.min(5,r/6)
    bend33(clearLane45(pos,stone.radius))
    if(h.intersectsSphere(stone))rocks++
  }
  // Sweep the entire length of the ship with actual chapter geometry.
  for(let z=m.position.z-83;z<=Math.min(42,m.position.z+80);z+=8){
    arc(tile,r,z)
    tile.updateMatrix()
    block.copy(rail).applyMatrix4(tile.matrix)
    block.center.copy(rail.center).applyMatrix4(tile.matrix)
    if(h.intersectsOBB(block))overlaps++
    arc(gate,r,z)
    gate.rotation.z+=t*.07
    gate.rotation.y+=.09*Math.sin(.18*t)
    gate.updateMatrix()
    block.copy(rim).applyMatrix4(gate.matrix)
    block.center.copy(rim.center).applyMatrix4(gate.matrix)
    if(h.intersectsOBB(block))rings++
  }
 }
}
console.log({frames,overlaps,rings,rocks})
assert.deepEqual([overlaps,rings,rocks],[0,0,0])
const shot=witnessRenderer({},null,flare)
const c=new T.PerspectiveCamera(),w=new T.Scene()
for(const stage of [0,3])for(const calm of [true,false]){
 for(const age of [3.25,0,.8,2.85,2.99,3.1,3.16999,3.17001,3.6,2.95]){
  const res=shot({stage,witness41:9.6-age},{quality:2,calm},1.778,w,c)
  if(age<3.17 || calm)assert.equal(res.impact,0)
  else assert.ok(res.impact>0)
 }
}
const drive=hangarDirector(),ship=new T.Group(),sun=new T.DirectionalLight(),edge=new T.DirectionalLight()
for(const aspect of [16/9,390/844,1.15,2.33]){
 c.aspect=aspect
 for(const name of ['menu','school','gallery','guide','archive','options','access','keys','files','menu']){
  for(let i=0;i<66;i++){
   const before=c.quaternion.clone()
   drive(name,1/60,i/60,false,c,ship,sun,edge,w,{style:{}})
   if(i)assert.ok(before.angleTo(c.quaternion)<.14)
   c.updateProjectionMatrix()
   c.updateMatrixWorld()
   const screen=ship.position.clone().project(c)
   assert.ok(Math.abs(screen.x)<1 && Math.abs(screen.y)<1)
  }
 }
}
console.log('PASS 40 contact seeks and 2640 camera poses')
