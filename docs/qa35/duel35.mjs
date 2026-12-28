import {rollSignal} from '../../src/guide27.js'
import {Flight} from '../../src/sim.js'
import assert from 'node:assert/strict'
// Center-follow input, 60 Hz, standard campaign. Keep the hull healthy to
// isolate weapon timings. In the active set let the normal shield and i-frames
// run, recording every hull hit before repairing it. No simulation overrides.
// Measures the opening duel only, before the fifth stage fractures.
function run(code,stage,weapon,style){
 const g=new Flight({codes:[code],stage,difficulty:1,cinema:false})
 g.phase='run'
 g.timer=g.spawnTime
 g.miniRun.cleared=g.miniRun.schedule.length
 g.spawnBoss()
 const p=g.team[0], a=g.boss
 Object.assign(p,{level:8,weapon,grace:style==="active"?1:999})
 let frame=0, rage=0, od=0
 for(;frame<60*240 && a.hp>0;){
  frame++
  const active=style==='active'
  const bomb=style!=='base' && frame%72===1
  const charge=active && p.type===1 && !p.charging && !p.aegisCool && !p.odT
  const roll=active && rollSignal(g,p)?.state==='now'
  g.step(1/60,[{tx:a.x,ty:a.y,bomb,charge,roll}])
  if(p.hp<p.max)p.hp=p.max
  if(p.odT>0)od++
  if(a.rage&&!rage)rage=frame
 }
 assert.ok(a.hp<=0,[code,stage,weapon,a.hp,g.phase].join(' '))
 assert.ok(rage>0)
 assert.equal(p.hp,p.max)
 const s=f=>+(f/60).toFixed(2)
 return {code,stage:stage+1,weapon,style,od:s(od),dodges:g.evades,hits:g.damage,t:s(frame),second:s(frame-rage),casts:a.fury29||0,hp:p.max}
}
const rows=[]
for(const style of ['base','stock','active'])
 for(let weapon=0;weapon<4;weapon++)
  for(let code=0;code<9;code++)
   for(let stage=0;stage<5;stage++)
    rows.push(run(code,stage,weapon,style))
assert.equal(rows.length,540)
for(const stage of [1,2,3,4,5]) {
 const v=rows.filter(r=>r.stage===stage&&r.style==='base'&&r.weapon===0&&r.code<3)
 assert.ok(v[0].t>v[1].t && v[1].t>v[2].t)
}
console.log(Object.keys(rows[0]).join(','))
for(const r of rows)console.log(Object.values(r).join(','))
