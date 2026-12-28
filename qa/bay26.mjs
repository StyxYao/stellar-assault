import {launch} from './base.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {b,p}=await launch(), errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
try{
 await p.setViewport({width:1440,height:810})
 await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
 await p.waitForFunction(()=>window.qa?.state==='menu')
 for(const code of [0,3,6,1,2,4,5,7,8]){
   await p.evaluate(c=>{qa.store.code=c;qa.store.quality=2},code)
   await new Promise(r=>setTimeout(r,365))
   await p.screenshot({path:'build/baytest'+code+'.jpg',quality:92})
 }
 await p.evaluate(()=>{qa.act('mode0');qa.store.cinema=false;qa.act('start')})
 await p.waitForFunction(()=>qa.game&&qa.state==='play')
 await p.evaluate(()=>{const g=qa.game;g.begin(3);g.timer=180;g.travel=4500;g.cross25=4.5})
 await p.waitForFunction(()=>qa.game.cross25<2.9)
 await p.screenshot({path:'build/arktest.jpg'})
 await p.evaluate(()=>{qa.freeze=true})
 for(const [width,height] of [[844,390],[390,844],[1440,810]]){
   await p.setViewport({width,height,isMobile:width<900,hasTouch:width<900})
   await p.waitForFunction(()=>window.qa)
   await p.evaluate(()=>{if(!qa.game){qa.store.cinema=false;qa.act("mode0");qa.act("start");qa.game.begin(3)} qa.game.timer=180;qa.game.travel=4500;qa.game.cross25=2.8;qa.freeze=false})
   await p.waitForSelector('#ui.letterbox')
   await p.evaluate(()=>{
     qa.freeze=true
     const g=qa.game
     g.cross25=2.6
     qa.render({game:g,state:'play',stage:3,t:180,dt:1/60,settings:qa.store})
     qa.hud(g,'play',1/60,180)
   })
   await p.screenshot({path:'build/ark-cross-'+width+'.jpg',quality:87})
   await p.evaluate(()=>{
     const g=qa.game
     qa.freeze=false
     g.cross25=0
     g.convoy={x:-4.5,y:0,z:16,hp:1,max:4,flash:.1}
     qa.render({game:g,state:'play',stage:3,t:180,dt:1/60,settings:qa.store})
     qa.hud(g,'play',1/60,180)
   })
   await p.waitForSelector('#ui:not(.letterbox)')
   await p.screenshot({path:'build/ark-engine-'+width+'.jpg',quality:87})
 }
 console.log(errors)
 assert.deepEqual(errors,[])
} finally {await b.close()}
