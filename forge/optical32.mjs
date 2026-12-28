// Export the live compositor at 60 Hz for a camera-facing, additive UE SubUV.
// 32 cells per state. Frame zero of the second row group is the successful roll.
import { launch } from '../qa/base.mjs'
import { build } from 'esbuild'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const script=await build({stdin:{contents:"export * from './src/optical32.js';export {starFrame} from './src/star31.js'",resolveDir:process.cwd()},bundle:true,write:false,format:'iife',globalName:'light'})
const {b,p}=await launch()
try {
  await p.setViewport({width:1280,height:720,deviceScaleFactor:2})
  await p.setContent('<canvas id="hud"></canvas>')
  await p.addScriptTag({content:script.outputFiles[0].text})
  const {url,energy}=await p.evaluate(()=>{
    const out=document.createElement('canvas')
    out.width=4096;out.height=2048
    const c=out.getContext('2d',{alpha:false,willReadFrequently:true})
    c.imageSmoothingQuality='high'
    c.fillStyle='#000';c.fillRect(0,0,out.width,out.height)
    const energy=[]
    for(let k=0;k<64;k++){
      const i=k%32,success=k>=32, contact=(30-i)/60
      const signal=success?{state:'perfect'}:{warning:contact>0,state:contact<.26?'now':'track',threat:{contact}}
      const f=light.starFrame(signal,{perfect:success?.52-i/60:0},false)
      light.clearOptics32()
      if(f) light.illuminate32(640,360,1,0,f,false,false)
      const x=(k%8)*512+256,y=Math.floor(k/8)*256+128
      c.save();c.beginPath();c.rect(x-254,y-126,508,252);c.clip()
      c.translate(x,y);c.scale(.78,.78);c.translate(-640,-360)
      light.expose32(c)
      c.restore()
      const pix=c.getImageData(x-256,y-128,512,256).data
      let power=0
      for(let n=0;n<pix.length;n+=4)power+=pix[n]+pix[n+1]+pix[n+2]
      energy.push(power)
    }
    return {url:out.toDataURL('image/png'),energy}
  })
  assert(energy[2]>energy[12]&&energy[30]===0&&energy[31]===0&&energy[32]>energy[48]&&energy[63]===0)
  writeFileSync('unreal/DockAssets/T_Optical32.png',Buffer.from(url.split(',')[1],'base64'))
  console.log('PASS 64 frames, ignition, gate, release, quiet',energy.filter((_,i)=>i%4===0))
}finally {await b.close()}
