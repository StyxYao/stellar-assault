import {launch} from './base.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {b,p}=await launch()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('requestfailed',r=>{if(!r.url().endsWith('effects.mp3'))errors.push(r.url())})
try{
 const href=pathToFileURL(process.argv[2]||'docs/qa43/index.html').href
 await p.goto(href)
 for(const width of [1280,390]){
  await p.setViewport({width,height:844})
  const audit=await p.evaluate(async()=>{
   const images=[...document.images]
   await Promise.all(images.map(e=>{e.loading='eager';return e.decode()}))
   return [document.documentElement.scrollWidth,images.filter(i=>i.naturalWidth>300).length,document.querySelectorAll('button').length]
  })
  assert.deepEqual(audit,[width,30,10])
 }
 await p.waitForFunction(()=>document.querySelector('audio').duration>=42)
 for(const t of [0,15.6,36.6]){
  await p.click('button[data-t="'+t+'"]')
  await p.waitForFunction(t=>{
    const a=document.querySelector('audio')
    return !a.paused&&a.currentTime>t&&a.currentTime<t+1
  },{},t)
 }
 assert.deepEqual(errors,[])
 console.log('PASS 30 decoded frames, 2 viewports, 10 chapter controls, play and seek')
}finally{await b.close()}
