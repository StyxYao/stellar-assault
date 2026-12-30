import {launch} from '../qa/base.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const out='build/brand/'
const src=name=>'data:image/png;base64,'+fs.readFileSync('brand/export/png/prism/'+name+'.png').toString('base64')
fs.mkdirSync(out,{recursive:true})
const {p,b}=await launch()
const encoder=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-crf','15','-preset','fast','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',out+'Stellar-Assault-Ident.mp4'],{stdio:['pipe','ignore','inherit']})
try{
 await p.evaluate(async data=>{
  const [symbol,type]=await Promise.all(data.map(async src=>{let i=new Image();i.src=src;await i.decode();return i}))
  const W=1920,H=1080, c=document.createElement('canvas');c.width=W;c.height=H
  const x=c.getContext('2d',{alpha:false})
  const layer=document.createElement('canvas');layer.width=W;layer.height=H
  const m=layer.getContext('2d')
  const {sin,cos,pow,PI,exp,max,min}=Math
  let seed=72141
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
  const particles=Array.from({length:1190},()=>[rnd()*2*PI,1.2*rnd()+.012,rnd()**4,0.5+rnd()])
  const marks=Array.from({length:132},(_,i)=>[i/132*PI*2, .003+rnd()*.039, rnd()**2, rnd()])
  const smooth=(a,b,t)=>{let u=max(0,min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
  const fade=(a,b,t)=>1-smooth(a,b,t)
  const glow=(cx,cy,rx,ry,col,a)=>{
   if(a<.001)return
   x.save();x.translate(cx,cy);x.scale(rx,ry)
   const g=x.createRadialGradient(0,0,0,0,0,1)
   for(const [f,k] of [[0,1],[.1,.82],[.28,.47],[.62,.11],[1,0]])g.addColorStop(f,'rgba('+col+','+min(1,a*k)+')')
   x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()
  }
  window.frame=i=>{
   const t=i/60,flight=smooth(0,1.84,t),settle=smooth(1.46,2.72,t)
   const cy=540-176*settle
   const ignite=exp(-Math.abs(t-1.58)*(t<1.58?12:4.7))
   const after=exp(-Math.abs(t-2.83)*6)
   x.globalCompositeOperation='source-over';x.fillStyle='#01050c';x.fillRect(0,0,W,H)
   x.globalCompositeOperation='lighter'
   glow(960,cy,1380,785,'12,57,106',.36)
   glow(960,cy,585,565,'0,104,210',.14+ignite*.4)
   for(const [a,s,q,j] of particles){
    const z=(s+3-(.75*flight+.04*t)*j)%1.52
    const r=117/(z+.058),u=cos(a),v=sin(a),px=960+r*u*1.58,py=cy+r*v
    if(px<-60||py<-80||px>1980||py>1160)continue
    const l=1.15+r*pow(sin(PI*flight),2)*(.018+q*.16)
    x.strokeStyle='rgba(145,212,255,'+(.22+.65*q)*smooth(60,190,r)*(.23+fade(1.65,2.65,t)*.76)+')'
    x.lineWidth=.6+q*1.65;x.beginPath();x.moveTo(px,py);x.lineTo(px+l*u*1.58,py+l*v);x.stroke()
   }
   // Six projected gate planes accelerate into alignment at the six-second fault.
   for(let j=5;j>=0;j--){
    const v=smooth(.06+j*.072,1.63+j*.034,t)
    const amp=(.11+.8*v)*smooth(.01,.38,t)*fade(1.58+j*.048,2.1+j*.08,t)
    if(!amp)continue
    const r=191+(1-v)*(630+j*85)+max(0,t-1.63)*(220+j*130)
    const tilt=(1-v)*(.96+j*.06)
    const ang=(1-v)*(j%2?-1:1)*(j*.8+1.3)+t*.14
    function point(a){
     const k=1460/(1460+r*sin(a)*sin(tilt)),h=k*r*cos(a),b=k*r*sin(a)*cos(tilt)
     return [960+cos(ang)*h-sin(ang)*b,cy+sin(ang)*h+cos(ang)*b]
    }
    x.lineWidth=(j===0?1.35:.7)
    x.strokeStyle='rgba(15,110,205,'+amp*.45+')';x.beginPath()
    for(let n=0;n<=180;n++)x.lineTo(...point(PI*n/90));x.stroke()
    for(const [a,l,q,jit] of marks){
     const start=a+v*(j%2?1:-1)*2.45+j*.7
     const [a1,a2]=point(start),[b1,b2]=point(start+l)
     x.strokeStyle='rgba('+(jit>.96?'255,161,88':'81,201,255')+','+min(1,(.16+q)*amp)+')'
     x.lineWidth=.7+q*(j%2?1.2:3.6);x.beginPath();x.moveTo(a1,a2);x.lineTo(b1,b2);x.stroke()
    }
   }
   const show=smooth(1.13,1.68,t), drift=1+.035*fade(2.6,5.65,t)
   const w=(340+166*fade(1.4,2.85,t))*drift
   if(t>=2.39 && cy+w/2>590+21*fade(2.39,2.97,t)-10)throw Error("insufficient clearance at "+t)
   m.clearRect(0,0,W,H);m.save();m.globalAlpha=show
   m.drawImage(symbol,960-w/2,cy-w/2+85*fade(1.03,1.63,t),w,w)
   m.restore()
   const kw=900*drift,kh=kw*170/606,base=590
   m.save()
   const showType=smooth(2.39,2.97,t)
   m.globalAlpha=showType
   m.beginPath();m.rect(450,base,1020,kh*.70);m.clip()
   m.drawImage(type,960-kw/2,base+(1-showType)*21,kw,kh);m.restore()
   m.save()
   const en=smooth(2.58,3.28,t);m.globalAlpha=en;m.beginPath();m.rect(470,base+kh*.70,980,kh*.4);m.clip()
   m.drawImage(type,960-kw/2,base+23*(1-en),kw,kh);m.restore()
   m.save();m.globalCompositeOperation='source-atop'
   const sweep=115+1830*smooth(2.79,4.99,t)
   const sheen=m.createLinearGradient(sweep-340,0,sweep+135,175)
   ;[0,.27,.39,.48,.53,.61,.78,1].forEach((s,n)=>sheen.addColorStop(s,'rgba(255,255,255,'+[0,.12,.32,.65,.83,.31,.08,0][n]+')'))
   m.fillStyle=sheen;m.fillRect(0,0,W,H);m.restore()
   x.globalCompositeOperation='source-over';x.drawImage(layer,0,0)
   x.globalCompositeOperation='lighter'
   glow(960,cy-6,455,455,'38,132,246',ignite)
   glow(960,cy-6,1040,16,'96,207,255',ignite)
   glow(960,cy-6,260,5,'209,235,255',ignite+.12*show)
   glow(960,cy-6,40+60*ignite,55+90*ignite,'220,250,255',ignite*1.55+.18*show)
   glow(960,cy-6,5,170,'130,214,255',ignite+.15*show)
   glow(960,761,820,4,'81,196,255',after*.73)
   glow(960,761,530,61,'10,132,255',after*.24)
   x.globalCompositeOperation='source-over'
   x.fillStyle='rgba(0,0,0,'+(1-smooth(0,.41,t)*fade(5.42,5.985,t))+')';x.fillRect(0,0,W,H)
   return c.toDataURL('image/jpeg',.975).split(',')[1]
  }
 },[src('symbol'),src('bilingual-type')])
 for(let i=0;i<360;i++){
  const frame=Buffer.from(await p.evaluate(i=>window.frame(i),i),'base64')
  if(!encoder.stdin.write(frame))await once(encoder.stdin,'drain')
 }
} finally {
 encoder.stdin.end();const [code]=await once(encoder,'close');await b.close();assert.equal(code,0)
}
