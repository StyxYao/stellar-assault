import {launch} from './base.mjs'
import {pathToFileURL} from 'node:url'
const {b,p}=await launch()
try{
 await p.setViewport({width:1280,height:720})
 await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
 await p.evaluate(async()=>{await document.fonts.ready;qa.freeze=true;qa.store.quality=2;document.querySelector('#ui').style.display='none'})
 for(let code=0;code<9;code++){
  await p.evaluate(code=>qa.render({state:'menu',game:null,code,t:3.7,dt:1/30,settings:qa.store,stage:0}),code)
  await p.screenshot({path:'qa/jet'+code+'.jpg',type:'jpeg',quality:87,clip:{x:516,y:0,width:764,height:553}})
 }
}finally{await b.close()}
