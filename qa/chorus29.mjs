import assert from 'node:assert/strict'
import {Flight} from '../src/sim.js'
import {assemble,driveFractal} from '../src/encounters.js'
import {voices,refrain} from '../src/chorus29.js'
import {canTake,isAmmo} from '../src/pickup.js'
for(let code=0;code<9;code++){
  const g=new Flight({codes:[code],calm:true})
  g.nextWave=g.spawnTime=Infinity
  const p=g.team[0]
  Object.assign(p,{weapon:2,level:6,weaponLock:true,fire:30})
  g.drop('rail',p.x,p.y,p.z)
  assert(isAmmo(g.drops[0]))
  assert(!canTake(p,g.drops[0]))
  g.step(1/60)
  assert.equal(p.weapon,2)
  p.weaponLock=false
  g.step(1/60)
  assert.equal(p.weapon,0)
  assert.equal(p.level,6)
  p.fire=0
  g.step(1/60)
  const shot=g.shots.find(o=>o.rail29)
  assert(shot)
  const damage=shot.damage
  g.shots=[shot];p.fire=20
  const targets=[11,20,28].map(z=>g.uidFor({z,x:shot.x,y:shot.y,hp:500,max:500,r:1,t:0,dummy:true}))
  g.actors.push(...targets)
  for(let i=0;i<30;i++)g.step(1/60)
  for (const [j,ratio] of [1,.55,0].entries())assert(Math.abs(500-targets[j].hp-ratio*damage)<1e-5)
}
let dual=0
for (let mask=0;mask<32;mask++)for(let turn=0;turn<15;turn++){
  const g=new Flight({stage:4,codes:[0],difficulty:1})
  assemble(g,true)
  const b=g.boss
  g.actors=g.actors.filter(a=>a===b || (mask&(1<<a.echo)))
  b.guard=g.actors.length-1
  b.cycle=turn;b.beam=.01
  const ids=voices(g,b)
  assert(ids.length && ids.length<=2)
  assert.equal(new Set(ids).size,ids.length)
  if(mask)assert(ids.every(i=>mask&(1<<i)))
  // Removing any subset of unmarked seals preserves both names and order.
  if (mask) {
    const before=g.actors
    const spare=before.filter(a=>a!==b && !ids.includes(a.echo))
    for(let set=1; set<(1<<spare.length);set++){
      g.actors=before.filter(a=>!spare.includes(a) || !(set & (1<<spare.indexOf(a))))
      b.guard=g.actors.length-1
      assert.deepEqual(voices(g,b),ids)
    }
    g.actors=before;b.guard=before.length-1
  }
  if(ids.length===2){
    dual++
    assert(refrain(g,b).includes('×'))
    if(mask){
      g.hit(g.actors.find(a=>a.echo===ids[1]),1e5)
      assert(b.beam>3)
      assert.equal(b.cycle,turn+1)
      continue
    }
  }
  driveFractal(g,b,.02)
  assert.equal(b.cycle,turn+1)
  assert(g.beams.length>0)
  assert(g.beams.every(a=>Number.isFinite(a.x+a.y+a.t+a.r)))
}
console.log('PASS 9 rail pickup and penetration paths, 480 final boss casts including',dual,'pairs')
