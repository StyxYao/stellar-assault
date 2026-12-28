import {serve} from '../lan.mjs'
import {launch} from './base.mjs'
import assert from 'node:assert/strict'

// Exercise the campaign outcome, not the gallery override. Advance empty
// stretches in fixed steps and leave both browsers live at each handoff.
const s=await serve(true)
const {b,p}=await launch(), {b:b2,p:g}=await launch()
const errors=[], timeout={timeout:8000}
try {
  for (const tab of [p,g]) tab.on('pageerror',e=>errors.push(e.message))
  await g.setViewport({width:844,height:390,isMobile:true,hasTouch:true})
  for(const save of [false,true]) {
    await Promise.all([p.goto('about:blank'),g.goto('about:blank')])
    await Promise.all([p.goto(s.host+'#qa'),g.goto(s.wing+'#qa')])
    await p.waitForFunction(()=>document.querySelector('.network')?.textContent.includes('已连接'),timeout)
    await p.evaluate(()=>{qa.store.cinema=true;qa.store.calm=false})
    await g.evaluate(()=>{qa.store.calm=false;window.results=[];qa.record=(k,o)=>{if(k==='intercept')results.push(o.hp)}})
    await p.click('[data-do=start]')
    await g.waitForFunction(()=>qa.cut?.i===0,timeout)
    await p.click('[data-do=skip]')
    await g.waitForFunction(()=>qa.state==='play',timeout)
    await p.evaluate(()=>{
      const f=qa.game
      f.begin(3)
      Object.assign(f,{timer:19,wave:3,nextWave:1e5})
      f.addWave()
      f.actors=f.actors.filter(a=>a.hunter)
      f.convoy.hp=1
      for(const ship of f.team) Object.assign(ship,{fire:100,grace:100})
      for(let i=0;i<600 && f.actors[0].z>56;i++) f.step(1/60)
    })
    await g.waitForFunction(()=>qa.game?.stage===3 && qa.game.actors.some(a=>a.hunter && a.z<61),timeout)
    await p.evaluate(save=>{
      const f=qa.game
      if(save)f.hit(f.actors.find(a=>a.hunter),1e5)
      for(let i=0;i<620 && f.convoy && f.actors.some(a=>a.hunter && a.hp>0);i++)f.step(1/60)
    },save)
    await g.waitForFunction(save=>save ? qa.game?.convoy?.hp===1 && !qa.game.actors.some(a=>a.hunter && a.hp>0) : qa.game?.task.failed && results.length,timeout,save)
    assert.deepEqual(await g.evaluate(()=>results),save?[]:[0])
    await p.evaluate(()=>{
      const f=qa.game
      f.spawnBoss()
      f.entry=0
      f.boss.z=40
      f.hit(f.boss,1e6)
      for(let i=0;i<145 && f.phase==='exit';i++) f.step(1/60)
    })
    for(const tab of [p,g]) {
      await tab.waitForFunction(()=>qa.cut?.i===7,timeout)
      assert.equal(await tab.evaluate(()=>qa.cut.success),save)
      await tab.waitForFunction(save=>+document.getElementById(save?'safe26':'lost26')?.style.opacity>.5,timeout,save)
    }
    await p.keyboard.press('KeyP')
    await g.waitForFunction(()=>qa.cut?.paused,timeout)
    await p.click('[data-do=skip]')
    await g.waitForFunction(()=>!qa.cut && !document.querySelector('video:is(#safe26,#lost26)'),timeout)
    console.log('PASS host / guest convoy',save?'rescued':'lost')
  }
  assert.deepEqual(errors,[])
} finally {
  await Promise.all([b.close(),b2.close()])
  s.close()
}
