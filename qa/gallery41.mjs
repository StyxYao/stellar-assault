import {launch} from './base.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {b,p}=await launch()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
try{
 await p.goto(pathToFileURL((process.argv[2]||'docs/qa41')+'/index.html').href)
 for(const button of ['wide','narrow']){
  await p.click('#'+button)
  await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  assert.equal(await p.evaluate(()=>document.images.length),22)
 }
 await p.click('#sound + p + section label')
 await p.evaluate(async()=>{
  for(const a of document.querySelectorAll('audio')){
   a.muted=true;await a.play();a.pause()
   if(!(a.duration>.1))throw Error('audio unreadable')
  }
 })
 assert.equal(await p.evaluate(()=>document.querySelectorAll('audio').length),8)
 assert.deepEqual(errors,[])
 console.log('PASS 40 chapter frames, 2 comparison plates, 8 audio samples')
} finally {await b.close()}
