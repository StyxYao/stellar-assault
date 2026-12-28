import { launch } from '../../qa/base.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const {b,p}=await launch(), errors=[]
p.on('pageerror',e=>errors.push(e.message))
try {
 await p.setOfflineMode(true)
 for(const [width,height] of [[1440,810],[844,390],[390,844]]) {
  const touch=width<1000
  await p.setViewport({width,height,hasTouch:touch,isMobile:touch})
  for(const [pass,expected] of [true,false,true].entries()){
   await p.goto('about:blank')
   await p.goto(pathToFileURL('build/offline-Play/Stellar-Assault-3D/release/Stellar-Assault-3D.html').href+'#qa')
   await p.waitForFunction(()=>window.qa?.state==='menu')
   const start=await p.evaluate(()=>{
    const {responseEnd,domInteractive,loadEventEnd}=performance.getEntriesByType('navigation')[0]
    return [qa.store.autoView,...[responseEnd,domInteractive,loadEventEnd,performance.now()].map(Math.round)]
   })
   console.log(width, JSON.stringify(start))
   assert.equal(start[0],expected)
   if(pass===2)break
   for (const id of ['options','autoView']) {
    const selector='[data-do="'+id+'"]'
    const el=await p.waitForSelector(selector,{visible:true,timeout:3000})
    await el.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}))
    if(touch)await el.tap()
    else await el.click()
   }
   await p.waitForFunction(v=>qa.store.autoView!==v,{timeout:2000},expected)
  }
 }
 assert.deepEqual(errors,[])
 console.log('PASS mouse + touch, offline toggle / reload / restore')
} finally {await b.close()}
