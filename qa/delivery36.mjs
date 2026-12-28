import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b,p }=await launch()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{ if(m.type()==='error') errors.push(m.text().slice(0,200)) })
try {
  for(const [file,prior,expected,migrated] of [
    ['build/Chat.html',null,1,false],
    ['build/Chrome.html',0,0,false],
    ['release/Stellar-Assault-3D.html',3,1,false],
    ['build/Chat.html',2,2,true]
  ]){
    const handle=await p.evaluateOnNewDocument((music,music36)=>{
      const k='stellar.flight.v2.1'
      if(music===null)localStorage.removeItem(k)
      else localStorage.setItem(k,JSON.stringify({music,music36,open:3,best:5012}))
    },prior,migrated)
    await p.goto(pathToFileURL(file).href+'#qa')
    await p.waitForFunction(()=>window.qa?.state==='menu')
    const result=await p.evaluate(()=>{
      const {music,music36,open,best}=qa.store
      qa.freeze=true
      Object.assign(qa.store,{cinema:false,sound:0,music:0})
      qa.act('mode0')
      qa.act('timing28')
      const g=qa.game
      Object.assign(g,{timer:92,entry:0})
      g.addWave()
      for(let j=0;j<12;j++){
        g.step(1/60,[{}])
        qa.render({game:g,state:'play',stage:0,code:0,t:g.timer,dt:1/60,settings:qa.store})
      }
      return {music,music36,open,best,time:g.timer}
    })
    assert.equal(result.music,expected)
    assert.ok(result.music36 && result.time>92)
    if(prior!==null)assert.deepEqual([result.open,result.best],[3,5012])
    assert.deepEqual(errors,[])
    console.log(file,prior,JSON.stringify(result))
    await p.removeScriptToEvaluateOnNewDocument(handle.identifier)
  }
} finally {await b.close()}
