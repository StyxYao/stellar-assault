import assert from 'node:assert/strict'
import * as T from 'three'
import {entryCamera,shiftCamera} from '../src/duel25.js'
import {reveal30,plane30} from '../src/lens30.js'
import {illuminate30} from '../src/sun30.js'
import {introLength} from '../src/ops.js'
const world=new T.Scene(),sun=new T.DirectionalLight(),edge=new T.DirectionalLight(),fill=new T.HemisphereLight()
let visits=0,depth=Infinity,maxSpeed=0
for(let stage=0;stage<5;stage++)for(const aspect of [16/9,.47,1.33])for(const kind of ['entry','shift25']){
 const g={stage,travel:12700,boss:{x:2,y:-1,z:kind==='entry'?100:37}}
 const duration=kind==='entry'?introLength:2.8
 const camera=new T.PerspectiveCamera(50,aspect,.1,440),q=new T.Quaternion()
 let old=0
 for(let i=0;i<Math.round(120*duration);i++){
  g[kind]=duration-i/120
  const lock=reveal30(g,false)
  assert(lock>=0 && lock<=1 && Math.abs(lock-old)<.022)
  assert.equal(reveal30(g,true),0)
  old=lock
  const cam=kind==='entry'?entryCamera:shiftCamera
  cam(camera,g,false)
  camera.updateMatrixWorld()
  if(i)maxSpeed=Math.max(maxSpeed,q.angleTo(camera.quaternion)*120)
  q.copy(camera.quaternion)
  if(lock>0){
   visits++
   depth=Math.min(depth,plane30(camera,g,false))
  }else assert.equal(plane30(camera,g,false),0)
  assert.equal(plane30(camera,g,true),0)
  sun.intensity=2.94
  fill.intensity=1.22
  world.environmentRotation.y=0
  world.environmentIntensity=.56
  illuminate30(stage,g,{yaw:0,distance:0},i/120,false,world,sun,fill,edge,true,null)
  assert(edge.intensity>0 && edge.intensity<5.5 && sun.intensity>.8)
 }
 assert.equal(old,0)
}
assert(visits>5000 && depth>12 && maxSpeed<2)
console.log('5 reveals + 5 shifts across 3 aspects, focused frames',visits,'min focus depth',depth,'max rad/s',maxSpeed)
