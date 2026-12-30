import {events45,field45} from '../src/album25.js'
import assert from 'node:assert/strict'
for(const hz of [30,60,120])for(const code of [0,1,2,3,4,5,6,7,8])for(const [i,s] of events45.entries()){
 const sounds=[]
 const a=field45(i,code,(k,o)=>sounds.push([k,o?.kind]))
 assert.equal(a.index,i)
 assert.equal(a.stage,s.stage)
 for(let j=0;j<s.duration*hz;j++){
  const g=a.seek(j/hz)
  assert.equal(g.stage,s.stage)
  assert.ok(g.album && (s.rail || g.field45))
  assert.ok(!g.boss && !g.actors.length && !g.shots.length)
  assert.equal(g.team[0].code,code)
  assert.ok(Math.abs(g.timer-s.start-(s.rail?0:j/hz))<.02)
 }
 if(i===3)for(const kind of ['reverse','seal','strike'])assert.ok(sounds.some(([k,o])=>k==='fold43'&&o===kind))
}
console.log('PASS 135 field playbacks, 9 variants, no wave or auto-fire, stage and rewind audio clocks')
