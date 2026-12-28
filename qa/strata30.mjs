import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3} from 'three'
import {course} from '../src/route19.js'
import {strata30,directStrata30} from '../src/strata30.js'
const mesh=strata30(readFileSync('art/strata30.bin'))
const {position,normal,slot30}=mesh.geometry.attributes
assert.equal(position.count,1424*3)
assert.equal(new Set(slot30.array).size,8)
const v=new Vector3(),mat=new Matrix4()
for(let i=0;i<position.count;i++){
 assert(Math.abs(v.fromBufferAttribute(normal,i).length()-1)<.009)
 assert(slot30.getX(i)===slot30.getX(i-i%3))
}
const g={opts:{},stage:1,timer:0,spawnTime:360,phase:'run',drill:-1}
let clearance=Infinity,visible=0,peak=[0,0,0]
for(let quality=0;quality<=2;quality++)for(let i=0;i<1440;i++){
 g.timer=i*.25
 const route=course(g)
 const energy=directStrata30(route,35*g.timer+route.distance,g.timer,quality,i%2===0,false,[{t:.1,type:1}])
 assert.equal(energy.y,1)
 assert(mesh.count>0 && mesh.count<=(quality===0?12:24))
 peak[quality]=Math.max(peak[quality],mesh.count)
 for(let k=0;k<mesh.count;k++){
  mesh.getMatrixAt(k,mat)
  assert(mat.elements.every(Number.isFinite))
  if(Math.abs(mat.elements[14])>35)continue
  visible++
  for(let j=0;j<position.count;j++){
   v.fromBufferAttribute(position,j).applyMatrix4(mat)
   if(v.z>=-20&&v.z<=24)clearance=Math.min(clearance,Math.abs(v.x))
  }
 }
}
assert(visible>1000&&clearance>10)
assert.deepEqual(directStrata30(course(g),1,13,2,false,true,[{t:.2,type:1}]).toArray(),[0,0])
assert.equal(directStrata30(course(g),1,13,2,false,false,[{t:1.4,type:1}]).y,0)
console.log('Strata 30, route-relative clearance before field translation',clearance,'near passes',visible,'peak',peak)
