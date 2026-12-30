// Interrupt active camera moves, visit all nine ships, resize in the middle
// of a move and make sure the browser keeps a single copy of the menu score.
import {launch} from './base.mjs'
import {root,server} from './site.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {b,p}=await launch()
const errors=[], logs=[]
p.on('pageerror',e=>errors.push(e.message))
try {
 await p.evaluateOnNewDocument(()=>{
   window.tunes=[]
   window.Audio=class extends Audio {constructor(...a){super(...a);if(a[0]?.includes('bgm-menu'))window.tunes.push(this)}}
 })
 await p.goto(root+'#qa')
 await p.waitForFunction(()=>window.qa?.state==='menu')
 await p.mouse.click(979,301)
 await p.waitForFunction(()=>tunes[0]?.currentTime>0)
 for(const [width,height] of [[1440,810],[390,844],[844,390],[1024,768]]) {
   await p.setViewport({width,height})
   const log=await p.evaluate(async()=>{
     const out={width:innerWidth, height:innerHeight,geometries:[],codes:[],actions:0,states:[]}
     const frame=()=>new Promise(r=>requestAnimationFrame(r))
     const tap=async id=>{
       const element=document.querySelector('[data-do="'+id+'"]')
       if(element)element.click()
       else if(id==='back')qa.act(id)
       else throw Error(qa.state+' missing '+id)
       await frame()
       await frame()
       const expected={back:'menu',skin:'menu',next:'menu',toSettings:'options'}[id]||id
       if(qa.state!==expected)throw Error(id+' expected '+expected+' got '+qa.state)
       if(!out.states.includes(qa.state))out.states.push(qa.state)
       out.actions++
       if(!qa.diagnostics().lens43.every(Number.isFinite))throw Error('invalid camera')
     }
     for(let pass=0;pass<3;pass++){
       for(let i=0;i<9;i++){
         const code=qa.store.code
         if(!out.codes.includes(code))out.codes.push(code)
         for(const id of [
           ['school','gallery','dispatch','gallery','back'],
           ['archive','back','guide','back'],
           ['options','access','keys','access','toSettings','back']
         ][i%3])await tap(id)
         await tap('skin')
         if(i%3===2)await tap('next')
       }
       out.geometries.push(qa.diagnostics().geometries)
     }
     Object.assign(out,{music:tunes.length,playing:!tunes[0].paused,clock:tunes[0].currentTime})
     return out
   })
   console.log(JSON.stringify(log))
   logs.push(log)
   assert.equal(log.codes.length,9)
   assert.equal(log.music,1)
   assert.ok(log.playing)
   assert.equal(log.geometries[1],log.geometries[2])
 }
 assert.deepEqual(errors,[])
 writeFileSync('docs/qa45/cycle.json',JSON.stringify(logs,null,2))
}finally{await b.close();server.close()}
