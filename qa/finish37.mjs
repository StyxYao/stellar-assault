// Repeatable comparison: aim at the closest seal, avoid temporary bonuses,
// preserve enemy attack timing while isolating weapon contributions.
import {Flight} from '../src/sim.js'
import {assemble} from '../src/encounters.js'
import assert from 'node:assert/strict'
for (const mode of [0,1]) for(const code of [0,1,2,3,4,5,6,7,8]) for(const weapon of [0,1,2,3]){
  const g=new Flight({stage:4,mode,codes:[code],cinema:false,difficulty:1})
  assemble(g,true)
  const core=g.boss,p=g.team[0]
  Object.assign(p,{grace:500,weapon,level:8,bombs:0})
  let open,first
  const hz=60
  let i=0
  for(;i<hz*180 && core.hp>0;i++){
    const a=g.actors.filter(a=>a.echo!=null && a.hp>0).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]||core
    g.step(1/hz,[{tx:a.x,ty:a.y}])
    if(first==null && core.guard<5)first=i
    if(open==null && core.guard===0)open=i
  }
  console.log(mode,code,weapon,core.max,+(first/hz).toFixed(2),+(open/hz).toFixed(2),+(i/hz).toFixed(2),core.hp<=0?'clear':'limit')
  assert.equal(core.max,mode?4050:4613)
}
