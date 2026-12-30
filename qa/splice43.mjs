import {Flight} from '../src/sim.js'
import {crossings43,lines43,passage43,fieldRadio43,localTime43,tracking43} from '../src/splice43.js'
import {radioTimes,callDuration} from '../src/story.js'
import assert from 'node:assert/strict'
for(const [stage,at,span,who,phrase] of lines43){
 const g=new Flight({stage,cinema:true},()=>{})
 for(const s of radioTimes(g))assert(at+span<=s||at>=s+2*callDuration,phrase+' at '+s)
 for(const t of [.01,span/2,span-.01]){
   g.timer=at+t
   assert.deepEqual(fieldRadio43(g)?.[1],[who,phrase])
 }
}
for(const hz of [30,60,120]){
 for(const stage of [2,3,4]){
  const at=crossings43[stage],dt=1/hz,events=[]
  const g=new Flight({stage,codes:[0,4],cinema:true},(k,o)=>{if(k==='fold43')events.push(o.kind)})
  g.timer=at-5.2-dt/2
  g.nextWave=at-5
  g.team.forEach(p=>p.grace=0)
  g.shots.push({hostile:true})
  const old=g.team[0].x
  for(let j=0;j<5.9*hz;j++){
    g.step(dt,[{x:1},{x:-1}])
    assert(g.team.every(p=>p.grace>.95))
    assert(!g.shots.some(o=>o.hostile))
    assert(!g.actors.length,JSON.stringify([stage,g.timer,g.actors[0]?.mini,g.actors[0]?.kind,g.nextWave]))
  }
  assert(g.team[0].x>old)
  assert.deepEqual(events,[stage===4?'reverse':'strike','seal'])
  g.step(dt)
  assert(!passage43(g,g.timer))
  g.opts.cinema=false
  g.timer=at
  assert(!passage43(g,g.timer))
 }
}
for(const [stage,t] of [[3,152],[4,36]]){
 const events=[],g=new Flight({stage,cinema:true},(k,o)=>{if(k==='fold43')events.push(o.kind)})
 let peak=0
 for(g.timer=t;g.timer<t+6;g.timer+=1/60){
  passage43(g,g.timer-1/60)
  peak=Math.max(peak,tracking43(g))
 }
 assert(peak>.99)
 assert.deepEqual(events,['reverse','seal','strike'])
}
assert(localTime43(2,5.05)>5)
assert(localTime43(2,7.81)<.01)
console.log('PASS '+lines43.length+' calls, 9 paired crossings, no spawn, retained steering, timed effects and reverse marks')
