import { rollSignal } from '../src/guide27.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {Flight} from '../src/sim.js'
const ai=eval('('+fs.readFileSync('qa/sim.mjs','utf8').split('export ')[1].split('function run(')[0]+')')
const types=new Set(),forms=new Set(),kinds=new Set()
let g=new Flight({codes:[0],cinema:true}),elapsed=0,high=0
let retryTest=false
for(let j=0;j<60*3000;j++){
 g.step(1/60,[ai(g,g.team[0])]);elapsed++
 if(g.rally&&!retryTest&&!g.boss){
  const before=g.rally.score,clock=g.rally.timer
  g.score+=500;g.team[0].hp=0;g.phase='lost';g.retry()
  assert.equal(g.score,before);assert.equal(g.timer,clock);assert.equal(g.phase,'run')
  assert.ok(g.team[0].hp>0);retryTest=true
 }
 for(const a of g.actors)if(a.typeId!==undefined){types.add(a.typeId);forms.add(a.form)}
 let count=0
 for(const a of g.shots)if(a.hostile){kinds.add(a.kind);count++}
 high=Math.max(high,count)
 if(['clear','won'].includes(g.phase)){
   console.log(g.stage+1,Math.round(elapsed/60*10)/10,g.wave,high,g.phase)
   elapsed=high=0
   if(g.phase==='clear')g.next(g.stage%3)
   else break
 }
}
console.log('types',types.size,'formations',forms.size,'hostile',kinds.size)
assert.equal(g.phase,'won');assert.equal(types.size,15);assert.ok(forms.size>=12);assert.equal(kinds.size,8)
for(const [j,name] of ['spread','laser','missile'].entries()){
 g=new Flight({codes:[0]});g.drop(name,0,0,1);g.step(1/60)
 assert.equal(g.team[0].weapon,j+1)
 for(let i=0;i<13;i++)g.step(1/60)
 if(j+1===2){
  // Laser is a continuous beam now: no piercing projectile may be emitted.
  assert.equal(g.shots.filter(o=>!o.hostile&&o.weapon===2).length,0)
  assert.ok(g.team[0].beam?.segments?.length)
 }else assert.ok(g.shots.some(o=>o.weapon===j+1))
}
// Permanent weapon check: after the old 18 second expiry nothing changes.
g=new Flight({codes:[0]});g.drop('spread',0,0,1);g.step(1/60)
for(let i=0;i<60*22;i++){g.team[0].fire=0;g.updatePilot(g.team[0],{},1/60)}
assert.equal(g.team[0].weapon,1)
console.log('PASS permanent pickups, beam pickups and retry rollback')
