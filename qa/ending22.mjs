import assert from 'node:assert/strict'
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
const {b,p}=await launch(),errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
try{
 await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
 await p.waitForFunction(()=>window.qa?.state==='menu')
 for (const q of [2,0,1]){
  const states=await p.evaluate(q=>{
    qa.freeze=true
    Object.assign(qa.store,{cinema:false,quality:q,sound:0,music:0,calm:q===0,code:6})
    qa.act('home');qa.act('mode0');qa.act('start')
    const g=qa.game
    g.begin(4)
    Object.assign(g,{entry:0,timer:360,travel:12600})
    g.opts.cinema=true
    g.team[0].fire=100
    const frames=()=>{
      for(let j=0;j<620;j++){
        g.step(1/60,[{}])
        if(j%12===0){
          qa.render({game:g,state:'play',stage:4,t:g.time,dt:1/60,settings:qa.store})
          qa.hud(g,'play',1/60,g.time)
        }
      }
    }
    g.spawnBoss()
    g.boss.z=36
    g.hit(g.boss,1e6)
    const states=[g.phase]
    frames()
    states.push(g.boss.crystal)
    g.hit(g.boss,1e6)
    states.push(g.merging)
    frames()
    states.push(g.boss.guard)
    for(const a of g.actors.filter(a=>a.echo!==undefined))g.hit(a,1e5)
    frames()
    states.push(g.allies.length)
    return states
  },q)
  assert.deepEqual(states,['rift',true,true,5,5])
  console.log('PASS',q,states)
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
