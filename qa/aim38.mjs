// Full-level fire against the same moving large hitbox. Drive the pilot through
// normal controls and collision, never teleport it to compensate for shot time.
import assert from 'node:assert/strict'
import {Flight} from '../src/sim.js'
import {assemble} from '../src/encounters.js'

function sample(code,weapon,scene,hz) {
  const g=new Flight({stage:4,mode:0,codes:[code],cinema:false,difficulty:1})
  assemble(g,true)
  const core=g.boss,p=g.team[0], support=scene==='allies'
  assert.equal(core.max,4613)
  Object.assign(p,{grace:500,weapon,level:8,bombs:0,depth:scene==='near'?6:0})
  if(support){
    for(const a of [...g.actors]) if(a.echo!=null)g.hit(a,1e5)
    assert.equal(g.allies.length,5)
    p.odT=p.od=0
  }else{
    g.actors=[core]
    Object.assign(core,{guard:0,dummy:true,hp:1e6,max:1e6,stun:0})
  }
  if(scene==='od') g.gainOd(p,1e6)
  const start=core.hp, duration=scene==='od'?Math.floor(p.odT):12
  let ai=0,hits=0
  const hit=g.hit.bind(g)
  g.hit=(a,d,shot)=>{
    const prev=a.hp
    hit(a,d,shot)
    if(a===core && a.hp<prev){
      if(shot?.timeline)ai+=prev-a.hp
      else hits++
    }
  }
  for(let i=0;i<duration*hz;i++){
    const t=i/hz
    if(!support){
      core.x=scene==='fixed'?0:3.55*Math.sin(.76*t)
      core.y=scene==='fixed'?0:1.65*Math.sin(1.15*t)
      core.z=scene==='near'?18:scene==='fixed'?36:36+2.6*Math.sin(.87*t)
    }
    g.step(1/hz,[{tx:core.x+(scene==='strafe'?2.8*Math.sin(1.6*t):0),ty:core.y}])
  }
  const pilot=(start-core.hp-ai)/duration
  assert.ok(pilot>0 && hits>0 && core.hp>0, JSON.stringify({code,weapon,scene,hz,pilot,hits}))
  assert.equal(ai>0,support)
  return [code,weapon,scene,hz,duration,hits,+pilot.toFixed(3),+(ai/duration).toFixed(3)]
}
const rows=[]
for (let code=0;code<9;code++) for(let weapon=0;weapon<4;weapon++) {
  for (const scene of ['fixed','track','near','strafe','od','allies']) rows.push(sample(code,weapon,scene,60))
  for (const hz of [30,120]) rows.push(sample(code,weapon,'track',hz))
}
if(!process.argv.includes('--csv')){
  // Check the actual hit path, independent of movement, travel and fire cadence.
  function tick(code,level,big,odT){
    const g=new Flight({stage:4,mode:0,codes:[code],cinema:false,difficulty:1})
    assemble(g,true)
    const core=g.boss,p=g.team[0]
    g.actors=[core]
    Object.assign(core,{guard:0,dummy:true,big,stun:0})
    Object.assign(p,{x:0,y:0,z:0,weapon:2,level,odT})
    const hp=core.hp
    g.laserFire(p,1/60)
    return hp-core.hp
  }
  for(const code of [0,3,6])for(const level of [1,5,6,7,8])for(const od of [0,4]){
    const ratio=tick(code,level,true,od)/tick(code,level,false,od)
    const expected=code===0 || od ? .7 : ({6:.74,7:.78,8:.82}[level]??.7)
    assert.ok(Math.abs(ratio-expected)<1e-9,JSON.stringify({code,level,od,ratio,expected}))
  }
  for(let code=0;code<9;code++){
    const fire=(weapon,scene)=>rows.find(r=>r[0]===code && r[1]===weapon && r[2]===scene && r[3]===60)[6]
    assert.ok(fire(1,'near')>fire(1,'track'),'spread benefits from approach')
    assert.ok(fire(3,'strafe')>fire(3,'track')*.97,'missile tracking holds through strafe')
    if(code>=3){
      assert.ok(fire(2,'track')>fire(0,'track')*.75,'beam lag vs rails')
      assert.ok(fire(2,'track')<fire(0,'track'),'rail still rewards alignment')
    }
    const beam=rows.filter(r=>r[0]===code && r[1]===2 && r[2]==='track').map(r=>r[6])
    assert.ok(Math.max(...beam)/Math.min(...beam)<1.02,'beam cadence at 30/60/120 Hz')
  }
}
if(process.argv.includes('--csv')){
  console.log('code,weapon,scene,hz,seconds,hits,pilotDps,allyDps')
  for(const row of rows)console.log(row.join(','))
}else console.log('aim38',rows.length,'samples OK')
