import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const { b,p } = await launch()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const path=pathToFileURL(process.argv[2] || 'release/Stellar-Assault-3D.html').href+'#qa'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
try {
  for (const [width,height,mobile,duo] of [[1440,810,false,true],[812,375,true,false],[390,844,true,true],[1024,768,true,true]]) {
    await p.setViewport({width,height,isMobile:mobile,hasTouch:mobile})
    await p.goto('about:blank')
    await p.goto(path)
    await p.evaluate(two=>{
      qa.store.cinema=false
      qa.act('mode1')
      if (two) qa.act('team')
      qa.act('start')
      qa.game.entry=0
      for(const pilot of qa.game.team)pilot.grace=999
      window.pressed=false
      Object.defineProperty(navigator,'getGamepads',{value:()=>[{axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===12&&window.pressed}))}]})
    },duo)
    await p.waitForSelector('#module0[data-box]',{visible:true,timeout:5000})
    const slot=duo?1:0
    const toggle=async i=>mobile ? p.tap('#module'+i) : p.keyboard.press(i?'Semicolon':'KeyX')
    await toggle(slot)
    await p.waitForFunction(i=>qa.game.team[i].weaponLock,{timeout:3500},slot)
    if(duo) assert.equal(await p.evaluate(()=>!!qa.game.team[0].weaponLock),false)
    await p.evaluate(i=>{
      const g=qa.game,p=g.team[i]
      p.level=6
      g.drop('laser',p.x,p.y,p.z+.3,i)
      g.drop('power',p.x,p.y,p.z+.3,i)
    },slot)
    await p.waitForFunction(i=>qa.game.team[i].level===7,{timeout:3000},slot)
    assert.equal(await p.evaluate(i=>qa.game.team[i].weapon,slot),0)
    await toggle(slot)
    await p.waitForFunction(i=>!qa.game.team[i].weaponLock,{timeout:3000},slot)
    await p.evaluate(i=>{const g=qa.game,p=g.team[i];g.drop('missile',p.x,p.y,p.z+.25,i)},slot)
    await p.waitForFunction(i=>qa.game.team[i].weapon===3,{timeout:3000},slot)
    assert.equal(await p.evaluate(i=>qa.game.team[i].level,slot),7)
    await p.evaluate(()=>window.pressed=true)
    await p.waitForFunction(()=>qa.game.team[0].weaponLock,{timeout:3000})
    await wait(220)
    assert.equal(await p.evaluate(()=>qa.game.team[0].weaponLock),true)
    await p.evaluate(()=>window.pressed=false)
    await wait(550)
    await p.screenshot({path:'build/lock'+width+'.jpg'})
    console.log('PASS',width,height,duo)
  }
  assert.deepEqual(errors,[])
} finally {await b.close()}
