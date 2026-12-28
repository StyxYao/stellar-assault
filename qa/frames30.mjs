import {launch} from './base.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
const [tag='after',w='1280',h='720',q='2']=process.argv.slice(2)
const dir='build/'+tag
mkdirSync(dir,{recursive:true})
const {b,p}=await launch(),errors=[]
try{
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-1200))})
 await p.setViewport({width:+w,height:+h})
 await p.evaluateOnNewDocument(()=>{let n=30917;Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)})
 await p.goto(pathToFileURL(tag==='before'?'build/before.html':'release/Stellar-Assault-3D.html').href+'#qa')
 await p.waitForFunction(()=>window.qa?.state==='menu')
 await p.evaluate(async quality=>{
   qa.freeze=true
   Object.assign(qa.store,{quality,calm:false,cinema:false,view:0,sound:0,music:0})
   await document.fonts.ready
 },+q)
 for(const name of ['menu','coast0','coast1','coast2','coast3','coast4','boss0','boss1','boss2','boss3','boss4','final']){
   await p.evaluate(async name=>{
    const stage=Number(name.slice(-1))||0
    let game=null,code=0
    if(name==='coast0'){qa.act('mode0');qa.act('timing28')}
    if(name==='final'){qa.act('home');qa.act('fused28');game=qa.game;game.boss.cycle=1}
    else if(name!=='menu'){
      code=[0,3,6,2,5][stage]
      game=Object.assign(qa.game,new qa.game.constructor({stage,codes:[code],cinema:false},qa.game.notify))
      Object.assign(game,{timer:77,travel:2830,nextWave:999})
      if(name.startsWith('boss')){
        game.spawnBoss()
        const z=game.boss
        Object.assign(z,{z:37,t:20,deployed:true,guard:0})
        game.hit(z,z.max*.51)
        game.shift25=0
      }
    }
    if(game) {
      Object.assign(game.team[0],{level:5,grace:0,weapon:stage%4,weaponLock:true})
      for(let i=0;i<155;i++)game.step(1/60,[{tx:1.25,ty:-1}])
    }
    const state=game?'play':'menu'
    const draw=()=>{qa.render({game,stage:game?.stage||0,code,state,settings:qa.store,t:game?.timer||4,dt:1/60});if(game)qa.hud(game,state,1/60,game.timer)}
    draw()
    await document.querySelector('#sky').decode()
    for(let j=0;j<13;j++)draw()
   },name)
   await p.screenshot({path:dir+'/'+name+'.jpg',quality:95})
   if(errors.length)throw Error(errors.join('\n').slice(0,1600))
 }
 console.log(tag,'12 visual checks',w,h,q)
}finally{await b.close()}
