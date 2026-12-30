// Render vector delivery files at target sizes with Chromium's built-in SVG rasterizer.
import {launch} from '../qa/base.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const BASE='brand/export/',OUT='build/brand/',src=(style,key)=>BASE+style+'/'+key+'.svg',s=(file)=>fs.readFileSync(file).toString('base64'),uri=(style,key)=>'data:image/svg+xml;base64,'+s(src(style,key))
fs.mkdirSync(OUT,{recursive:true})
const {b,p}=await launch()
const page=async(w,h,markup,css='',scale=1)=>{
 await p.setViewport({width:w,height:h,deviceScaleFactor:scale})
 await p.setContent('<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden}body{position:relative;color:white;font-family:"PingFang SC",system-ui}img{display:block}'+css+'</style>'+markup)
 await p.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));await document.fonts.ready})
}
const shot=(file,options={})=>p.screenshot({path:file,...options})
async function render(style,id,width,dest) {
 const body=fs.readFileSync(src(style,id),'utf8')
 const [,w,h]=body.match(/width="(\d+)" height="(\d+)"/).map(Number)
 const height=Math.ceil(width*h/w)
 await page(width,height,'<img width="'+width+'" src="'+uri(style,id)+'"/>')
 const png=await shot(dest,{omitBackground:true})
 assert.equal(png[25],6,'RGBA required')
}
const cover=(k)=>'url(data:image/jpeg;base64,'+s('build/site/'+k+'.jpg')+')'
const plate=(variant='poster')=>'<img class="title" src="'+uri('prism',variant)+'">'
const space='body{background:#010710}body:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#01050b66,#03112533 62%,#05112511),'+cover('0')+' center 16vh/cover no-repeat;mask-image:linear-gradient(transparent 16%,#000 48%)}body:after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,#2283c129,transparent 61%),linear-gradient(0deg,#01060e88,transparent 13%);pointer-events:none}.title{position:absolute;left:50%;transform:translate(-50%,-50%);z-index:1;filter:drop-shadow(0 4px 8px #031223) drop-shadow(0 0 46px #188eff40)}'
try{
 if(!process.argv.includes('--quick')){
  for(const style of ['prism','white','light','black','flat']){
   const dir=BASE+'png/'+style
   fs.mkdirSync(dir,{recursive:true})
   for(const file of fs.readdirSync(BASE+style).filter(n=>n.endsWith('.svg'))){
    const id=file.slice(0,-4)
    await render(style,id,id==='symbol'?1536:id==='micro'?256:id==='poster'?2560:3200,dir+'/'+id+'.png')
   }
   console.log('transparent PNG',style)
  }
  fs.mkdirSync(BASE+'icons',{recursive:true})
  for(const w of [16,32,48,64,128,180,192,256,512,1024]){
   await render(w<64?'flat':'prism',w<=64?'micro':'symbol',w,BASE+'icons/'+w+'.png')
  }
  for(const w of [180,192,512,1024]){
   await page(w,w,plate('symbol'),'body{display:grid;place-items:center;background:radial-gradient(ellipse at 50% 36%,#123761,#020815 78%)}.title{width:78%}')
   await shot(BASE+'icons/tile-'+w+'.png')
  }
 }
 for(const [locale,id] of [['CN-EN','poster'],['EN','en'],['ZH','zh']]){
  const tall=id==='poster'
  await page(1920,1080,plate(id),space+'.title{width:'+(tall?37:62)+'%;top:'+(tall?37:41)+'%}',process.argv.includes('--quick')?1:2)
  await shot(OUT+'Title-'+locale+'.jpg',{quality:96})
  await page(960,540,plate(id),space+'.title{width:'+(tall?37:62)+'%;top:'+(tall?37:41)+'%}')
  await shot(OUT+'test-'+locale+'.jpg',{quality:90})
 }
 const hero='<section>'+plate('bilingual')+'</section>'
 const names=[['zh','prism','中文'],['en','prism','ENGLISH']]
 const locks='<aside>'+names.map(([k,st,n])=>'<div><img src="'+uri(st,k)+'"></div>').join('')+'</aside>'
 const strip='<footer>'+['prism','light','white','black'].map((st,i)=>'<div style="background:'+['#102745','#f3f9ff','#030914','#74eaff'][i]+'"><img src="'+uri(st,'symbol')+'"></div>').join('')+'</footer>'
 const board='body{background:#07101d}section{height:50%;display:grid;place-items:center;background:linear-gradient(#03091633,#03091755 44%,#0611210a 58%,#06112166),'+cover('0')+' center 60% / cover}section img{width:85%;transform:translateY(-59%);filter:drop-shadow(0 4px 9px #011123) drop-shadow(0 0 20px #2088ff4a)}aside{height:31%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly}aside div{width:56%}aside img{width:100%}footer{display:flex;height:19%}footer div{width:25%;display:grid;place-items:center}footer img{width:61%}'
 for(const r of [1,2]){
  await page(900,1200,hero+locks+strip,board,r)
  await shot(OUT+'Identity-'+r+'.jpg',{quality:96})
 }
 const pieces=[16,32,48,64,128].map(w=>'<img width="'+w+'" src="'+uri(w<64?'flat':'prism',w<=64?'micro':'symbol')+'">').join('')
 await page(540,190,pieces,'body{display:flex;align-items:center;justify-content:space-evenly;background:#061427}')
 await shot(OUT+'icons.png')
}finally{await b.close()}
