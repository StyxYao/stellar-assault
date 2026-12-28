import { launch } from './base.mjs'
import { root,server } from './site.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const { b,p }=await launch(), errors=[], clips=[]
p.on('pageerror',e=>errors.push(String(e)))
p.on('console',m=>{if (m.type()==='error') errors.push(m.text().slice(0,150))})
p.on('request',r=>{if (/\/(inbound|safe|lost)26\.mp4/.test(r.url())) clips.push(r.url().split('/').pop())})
const timeout={timeout:9000}
const frames=n=>p.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},n)
const ids='video:is(#inbound26,#lost26,#safe26)'
try {
  for(const [w,h,url] of [[1440,810,pathToFileURL('release/Stellar-Assault-3D.html').href],[844,390,root],[390,844,root]]){
    const touch=w!==1440
    await p.setViewport({width:w,height:h,isMobile:touch,hasTouch:touch})
    clips.length=0
    await p.goto('about:blank')
    await p.goto(url+'#qa')
    await p.waitForFunction(()=>window.qa?.state==='menu')
    await p.evaluate(()=>{qa.store.calm=false; qa.act('school');qa.act('gallery')})
    assert.equal(clips.length,0)
    for(const [act,id,success] of [['watch6','inbound26',true],['watchLoss','lost26',false],['watch7','safe26',true]]){
      const sel='[data-do='+act+']'
      await p.waitForSelector(sel,{visible:true})
      await p.$eval(sel,e=>e.scrollIntoView({block:'center'}))
      if (touch) await p.tap(sel)
      else await p.click(sel)
      await p.waitForFunction(()=>qa.state==='movie' && qa.cut.t>.25,timeout)
      assert.equal(await p.evaluate(()=>qa.cut.success),success)
      if(w>h){
        await p.waitForFunction(id=>+document.getElementById(id)?.style.opacity>.9,timeout,id)
        await p.evaluate(()=>qa.act('hold'))
        await frames(3)
        const [paused,dur,sw,sh,sync]=await p.$eval('#'+id,v=>[v.paused,v.duration,v.videoWidth,v.videoHeight,Math.abs(v.currentTime-qa.cut.t)])
        assert.equal(paused,true)
        assert.deepEqual([dur,sw,sh],[act==='watch6'?4:3,1920,1080])
        assert.ok(sync<.31,sync)
        assert.equal(await p.$$eval(ids,all=>all.length),1)
        await p.screenshot({path:'build/'+id+'-'+w+'.jpg',quality:89})
        await p.evaluate(()=>qa.act('hold'))
        await p.waitForFunction(id=>!document.getElementById(id)?.paused,timeout,id)
        if (act === 'watchLoss') {
          await p.$eval('#'+id, v=>Object.defineProperty(v,'error',{value:{code:3}}))
          await frames(4)
          assert.equal(await p.$eval('#'+id,v=>v.style.opacity),'0')
          assert.equal(await p.evaluate(()=>qa.state),'movie')
        }
        await p.evaluate(d=>{qa.cut.t=d+.01},dur)
        await frames(3)
      }
      assert.equal(await p.$(ids),null)
      await p.evaluate(()=>qa.act('skip'))
      assert.equal(await p.evaluate(()=>qa.state),'gallery')
    }
    if(touch)assert.deepEqual([...new Set(clips)],w>h?['inbound26.mp4','lost26.mp4','safe26.mp4']:[])
    await p.evaluate(()=>{qa.store.calm=true;qa.act('watchLoss')})
    await p.waitForFunction(()=>qa.cut.t>.2,timeout)
    assert.equal(await p.$(ids),null)
    await p.evaluate(()=>qa.act('skip'))
    console.log('PASS',w,'branch, pause, resume, skip, reduced motion, lazy clips')
  }
  assert.deepEqual(errors,[])
}finally{await b.close(); server.close()}
