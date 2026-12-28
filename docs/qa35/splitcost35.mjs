import {launch} from '../../qa/base.mjs'
import {build} from 'esbuild'
const {b,p}=await launch()
try {
 const result=await build({stdin:{contents:`
 export {escapement35} from './src/gear35.js'
 export {prepareDetonation} from './src/detonation.js'
 export {foley} from './src/foley.js'
 export {energyBank33} from './src/energy33.js'
 export {atmosphereBank} from './src/tides.js'
 export {prepareRoom32} from './src/plume32.js'
 `,resolveDir:process.cwd()},bundle:true,write:false,globalName:'fx',format:'iife'})
 await p.setOfflineMode(true)
 for (const rate of [48000,44100,48000]){
  await p.goto('about:blank')
  await p.addScriptTag({content:result.outputFiles[0].text})
  const data=await p.evaluate(rate=>{
   const ctx=new OfflineAudioContext(2,rate,rate),clips={},out={}
   for(const fn of ['escapement35','prepareDetonation','foley','energyBank33','atmosphereBank','prepareRoom32']){
    const arg=fn==='prepareRoom32'?ctx.createGain():clips
    const start=performance.now()
    fx[fn](ctx,arg)
    out[fn]=Math.round(performance.now()-start)
   }
   return out
  },rate)
  console.log(rate,JSON.stringify(data))
 }
}finally{await b.close()}
