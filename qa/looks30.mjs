import {launch} from './base.mjs'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const {b,p}=await launch()
try{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-600))})
 await p.setViewport({width:1280,height:720})
 await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
 await p.waitForFunction(()=>window.qa?.state==='menu')
 await p.evaluate(async()=>{
  qa.freeze=true
  Object.assign(qa.store,{quality:2,calm:false,cinema:true,view:0,sound:0,music:0})
  await document.fonts.ready
  qa.act('mode0')
  qa.act('timing28')
  document.querySelector('#ui').classList.add('letterbox')
 })
 mkdirSync('build/looks',{recursive:true})
 for(let stage=0;stage<5;stage++)for(const [shot,entry,shift25] of [['a',3.1,0],['b',0,1.45],['c',0,.87]]){
  await p.evaluate(async(stage,entry,shift25)=>{
   const g=Object.assign(qa.game,new qa.game.constructor({stage,codes:[0],cinema:true},qa.game.notify))
   Object.assign(g,{timer:360,travel:11500,nextWave:999})
   g.spawnBoss()
   g.entry=entry
   if(shift25){
    Object.assign(g.boss,{z:37,t:18,deployed:true,guard:0})
    g.hit(g.boss,g.boss.max*.53)
    g.shift25=shift25
   }
   const draw=()=>qa.render({game:g,stage,code:0,state:'play',t:360,dt:1/60,settings:qa.store})
   draw()
   await document.querySelector('#sky').decode()
   for(let j=0;j<14;j++)draw()
   qa.hud(g,'play',1/60,360)
  },stage,entry,shift25)
  await p.screenshot({path:'build/looks/'+stage+shot+'.jpg',quality:95})
  assert.deepEqual(errors,[])
 }
 console.log('15 intro and transition shots compiled')
}finally{await b.close()}
