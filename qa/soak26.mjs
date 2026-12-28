import {launch} from '../qa/base.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {b,p}=await launch(), err=[]
p.on('pageerror',e=>err.push(e.message))
p.on('console',m=>{if(m.type()==='error')err.push(m.text().slice(0,140))})
try{
for(const [width,height,quality,duration,stage] of [[1920,1080,2,16,3],[844,390,1,14,3],[844,390,0,12,3]]){
 await p.setViewport({width,height,hasTouch:quality===1,isMobile:quality===1})
 await p.goto('about:blank')
 await p.goto(pathToFileURL((process.env.A26_BASE || '')+'release/Stellar-Assault-3D.html').href+'#qa')
 await p.waitForFunction(()=>window.qa?.state==='menu')
 const data=await p.evaluate(async(quality,duration,stage)=>{
   qa.freeze=true
   Object.assign(qa.store,{cinema:false,calm:false,quality,code:0,sound:0,music:0})
   qa.act('mode0')
   qa.act('start')
   const g=qa.game
   g.begin(stage)
   Object.assign(g,{entry:0,timer:18.2,travel:690,nextWave:18.25})
   const ship=g.team[0]
   Object.assign(ship,{level:8,grace:200,weaponLock:true})
   let strikes=0,targets=0,shots=0,turn=0
   const times=[]
   for(let j=0;j<duration*60;j++){
     if(stage===1&&j%180===0){
       g.beams.push(g.uidFor({type:1,x:1.7,y:0,t:2.5,r:.84,angle:strikes%2?.32:-.32,total:2.5,life:.13}))
       strikes++
     }
     if(j%300===0){ship.weapon=(3+Math.floor(j/300))%4;g.gainOd(ship,150)}
     const stamp=await new Promise(requestAnimationFrame)
     if(j>=120)times.push(stamp)
     g.step(1/60,[{tx:Math.sin(j/55)*3,ty:Math.cos(j/70)*1.8}])
     qa.render({game:g,state:'play',stage,t:g.timer,dt:1/60,settings:qa.store})
     qa.hud(g,'play',1/60,g.timer)
     turn=Math.max(turn,Math.abs(qa.diagnostics().route.yaw))
     targets=Math.max(targets,g.actors.length)
     shots=Math.max(shots,g.shots.length)
   }
   const gaps=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b)
   return {geometries:qa.diagnostics().geometries,strikes,targets,shots,turn,fps:(1000*gaps.length/(times.at(-1)-times[0])).toFixed(2),p95:gaps[Math.floor(gaps.length*.95)].toFixed(1),p99:gaps[Math.floor(gaps.length*.99)].toFixed(1),stall100:gaps.filter(t=>t>100).length}
 },quality,duration,stage)
 console.log(width,stage+1,JSON.stringify(data))
 assert.ok(data.shots>0&&data.targets>0)
}
assert.deepEqual(err,[])
console.log('PASS')
}finally{await b.close()}
