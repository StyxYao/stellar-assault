import assert from 'node:assert/strict'
import { Flight, perfectGuard33, rollCooldown } from '../src/sim.js'
import { rollSignal } from '../src/guide27.js'
import { OD_TIME } from '../src/arsenal.js'

function rig(codes, notify) {
  const g = new Flight({ codes, cinema:false }, notify)
  g.nextWave = Infinity
  for (const p of g.team) Object.assign(p,{grace:0, fire:10})
  return g
}
function fire(g,p,distance) {
  g.shoot({x:p.x, y:p.y, z:p.z+distance},p.x,p.y,20)
}
let runs = 0
for (let code=0; code<9; code++)
for (const hz of [30,60,120])
for (const slow of [0,2.35]) {
  const g = rig([code]), p=g.team[0], hp=p.hp, shield=p.shield, dt=1/hz
  g.slow=slow
  fire(g,p,slow?1.9:4)
  assert.equal(rollSignal(g,p).state,'now')
  g.step(dt,[{roll:true}])
  assert.equal(g.evades,1)
  assert.equal(p.cool,rollCooldown)
  assert.equal(p.grace,p.cool)
  let ticks=0
  while (p.cool>dt) {
    if (ticks%3===0) fire(g,p,.57)
    if (ticks%7===0) g.beams.push(g.uidFor({type:6,origin:[0,0,38],t:dt*.1,total:.4,life:.14,x:p.x,y:p.y,r:1.4}))
    g.step(dt)
    g.hurt(p,'碰撞')
    assert(perfectGuard33(p))
    assert.equal(p.grace,p.cool)
    assert.equal(p.shield,shield)
    assert.equal(p.hp,hp)
    assert.equal(g.damage,0)
    assert(++ticks<hz*2)
  }
  g.shots=[]
  g.beams=[]
  g.step(dt)
  assert(!perfectGuard33(p))
  assert.equal(p.grace,0)
  assert(Math.abs((ticks+1)/hz-rollCooldown)<dt+1e-6)
  fire(g,p,1.8)
  assert.equal(rollSignal(g,p).state,'now')
  g.hurt(p)
  if (p.type===1) assert(p.shield<shield)
  else assert.equal(p.hp,hp-1)
  runs++
}
for (const code of [0,3,6]) {
  const g=rig([code]), p=g.team[0]
  p.riposte=1.55 // resonance alone must not extend a normal roll
  g.step(1/60,[{roll:true}])
  assert.equal(p.grace,.5)
  assert(!perfectGuard33(p))
  for(let i=0;i<36;i++)g.step(1/60)
  assert(p.cool>0 && !p.grace)
  g.hurt(p)
  assert(p.type===1?p.regen>0:g.damage===1)
}
{
  const g=rig([0,6]), [host,wing]=g.team
  fire(g,wing,4)
  g.step(1/60,[{}, {roll:true}])
  const [a,b]=JSON.parse(JSON.stringify(g.team))
  assert(!perfectGuard33(a) && perfectGuard33(b))
  assert.equal(b.grace,b.cool)
  g.hurt(host)
  g.hurt(wing)
  assert(host.hp<host.max && wing.hp===wing.max)
  wing.grace=2.75
  wing.cool=0
  fire(g,wing,4)
  g.step(1/60,[{}, {roll:true}])
  assert(wing.grace>2.7)
}
for (const code of [6,7,8]) for (const mode of ['short','normal','extended']) {
  const log=[], g=rig([code],k=>log.push(k)), p=g.team[0]
  g.phantomClones(p,1)
  p.odT=mode==='short'?.6:OD_TIME
  for(let i=0;i<9*60;i++){
    if(mode==='extended' && i===170)g.gainOd(p,55)
    g.updatePilot(p,{},1/60)
  }
  assert.equal(log.filter(k=>k==='cloneDown').length,1)
  assert.equal(log.filter(k=>k==='odClonesEnd').length,1)
  assert.equal(p.clones.length,0)
}
console.log('PASS',runs,'guard runs, shield, cooldown recovery, co-op, 9 formation collapses')
