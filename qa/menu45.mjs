import puppeteer from 'puppeteer-core'
import assert from 'node:assert/strict'
import {root,server} from './site.mjs'
import fs from 'node:fs'
const wait=t=>new Promise(r=>setTimeout(r,t))
const reports=[]
try {
for(const allow of [false,true]){
 const b=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--autoplay-policy='+(allow?'no-user-gesture-required':'document-user-activation-required')]})
 try{
 const p=await b.newPage(), errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.evaluateOnNewDocument(()=>{
  window.tunes=[]
  window.Audio=class extends Audio {constructor(...a){super(...a);if(a[0]?.includes('bgm-menu'))window.tunes.push(this)}}
 })
 await p.setViewport({width:1440,height:810})
 await p.goto(root+'#qa')
 const read=()=>p.evaluate(()=>[tunes.length,tunes[0]?.paused,tunes[0]?.currentTime,document.body.classList.contains('audio-wait'),window.qa?.state])
 await wait(1700)
 const first=await read()
 console.log({first,allow,errors})
 assert.equal(first[0],1);assert.equal(first[1],!allow);assert.equal(first[3],!allow)
 if(allow)assert.ok(first[2]>0)
 await p.mouse.click(975,303)
 await wait(715)
 const second=await read()
 assert.ok(second[0]===1&&!second[1]&&second[2]>first[2]&&!second[3])
 reports.push({first,second,allow})
 if(!allow){
 for(const [width,height] of [[1440,810],[390,844],[844,390]]){
 await p.setViewport({width,height,isMobile:width<1000,hasTouch:width<1000})
 await wait(750)
 for(const id of ['menu','school','archive','guide','options']){
 if(id!=='menu')await p.click('[data-do="'+id+'"]')
 await wait(1120)
 const m=await p.evaluate(()=>{let el=document.querySelector('.panel')||document.body;return [qa.state,el.scrollWidth-el.clientWidth,el.clientHeight,document.querySelector('.sa-title img')?.naturalWidth]})
 console.log(width,id,m)
 assert.equal(m[0],id)
 if(id==='menu')assert.ok(m[3]>0)
 reports.push({width,id,m})
 await p.screenshot({path:'build/menu-'+width+'-'+id+'.jpg',quality:91})
 if(id!=='menu')await p.evaluate(()=>qa.act('back'))
 }
 }
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
fs.writeFileSync('docs/qa45/menu.json',JSON.stringify(reports,null,2))
}finally{server.close()}
