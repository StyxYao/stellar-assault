// Controlled focus-fire comparison. No damage multiplier, no OD or specials,
// fixed loadout, continuous aim, no retreats. Invulnerability removes resets.
// The metric is exposure at sustained DPS, not an estimate of player success.
import {Flight} from '../src/sim.js'
import {assemble} from '../src/encounters.js'
import assert from 'node:assert/strict'
const rows=[]
for (const level of [1,4]) for(const code of [0,3,6]) for(const weapon of [0,1,2,3]){
  const row={level,code,weapon,seconds:[],patterns:[]}
  for(let n=0;n<7;n++){
    const g=new Flight({stage:Math.min(n,4),codes:[code],difficulty:1,cinema:false})
    g.nextWave=Infinity
    if(n<5)g.spawnBoss()
    else assemble(g,n===6)
    const b=g.boss,p=g.team[0]
    Object.assign(p,{level,weapon,weaponLock:true,grace:1500})
    let i=0
    for(;i<60*1350 && b.hp>0 && b===g.boss && g.phase==='run';i++){
      const aim=g.actors.find(a=>a.node && a.hp>0)??b
      g.step(1/60,[{tx:aim.x,ty:aim.y}])
    }
    row.seconds.push(Number((i/60).toFixed(1)))
    row.patterns.push(n<5 ? b.fury29||0 : n===5 ? b.volley : b.cycle)
    assert.ok(b.hp<=0 || b!==g.boss, JSON.stringify({n,row,hp:b.hp,phase:g.phase}))
  }
  rows.push(row)
  console.log(JSON.stringify(row))
}
