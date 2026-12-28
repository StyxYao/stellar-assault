import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const {b,p}=await launch()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
try {
  await p.setViewport({width:1280,height:720})
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
  await p.waitForFunction(()=>window.qa?.state==='menu')
  await p.evaluate(()=>{
    qa.freeze=true
    Object.assign(qa.store,{cinema:false,calm:false,quality:2})
    qa.act('mode0')
    qa.act('timing28')
    const empty=()=>{
      const el=document.createElement('canvas')
      el.width=1280;el.height=720
      return el.getContext('2d')
    }
    const d=empty()
    window.runOptics=(codes,step,calm=false,offset=0)=>{
      const stage=codes[0]===3?3:0, code=codes[0]
      qa.store.calm=calm
      const g=Object.assign(qa.game,new qa.game.constructor({codes,stage,cinema:false},qa.game.notify))
      g.nextWave=999;g.timer=66;g.travel=2800
      for(const a of g.team){
        Object.assign(a,{grace:0,x:offset*(a.slot?1:-1),fire:10})
        g.shoot({x:a.x,y:a.y,z:18},a.x,a.y,20)
      }
      for(let n=0;n<=step;n++)g.step(1/60,g.team.map(a=>({roll:n===43,x:n===43?(a.slot?1:-1):0})))
      qa.render({game:g,state:'play',stage,code,t:g.timer,dt:1/60,settings:qa.store})
      qa.hud(g,'play',1/60,g.timer)
      const pos=qa.coreProject31(g.team[0])
      d.fillStyle='black'
      d.fillRect(0,0,1280,720)
      d.save()
      d.translate(640-pos[0],360-pos[1])
      qa.expose32(d)
      d.restore()
      const pixels=d.getImageData(0,0,1280,720).data
      const get=(x,y)=> {
        const i=4*((y+360)*1280+640+x)
        return Array.from(pixels.slice(i,i+3))
      }
      let white=0,light=0,rail=0,blue=0,violet=0
      for(let y=-190;y<190;y++)for(let x=-380;x<380;x++){
        const i=((y+360)*1280+x+640)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2]
        if(r>243&&g>243&&b>243)white++
        if(b>90)light++
        if(Math.abs(y)<3&&b>90)rail++
        if(x<-70&&y<-30&&b-r>37)blue++
        if(x>138&&Math.abs(y)>4&&b-g>23&&r>g)violet++
      }
      const active=[...document.querySelectorAll('.optics32')].filter(el=>getComputedStyle(el).visibility==='visible')
      const layers=active.map(el=>{
        const r=el.getBoundingClientRect()
        const [x,y]=qa.coreProject31(g.team[+el.dataset.pilot])
        return [getComputedStyle(el).mixBlendMode,getComputedStyle(el).pointerEvents,
        Math.hypot(r.x+r.width/2-x,r.y+r.height/2-y)]
      })
      return {white,light,rail,blue,violet,layers,evades:g.evades,centre:get(0,0),image:step===22&&codes.length===1&&!calm?d.canvas.toDataURL('image/png'):null}
    }
  })
  let lit
  for(const [name,codes,frame,calm,offset,count] of [
    ['quiet',[0],12,false,0,0],['peak',[0],22,false,0,1],['focus',[0],33,false,0,1],
    ['bank',[3],40,false,0,1],['spark',[6],45,false,0,1],['release',[0],81,false,0,0],
    ['reduced',[0],22,true,0,1],['close',[0,6],22,false,.12,2],['split',[3,6],22,false,3.1,2]]){
    const {image,...v}=await p.evaluate((...args)=>runOptics(...args),codes,frame,calm,offset)
    console.log(name,JSON.stringify(v))
    assert.equal(v.layers.length,count)
    for(const [mix,hit,delta] of v.layers)assert(mix==='screen'&&hit==='none'&&delta<1)
    if(count===0)assert.equal(v.light,0)
    if(name==='peak'){
      assert(v.white>400&&v.white<8000&&v.rail>370&&v.blue>20&&v.violet>15)
      lit=v.light
      fs.writeFileSync('build/optics32.png',Buffer.from(image.split(',')[1],'base64'))
    }
    if(name==='focus')assert(v.light<lit)
    if(calm)assert(v.light<lit*.48)
    if(name==='spark')assert.equal(v.evades,1)
    if(count)await p.screenshot({path:'build/optics32-'+name+'.jpg',quality:95})
  }
  await p.evaluate(()=>qa.hud(null,'menu',0,0))
  assert.equal(await p.$$eval('.optics32',els=>els.filter(el=>getComputedStyle(el).visibility!=='hidden').length),0)
  assert.deepEqual(errors,[])
}finally{await b.close()}
