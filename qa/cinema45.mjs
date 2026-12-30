import assert from 'node:assert/strict'
import {launch} from './base.mjs'
import {root,server} from './site.mjs'
const {b,p}=await launch()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const click=id=>p.click('[data-do="'+id+'"]')
const wait=(i,t)=>p.waitForFunction((i,t)=>qa.album25?.index===i && qa.album25.elapsed>t,{timeout:12000},i,t)
const pause=()=>p.keyboard.press('p')
const hold=ms=>new Promise(r=>setTimeout(r,ms))
try{
 await p.goto(root+'#qa')
 await p.waitForFunction(()=>window.qa?.state==='menu')
 await click('school');await click('gallery')
 const before=await p.evaluate(()=>JSON.stringify(qa.store))
 await click('dispatch')
 await hold(970)
 await p.screenshot({path:'build/dispatch45.jpg'})
 for(const [i,t] of [[0,2.4],[1,3.35],[2,5],[3,3.5],[4,4.7]]){
  await click('field45-'+i)
  await wait(i,t)
  await pause()
  const time=await p.evaluate(()=>qa.album25.elapsed)
  await hold(190)
  assert.equal(await p.evaluate(()=>qa.album25.elapsed),time)
  await p.screenshot({path:'build/field45-'+i+'.jpg'})
  await p.keyboard.press('r');await wait(i,.08)
  assert.ok(await p.evaluate(()=>qa.album25.elapsed<1))
  if(i<4){
   await p.keyboard.press('ArrowRight');await wait(i+1,.1)
   await click('albumPrev');await wait(i,.1)
  }
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(()=>qa.state),'dispatch')
  assert.equal(await p.evaluate(()=>JSON.stringify(qa.store)),before)
  console.log('PASS bookmarks, restart, navigation, pause, save',i)
 }
 await click('gallery')
 assert.equal(await p.evaluate(()=>qa.state),'gallery')
 await p.setViewport({width:390,height:844,hasTouch:true,isMobile:true})
 await p.waitForFunction(()=>window.qa?.state==='menu')
 for(const id of ['school','gallery','dispatch','field45-3'])await click(id)
 await wait(3,3.1)
 await click('albumHold')
 await p.screenshot({path:'build/field45-phone.jpg'})
 await click('albumExit')
 assert.equal(await p.evaluate(()=>qa.state),'dispatch')
 assert.deepEqual(errors,[])
 console.log('PASS phone and desktop')
}finally{server.close();await b.close()}
