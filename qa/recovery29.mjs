import assert from 'node:assert/strict'
import {Flight} from '../src/sim.js'
import {assemble,gap} from '../src/encounters.js'
// The same low-power firing test with optional steering during the first four gaps.
function trial(steer) {
  let rings=0
  const g=new Flight({stage:4,codes:[0],difficulty:1,cinema:false},k=>{if(k==='resonate')rings++})
  assemble(g,false)
  const b=g.boss,p=g.team[0]
  Object.assign(p,{weapon:2,weaponLock:true,grace:900,level:1})
  let i=0
  for(;i<60*900 && b.hp>0 && b===g.boss && g.phase==='run';i++){
    const mark=b.windows?.[0]
    const target=steer && p.level<5 && mark ? gap(mark.angle,1) : b
    g.step(1/60,[{tx:target.x,ty:target.y}])
  }
  assert.ok(b.hp<=0 || b!==g.boss)
  assert.equal(p.weapon,2)
  assert.equal(p.level,steer?5:1)
  return {rings,seconds:+(i/60).toFixed(1)}
}
const centre=trial(false), collect=trial(true)
console.log({centre,collect})
assert.ok(collect.seconds<centre.seconds*.6)
