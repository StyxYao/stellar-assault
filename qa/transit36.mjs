import assert from 'node:assert/strict'
import {Flight} from '../src/sim.js'
import {director35} from '../src/director35.js'
import {transit36,portals36,portals37} from '../src/transit36.js'
import {edge36} from '../src/passage36.js'
let total=0
for (const [leg,windows] of [portals36,portals37].entries())
for (const [stage,[entry,exit]] of windows.entries()){
  const base=[.4,1.8]
  for(let t=0;t<30;t+=.1) assert.deepEqual(director35(stage,t,base,1),base)
  const g=new Flight({stage,codes:[0],cinema:true,mode:0})
  Object.assign(g,{timer:entry-16,entry:0,nextWave:entry-6})
  if (leg) g.miniRun.cleared=g.miniRun.schedule.length
  const p=g.team[0]
  p.grace=200
  const edges=[],flips=[]
  let last=0,inside=false,shots=0,targets=0
  for(let i=0;i<4600 && g.timer<exit+6;i++){
    const time=g.timer
    g.step(1/60,[{tx:2*Math.sin(g.timer),ty:0}])
    assert.ok(g.timer>time,'no cut or pause at '+time)
    const j=transit36(g)
    if(j.inside>.5!==inside){
      inside=!inside
      flips.push(Math.round(g.timer))
    }
    if(inside){
      assert.equal(j.leg,leg)
      if(g.shots.length) shots++
      if(g.actors.length) targets++
    }
    const next=edge36(j)
    if(next!==last && next)edges.push(next)
    last=next
    total++
  }
  assert.ok(shots>300 && targets>100,JSON.stringify({stage,shots,targets}))
  assert.deepEqual(edges,[1,2,3,4])
  assert.deepEqual(flips,[entry,exit])
  for(const opts of [{mode:1},{range:true},{practice:true}])
    assert.equal(transit36({...g,opts,timer:entry}).active,false)
  for(const k of ['entry','boss','beyond','lesson','orbit','cross25','drill'])
    assert.equal(transit36({...g,[k]:1,timer:entry}).active,false)
}
console.log('Gate pairs: five stages, 10 sectors with live fire and waves, 40 sound cues, '+total+' continuous steps.')
