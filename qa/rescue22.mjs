import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Flight} from '../src/sim.js'
import {objectives,hunt,finishConvoy} from '../src/ops.js'
import {card, outcome} from '../src/rescue22.js'
import {reelFor,ending,radioTick,radioTimes,radioPair,exchange,callDuration,branchKey,cue} from '../src/story.js'
import {shutter,unpack} from '../src/meridian22.js'
import {logCue,readKeys} from '../src/blackbox.js'
const results = new Set()
for(let mask=0;mask<32;mask++){
 const g=new Flight({codes:[0,6]})
 for(let stage=0;stage<5;stage++){
  g.begin(stage)
  if(stage===2){
   for(const p of g.team)assert.equal(p.od,mask&2?40:0)
   g.retry()
   for(const p of g.team)assert.equal(p.od,mask&2?40:0)
  }
  if(stage===3){
   const hp=mask&4?5:4
   assert.equal(g.convoy.hp,hp)
   for(let hit=1;hit<=hp;hit++){
    hunt(g,{hunter:true,z:16,x:0,y:0,hp:10})
    assert.equal(g.convoy?.hp||0,hp-hit)
   }
   assert.ok(g.task.failed)
   g.retry()
   assert.equal(g.convoy.hp,hp)
   finishConvoy(g)
   assert.ok(g.task.done)
  }
  const success=!!(mask & 1<<stage)
  g.task.done=success
  g.task.failed=!success
  assert.ok(card(g).includes('指纹'))
  let prev=-Infinity
  for(const i of [0,3,1,4,2]){
   const at=radioTimes(g)[i]
   assert.ok(at>=prev+callDuration*2)
   prev=at
   const expected=exchange(g,i)
   g.timer=at+.02
   radioTick(g,at-.001,at)
   const id=cue(g,i),store={}
   assert.ok(logCue(store,g,id))
   assert.deepEqual(readKeys(store),[branchKey(g,id)])
   assert.deepEqual(radioPair(g)[1],expected[0])
   g.timer+=callDuration
   g.task.done=!success
   g.task.failed=success
   assert.deepEqual(radioPair(g)[1],expected[1])
   g.task.done=success
   g.task.failed=!success
  }
  assert.ok(prev+2*callDuration<g.spawnTime)
  if(stage===4){
   const n=Number(!!(mask&1))+2*Number(!!(mask&8))
   assert.equal(ending(g).id,18+n)
   assert.ok(card(g,true).includes(outcome[n]))
   assert.equal(reelFor(9,success,ending(g).text)[4],ending(g).text)
   results.add(ending(g).text)
  } else assert.notEqual(reelFor(stage*2+1,true)[2],reelFor(stage*2+1,false)[2])
  g.medals.push({task:{name:objectives[stage][0],done:success}})
 }
}
assert.equal(results.size,4)
assert.equal(card(new Flight({practice:true})),'')
const parts=unpack(readFileSync('art/meridian22.bin'))
assert.equal(parts.reduce((n,part)=>n+part.attributes.position.count*4,0),118944)
for(const geo of parts){
 geo.computeBoundingSphere()
 assert.ok(geo.boundingSphere.radius>1)
 assert.ok(geo.attributes.position.array.every(Number.isFinite))
}
for(const stage of [0,1,2,3,4]){
 const seen=new Set()
 let prev=-Infinity
 for(let t=0;t<360;t+=1/30){
  const a=shutter(t,stage)
  if(!a){prev=-Infinity;continue}
  assert.ok(a.depth>prev && a.open>=0 && a.open<=1)
  if(a.depth>=0)assert.equal(a.open,1)
  prev=a.depth
  seen.add(a.index)
 }
 assert.equal(seen.size,10)
}
console.log('PASS 32 campaign paths, 4 outcomes, paired radio, retry rewards, 50 gates')
