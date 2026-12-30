// Isolate the effect of crossing the OD threshold during rush. Keep the
// original pilot inputs and drops of finish37, and log each OD start.
import {Flight} from '../src/sim.js'
import {assemble} from '../src/encounters.js'
import assert from 'node:assert/strict'

function rush(code,legacy){
  const g=new Flight({stage:4,mode:1,codes:[code],cinema:false,difficulty:1})
  assemble(g,true)
  const core=g.boss,p=g.team[0]
  Object.assign(p,{grace:500,weapon:2,level:8,bombs:0})
  const hit=g.hit.bind(g)
  // The only changed packet at full level. Never rescale an allied or OD hit.
  if(legacy)g.hit=(a,d,s)=>{
    const normal=a.big && s?.weapon===2 && !s.timeline && !s.charged && !s.clone && !p.odT
    hit(a,normal?d*.7/.82:d,s)
  }
  const starts=[]
  let i=0, grazes=0
  const gain=g.gainOd.bind(g)
  g.gainOd=(pilot,n)=>{
    if(n===6)grazes++
    if(gain(pilot,n)){starts.push((i/60).toFixed(2));return true}
    return false
  }
  for(;i<10800 && core.hp>0;i++){
    const a=g.actors.filter(a=>a.echo!=null && a.hp>0).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]||core
    g.step(1/60,[{tx:a.x,ty:a.y}])
    assert.equal(p.weapon,2)
  }
  assert.ok(core.hp<=0)
  return [code,legacy?'before':'after',(i/60).toFixed(2),grazes,starts.join('|'),p.od.toFixed(2)]
}
console.log('code,run,seconds,grazes,odStarts,finalOd')
for (let code=3;code<9;code++)for(const legacy of [true,false])console.log(rush(code,legacy).join(','))
