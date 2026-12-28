import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { root,server } from './site.mjs'
const {b,p}=await launch()
const errors=[]
let requests=0
p.on('request',r=>{if(r.url().endsWith('/rollcall23.mp4'))requests++})
p.on('pageerror',e=>errors.push(e.message))
try {
  const video='dialog[open] video'
  for(const [url,width,height,touch] of [[pathToFileURL('release/Stellar-Assault-3D.html').href,1440,810,false],[root,812,375,true],[root,390,844,true]]) {
    await p.setViewport({width,height,hasTouch:touch,isMobile:touch})
    requests=0
    await p.goto(url+'#qa')
    await p.evaluate(mute=>{if(mute)qa.store.music=0;qa.act('gallery')},touch)
    const btn='[data-do=sortie23]'
    await p.waitForSelector(btn,{visible:true})
    assert.equal(requests,0)
    await p.waitForFunction(()=>document.querySelector('.orbitCover img')?.naturalWidth>0)
    await p.screenshot({path:'build/rollcall-theater'+width+'.jpg',quality:82})
    const press=sel=>touch?p.tap(sel):p.click(sel)
    await press(btn)
    await p.waitForFunction(()=>document.querySelector('dialog video')?.currentTime>.05,{timeout:8500})
    const info=await p.$eval(video,v=>[v.videoWidth,v.videoHeight,v.duration,v.muted,v.parentElement.scrollHeight<=innerHeight+2])
    console.log(width,info,requests)
    assert.deepEqual(info.slice(0,2),[1920,1080])
    assert.ok(Math.abs(info[2]-7)<0.05 && info[4])
    if (touch) assert.ok(info[3])
    if (touch) await press('dialog button')
    else await p.keyboard.press('Escape')
    await p.waitForSelector('dialog',{hidden:true,timeout:3000})
    await press(btn)
    await p.waitForFunction(()=>document.querySelector('dialog video')?.currentTime>.05)
    await p.$eval(video,v=>{v.currentTime=v.duration-0.2})
    await p.waitForSelector('dialog',{hidden:true,timeout:5000})
    assert.equal(await p.evaluate(()=>qa.state),'gallery')
    await p.evaluate(()=>qa.act('watch0'))
    await p.waitForSelector('[data-do=hold]',{timeout:3000})
  }
  assert.deepEqual(errors,[])
  console.log('PASS offline, web, touch, muted, return, seek, campaign replay')
} finally {await b.close();server.close()}
