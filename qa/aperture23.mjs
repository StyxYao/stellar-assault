import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {shutter, unpack, meridian} from '../src/meridian22.js'
const read=name=>fs.readFileSync('art/'+name+'.bin')
const blob=read('lantern23')
const [hab]=unpack(blob)
assert.equal(hab.attributes.position.count/3,8432)
assert.equal(hab.attributes.conduit.array.filter(v=>v===2).length/(3*6)*12,1200)
for (const attr of Object.values(hab.attributes))assert.ok(attr.array.every(Number.isFinite))
for (const cut of [0,8,blob.length-1])assert.throws(()=>unpack(blob.subarray(0,cut)))
assert.throws(()=>unpack(Buffer.concat([blob,Buffer.from([1])])))
const scene=new T.Scene(),draw=meridian(scene),key=new T.DirectionalLight(), [rig]=scene.children
globalThis.ASSETS=Object.fromEntries(['meridian22','lantern23','relay23'].map(k=>[k,'data:application/octet-stream;base64,'+read(k).toString('base64')]))
const route={active:true,yaw:.24,rise:.12,bank:.05}
for(let stage=0;stage<5;stage++){
  for(const [quality,calm] of [[0,false],[1,false],[2,false],[2,true]]){
    const opts={quality,calm}
    for(const timer of [0,5,6.3,10.2,12.85,13.5,14.7,16,334,336]){
      const cue=draw({stage,timer},route,opts,key)
      assert.equal(rig.visible,!!(quality&&!calm&&shutter(timer,stage)))
      if(!cue)continue
      const [,bearing,leaf,port,bridge]=rig.children
      if(stage===0 && quality===1)assert.equal(rig.children.length,3)
      if(!bridge){
        assert.equal(quality,1)
        assert.equal(port,undefined)
        continue
      }
      assert.equal(rig.children.length,5)
      assert.equal(bridge.visible,quality===2)
      assert.equal(bridge.rotation.z,port.rotation.z)
      assert.equal(bridge.position.z,0)
      assert.deepEqual(bridge.instanceMatrix.array,bearing.instanceMatrix.array)
      assert.deepEqual(port.instanceMatrix.array,bearing.instanceMatrix.array)
      assert.ok(bridge.geometry.attributes.position.count>0)
      assert.equal(port.visible,quality===2)
      assert.equal(port.rotation.z,bearing.rotation.z)
      for(const g of [bearing,leaf,port,bridge]){
        assert.equal(g.count,12)
        assert.ok(g.instanceMatrix.array.every(Number.isFinite))
      }
      const snap=leaf.instanceMatrix.array.slice()
      draw({stage,timer:13.1},route,opts,key)
      draw({stage,timer},route,opts,key)
      assert.deepEqual(leaf.instanceMatrix.array,snap)
    }
  }
}
// Upgrade during a moving shutter, then downgrade without allocating another bridge.
const alt=new T.Scene(),late=meridian(alt)
late({stage:1,timer:13.49},route,{quality:1},key)
assert.equal(alt.children[0].children.length,3)
for(const quality of [2,1,2,1]){
  late({stage:1,timer:13.5},route,{quality},key)
  const parts=alt.children[0].children
  assert.equal(parts.length,5)
  assert.equal(parts[4].visible,quality===2)
  assert.deepEqual(parts[4].instanceMatrix.array,parts[1].instanceMatrix.array)
}
draw(null,route,{quality:2},key)
assert.ok(!rig.visible)
// A static world point at different view depths reprojects with prev.w=zOld/zNow.
const A=new T.PerspectiveCamera(54,1.7,.12,440)
const B=A.clone()
B.position.z=5;B.updateMatrixWorld()
const reproj=A.projectionMatrix.clone().multiply(B.matrixWorldInverse).multiply(A.projectionMatrixInverse)
for(const z of [2,11,50,130]){
 const old=new T.Vector4(.4,.4,-z,1).applyMatrix4(A.projectionMatrix)
 old.divideScalar(old.w).applyMatrix4(reproj)
 assert.ok(Math.abs(old.w*z-(5+z))<1e-8)
}
console.log('PASS relay bridge, 1200 windows, 5 routes, calm and quality, seek, TAA depth')
