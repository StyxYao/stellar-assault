import {launch} from './base.mjs'
import assert from 'node:assert/strict'
const {b,p,go}=await launch(), errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push(r.url())})
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('not offline')})
try{
 await p.setOfflineMode(true)
 await go('docs/qa45/index.html')
 await p.waitForSelector('aside button')
 await p.click('#rate button:nth-child(2)')
 for(let i=1;i<=6;i++){
   await p.click('aside button:nth-child('+i+')')
   await p.waitForFunction(()=>{const v=document.querySelector('video');return !v.paused&&v.currentTime>.05&&v.readyState>=2},{timeout:4000})
   const result=await p.evaluate(()=>{const v=document.querySelector('video');return [v.duration,v.videoWidth,v.playbackRate]})
   console.log(i,...result)
   assert.equal(result[1],1280)
   assert.equal(result[2],.5)
   if(i===2||i===5){
     await p.click('#zoom')
     assert.equal(await p.evaluate(()=>document.querySelector('#frame').classList.contains('inspect')),true)
     assert.ok(Math.abs(await p.evaluate(()=>document.querySelector('video').currentTime)-(i===2?1.8:5.5))<.1)
     await p.waitForFunction(()=>!document.querySelector('video').seeking)
     assert.equal(await p.evaluate(()=>document.querySelector('video').paused),true)
     await p.screenshot({path:'build/zoom-'+i+'.jpg'})
     await p.click('#transport button:nth-child(2)')
     await p.waitForFunction(()=>document.querySelector('video').currentTime<.5&&!document.querySelector('video').paused)
     await p.click('#zoom')
   }
 }
 await p.click('#compare')
 const sample=()=>p.evaluate(async()=>{const im=document.getElementById('still');await im.decode();return im.getAttribute('src')})
 assert.equal(await sample(),'scenes/hit-190.jpg')
 await p.click('#zoom')
 await p.keyboard.press('ArrowRight')
 assert.equal(await sample(),'scenes/hit-191.jpg')
 for(let i=1;i<=10;i++){
   await p.click('#strip button:nth-child('+i+')')
   await sample()
 }
 await p.keyboard.press('ArrowLeft')
 for(const [width,height] of [[1440,810],[390,844],[844,390],[320,568],[768,1024]]){
   await p.setViewport({width,height})
   const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
   assert.equal(overflow,0,width+' overflow '+overflow)
   await p.screenshot({path:'build/review-'+width+'.jpg',fullPage:true})
 }
 assert.deepEqual(errors,[])
 console.log('PASS offline playback, frame step, speed and 5 layouts')
}finally{await b.close()}
