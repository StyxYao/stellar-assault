import {launch} from '../qa/base.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {b,p,go}=await launch(),errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network request')})
try{
 await p.setOfflineMode(true)
 await p.setViewport({width:1440,height:810})
 fs.mkdirSync('build/brand',{recursive:true})
 await go(process.argv.includes('--trial')?'build/brand/Logo-Preview.html':'release/Stellar-Assault-3D.html')
 await p.waitForSelector('.sa-title img')
 await new Promise(r=>setTimeout(r,1350))
 for(const [w,h] of [[1440,810],[390,844],[844,390],[1024,768],[768,1024],[1920,1080],[568,320],[2560,1080]]){
  await p.setViewport({width:w,height:h})
  await new Promise(r=>setTimeout(r,450))
  const info=await p.evaluate(async()=>{
   await document.querySelector('.sa-title img').decode()
   return ['.sa-title img','.top','.tabs','.launch','.ship'].map(k=>{const r=document.querySelector(k)?.getBoundingClientRect();return r?[r.x,r.y,r.right,r.bottom].map(Math.round):null})
  })
  const [logo,bar,tabs,start]=info
  assert.ok(logo[0]>=0 && logo[2]<=w && logo[3]<tabs[1] && start[3]<=h)
  assert.ok(logo[1]>=bar[3] || logo[2]<bar[0])
  console.log(w,JSON.stringify(info))
  await p.screenshot({path:'build/brand/menu-'+w+'.jpg',quality:94})
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
