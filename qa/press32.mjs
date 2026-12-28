// Feed touch events through Chrome's input pipeline. Hold the left stick while
// the right hand rolls. Only the setup seeks; detection and scoring run live.
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const {b,p}=await launch()
const client=await p.createCDPSession(), errors=[]
const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
const point=(selector,id)=>p.$eval(selector,(btn,id)=>{
  const r=btn.getBoundingClientRect()
  return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),id}
},id)
p.on('pageerror',e=>errors.push(e.message))
try{
  for (const [width,height,code] of [[844,390,0],[390,844,3],[1024,768,6]]){
    await p.goto('about:blank')
    await p.setViewport({width,height,hasTouch:true,isMobile:true,deviceScaleFactor:1})
    await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
    await p.waitForFunction(()=>window.qa?.state==='menu')
    await p.evaluate(code=>{
      Object.assign(qa.store,{music:0,sound:0,code,cinema:false,quality:1})
      qa.freeze=true
      qa.act('mode0')
      qa.act('timing28')
      const g=qa.game
      for(let i=0;i<127;i++)g.step(1/60)
      window.paint=()=>{
        qa.render({game:g,state:'play',stage:g.stage,t:g.timer,code,dt:1/60,settings:qa.store})
        qa.hud(g,'play',1/60,g.timer)
      }
      paint()
    },code)
    const stick=await point('#stick',1), roll=await point('[data-do=roll]',2)
    await touch('Start',stick)
    await p.evaluate(()=>{qa.freeze=false})
    await p.waitForFunction(()=>document.querySelector('[data-do=roll]')?.dataset.evasion==='now',{timeout:5000})
    await touch('Start',stick,roll)
    await p.waitForFunction(()=>qa.game.lesson.samples.length>0,{timeout:3800})
    const out=await p.evaluate(()=>{
      qa.freeze=true
      const g=qa.game
      return [g.evades,g.lesson.samples[0],g.team[0].riposte,document.querySelector('#stick').classList.contains('engaged')]
    })
    console.log(width,code,out)
    await touch('End')
    assert(out[0]===1&&out[1].state==='perfect'&&out[2]>1&&out[3])
    const active=await p.evaluate(()=>{
      const g=qa.game
      const count=()=>Array.from(document.querySelectorAll('.optics32')).filter(e=>getComputedStyle(e).visibility==='visible').length
      paint()
      const live=count()
      qa.hud(g,'pause',0,g.timer)
      const pause=count()
      paint()
      const again=count()
      g.team[0].hp=0
      qa.hud(g,'play',0,g.timer)
      return [live,pause,again,count()]
    })
    assert.deepEqual(active,[1,0,1,0])
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
