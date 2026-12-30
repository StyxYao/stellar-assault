import {pathToFileURL} from 'node:url'
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const {b,p}=await launch()
try{
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href+'#qa')
  await p.waitForFunction(()=>!!window.qa?.samples)
  const result=await p.evaluate(async()=>{
    const r=48000,ctx=new OfflineAudioContext(2,10*r,r)
    await qa.samples(ctx)
    const events=['seal','strike','reverse']
    for(const [index,kind] of events.entries())qa.synth(ctx,'fold43',{kind,x:5,index:3},2,.1+index*3.3)
    const buf=await ctx.startRendering(),waves=[buf.getChannelData(0),buf.getChannelData(1)]
    const levels=events.map((kind,i)=>waves.map(x=>x.subarray(Math.floor(i*3.3*r),Math.floor((i+1)*3.3*r)).reduce((m,s)=>Math.max(m,Math.abs(s)),0)))
    window.stereo44=new Int16Array(buf.length*2)
    for(let i=0;i<buf.length;i++)for(let c=0;c<2;c++)stereo44[i*2+c]=Math.round(waves[c][i]*32767)
    return levels
  })
  console.log('fold43 stereo peaks',result)
  assert.ok(result.flat().every(x=>x>.002&&x<1))
  const data=[]
  for(let i=0;i<1920000;i+=48000)data.push(Buffer.from(await p.evaluate(i=>btoa(String.fromCharCode(...new Uint8Array(stereo44.buffer,i,48000))),i),'base64'))
  writeFileSync('build/foley44.s16',Buffer.concat(data))
}finally{await b.close()}
