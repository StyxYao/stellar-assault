import { launch } from '../../qa/base.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const {b,p} = await launch()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
try {
  await p.setOfflineMode(true)
  await p.goto(pathToFileURL('docs/qa35/compare35.html').href)
  for(const width of [1280,390]){
    await p.setViewport({width,height:760})
    const count=await p.evaluate(async()=>{
      const buttons=document.querySelectorAll('nav button')
      for(const button of buttons){
        button.click()
        for(const img of document.images){
          await img.decode()
          if(img.naturalWidth!==1280 || img.naturalHeight!==720) throw Error('bad size')
        }
      }
      const track=document.querySelector('input')
      track.value='71'
      track.dispatchEvent(new Event('input'))
      if(!getComputedStyle(document.images[1]).clipPath.includes('71%'))throw Error('wrong split')
      return buttons.length
    })
    assert.equal(count,10)
    await p.click('button')
    const r=await p.$eval('figure',el=>{el.scrollIntoView({block:'center'}); return el.getBoundingClientRect().toJSON()})
    await p.mouse.click(r.x+r.width*.19,r.y+10)
    assert.ok(Math.abs(await p.$eval('input',el=>+el.value)-19)<=1)
    const total=await p.evaluate(()=>{
      if(document.documentElement.scrollWidth>innerWidth) throw Error('horizontal overflow')
      const [w,s,v]=document.querySelectorAll('select')
      let n=0
      for(let a=0;a<4;a++)for(let b=0;b<6;b++)for(let c=0;c<3;c++){
        w.selectedIndex=a;s.selectedIndex=b;v.selectedIndex=c
        v.dispatchEvent(new Event('change'))
        const rows=[...document.querySelectorAll('tbody tr')]
        if(rows.length!==9 || rows.some(r=>!(+r.cells[1].textContent>+r.cells[2].textContent))) throw Error('table')
        if(!a&&!b&&!c&&rows[2].cells[1].textContent!=='25.43')throw Error('wrong TTK')
        if(b)n+=rows.filter(r=>Number(r.cells[3].textContent)===0).length
      }
      return n
    })
    assert.equal(total,7)
    await p.click('#listen button:nth-child(4)')
    await p.waitForFunction(()=>document.querySelector('audio').currentTime>=5.68&&!document.querySelector('audio').paused,{timeout:3000})
    await p.evaluate(()=>document.querySelector('audio').pause())
    await p.$eval('section',el=>el.scrollIntoView())
    await p.screenshot({path:'build/duel'+width+'.jpg'})
    console.log('PASS',width,'10 pairs, slider, drag, audio and 72 filters')
  }
  assert.deepEqual(errors,[])
} finally {await b.close()}
