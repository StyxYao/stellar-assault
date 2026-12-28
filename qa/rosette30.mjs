import assert from 'node:assert/strict'
import {shard30,petal30} from '../src/rosette30.js'
import {iris27} from '../src/iris27.js'
import {readFileSync} from 'node:fs'
import * as T from 'three'
const geo=shard30()
assert.equal(geo.index.count,120)
const {position,normal}=geo.attributes
assert.equal(position.count,30)
for(let i=0;i<position.count;i++){
  assert(normal.getZ(i)>.7)
  assert(position.getZ(i)<.22)
  assert(Math.abs(position.getX(i))<=.5)
}
for(let stage=0;stage<5;stage++){
  const mat=petal30(null,stage)
  assert(!mat.transparent && mat.alphaTest>.3 && mat.depthWrite)
  assert(mat.userData.wave.value.isVector3)
}
globalThis.ASSETS={corona29:'data:;base64,'+readFileSync('art/corona29.bin').toString('base64')}
const mesh=iris27(),u=mesh.material.uniforms,pose=new T.Matrix4()
for(const quality of [0,1,2])for(const calm of [true,false]){
  for(let i=0;i<120;i++){
    const f=i/119
    mesh.userData.update(f*12,f,.8,.5,{quality,calm},0,f*10)
    assert.equal(mesh.count,quality?42:18)
    assert.equal(u.fold30.value,f)
    for(let k=0;k<mesh.count;k++){
      mesh.getMatrixAt(k,pose)
      assert(pose.elements.every(Number.isFinite))
      assert(pose.determinant()>0)
    }
  }
  mesh.userData.update(13,1,0,0,{quality,calm},1,-1)
  assert.equal(u.fold30.value,0)
}
console.log('Folded cards, 5 finishes, 720 iris states, compact and exposed.')
