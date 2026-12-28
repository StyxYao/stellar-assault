import assert from 'node:assert/strict'
import { Object3D } from 'three'
import { buildHerald, herald } from '../src/herald29.js'
const mesh = buildHerald(), hull = new Object3D()
hull.position.set(-3,1,8)
hull.rotation.set(0.1,-0.3,0.5)
let frames=0
for (let stage=0;stage<5;stage++) for (let cycle=0;cycle<3;cycle++) for(const calm of [true,false]){
  const b={rage:true,beam:2,t:0,fury29:cycle}
  herald(mesh,hull,b,stage,calm)
  assert.equal(mesh.visible,false)
  for(let i=-92;i<=31;i++){
    b.t=2+i/60
    b.beam=i<0?-i/60:4
    if(i===0){b.release29=2;b.fury29++}
    herald(mesh,hull,b,stage,calm)
    assert.ok(mesh.visible)
    assert.equal(mesh.count,[72,80,76,84,62][stage])
    assert.ok(mesh.count<=mesh.instanceMatrix.count)
    assert.ok(mesh.position.equals(hull.position)&&mesh.quaternion.equals(hull.quaternion))
    for(const buffer of [mesh.instanceMatrix,mesh.instanceColor]){
      assert.ok(buffer.array.subarray(0,mesh.count*buffer.itemSize).every(Number.isFinite))
    }
    frames++
  }
  b.t=2.54
  herald(mesh,hull,b,stage,calm)
  assert.equal(mesh.visible,false)
  b.beam=.2;b.stun=.1
  herald(mesh,hull,b,stage,calm)
  assert.equal(mesh.visible,false)
}
console.log('herald29 ok',frames,'frames')
