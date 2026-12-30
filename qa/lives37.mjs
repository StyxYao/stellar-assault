import assert from 'node:assert/strict'
import {Flight} from '../src/sim.js'
import {gap, assemble, driveFractal} from '../src/encounters.js'

function fatal(g,p){
  Object.assign(p,{shield:0,grace:0,hp:1,roll:0,cloak:0,odT:0})
  g.hurt(p)
}
for(let code=0;code<9;code++) for(const party of [false,true]){
  const events=[]
  const g=new Flight({codes:party?[code,(code+4)%9]:[code],cinema:false},k=>events.push(k))
  for(const p of g.team){
    Object.assign(p,{level:8,weapon:3,bombs:0})
    assert.equal(p.spare37,true)
    const before=[g.timer,g.score,g.wave,g.kills]
    fatal(g,p)
    assert.deepEqual([g.timer,g.score,g.wave,g.kills],before)
    assert.deepEqual([p.hp,p.grace,p.bombs,p.level,p.weapon,p.spare37,g.phase],[p.max,3,0,8,3,false,'run'])
    g.hurt(p)
    assert.equal(p.hp,p.max)
    fatal(g,p)
    assert.equal(p.hp,0)
    if(party && p.slot===0) assert.equal(g.phase,'run')
  }
  assert.equal(g.phase,'lost')
  assert.equal(events.filter(k=>k==='recall37').length,g.team.length)
  g.retry()
  assert.ok(g.team.every(p=>p.hp>0 && p.spare37))
}
for(const hz of [30,60,120]){
  const g=new Flight({stage:4,codes:[0,6]})
  assemble(g,false)
  const [a,b]=g.team, boss=g.boss
  const w={angle:0,eta:2}
  boss.windows=[w]
  boss.fire=100
  Object.assign(a,gap(0,-1),{level:2,grace:0,rapid:0})
  Object.assign(b,gap(0,1),{level:3,grace:0,rapid:0})
  const advance=t=>{for(let i=0;i<Math.round(t*hz);i++)driveFractal(g,boss,1/hz)}
  const start=g.score
  advance(.2)
  assert.equal(g.score,start)
  const x=b.x
  b.x=0
  advance(.2)
  b.x=x
  assert.equal(g.score,start+250)
  assert.equal(a.rapid,5)
  advance(.5)
  assert.equal(b.grace,1.65)
  advance(1.2)
  assert.deepEqual([g.score-start,a.level,b.level],[500,3,4])
  fatal(g,a);fatal(g,a)
  assemble(g,true)
  assert.equal(a.hp,0)
  assert.equal(b.spare37,true)
}
console.log('PASS 9 airframes solo and co-op, full loss/retry, phase continuity, interruptible twin ring awards 30/60/120 Hz')
