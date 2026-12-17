import {launch} from './base.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {b,p}=await launch(),err=[]
p.on('pageerror',e=>err.push(e.message))
try{
 await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
 await p.click('[data-do=school]');await p.click('[data-do=range]')
 for(let i=1;i<=4;i++){
   if(i%2)await p.click('[data-do=ammo]')
   else await p.keyboard.press('Digit4')
   assert.equal(await p.evaluate(()=>qa.game.team[0].weapon),i%4)
 }
 assert.ok(await p.evaluate(()=>{
  const game=qa.game,p=game.team[0]
  p.weapon=2;p.fire=0
  for(let i=0;i<60*22;i++){p.fire=0;game.updatePilot(p,{},1/60)}
  return p.weapon===2&&p.ammo===undefined
 }),'range weapon must stay permanent with no ammo timer')
 const report=await p.evaluate(async()=>{
  qa.freeze=true
  qa.act('home');qa.store.open=4;qa.store.cinema=false
  const names=[]
  for(let i=0;i<5;i++){
   qa.act('start')
   names.push(qa.track)
   qa.game.spawnBoss()
   names.push(qa.track)
   qa.act('home');qa.act('stage')
  }
  const durations=[]
  for(let n of names){
    let el=new Audio(ASSETS['bgm-'+n])
    await new Promise((ok,no)=>{el.onloadedmetadata=ok;el.onerror=no})
    durations.push(Math.round(el.duration))
  }
  return [names,durations]
 })
 console.log(report)
 assert.deepEqual(report[0],['m','c','a','boss2','b','boss3','stage4','boss4','stage5','boss5'])
 assert.deepEqual(report[1],[89,90,90,168,102,182,156,205,177,301])
 assert.deepEqual(err,[])
}finally{await b.close()}
