// Chromatic restrained lower thirds. Lettering is composed on the capture,
// leaving the game's UI and reticles outside the trailer title safe area.
function card44(T,j){
  const {c,W,H,name}=T, u=j/60
  const map={
   ORBIT:['01   /   DISTRESS SIGNAL','父亲失踪的第六秒'],
   GUN01:['02   /   DAWN ORBIT','轨道炮向救援舰开了火。'],
   BREAK:['03   /   THUNDERHEAD','副门断裂'],
   WRECK:['04   /   DEAD TRANSIT','穿过残骸。别点火。'],
   ENTRY03:['05   /   FRACTURED MANTLE','门还亮着，冲！'],
   VECTOR:['VECTOR    /    01','全域爆破'],AEGIS:['AEGIS    /    02','护盾重构'],PHANTOM:['PHANTOM    /    03','极限闪避'],
   FOLD04:['06   /   TEMPORAL FAULT','等等。它刚才已经被击毁了。'],
   MOON03:['07   /   TIDAL REVERSAL','连相撞的星体也在倒退。'],
   CRYSTAL:['08   /   BEYOND THE CLOCK','谁在重写这六秒？'],
  }
  c.save()
  if(name==='TITLE'){
   c.fillStyle='#02050a'; c.fillRect(0,0,W,H)
   const a=Math.min(1,u*6,(3-u)*2.4)
   c.globalAlpha=a
   c.translate(W/2,H/2)
   c.scale(1+u*.022,1+u*.022)
   const g=c.createRadialGradient(0,-20,1,0,0,690)
   g.addColorStop(0,'#123353');g.addColorStop(1,'rgba(0,14,31,0)')
   c.fillStyle=g;c.fillRect(-900,-500,1800,1000)
   for(let i=0;i<480;i++){
     let b=i*2.399,d=(i*43%985)*(1+.054*u)
     c.fillStyle=i%4?'#88ceff77':'#ffe4bb99'
     c.fillRect(Math.cos(b)*d,Math.sin(b)*d,(i%5)*.45,.9)
   }
   c.textAlign='center'
   c.font='800 137px "PingFang SC",sans-serif'; c.letterSpacing='20px'
   c.fillStyle='#f2fbff';c.shadowColor='#4cb3ffab';c.shadowBlur=22
   c.fillText('星海强袭',10,8)
   c.font='600 27px Orbitron, sans-serif';c.letterSpacing='12px'
   c.fillStyle='#94ddff';c.fillText('STELLAR ASSAULT   3D',6,78)
   c.fillStyle='#ffc080';c.fillRect(-68,127,136,2)
   c.font='500 23px "PingFang SC",sans-serif';c.letterSpacing='8px'
   c.fillText('六秒之后',4,191)
  } else {
   const edge=c.createLinearGradient(0,710,0,H)
   edge.addColorStop(0,'#01071200');edge.addColorStop(1,'#0107129c')
   c.fillStyle=edge;c.fillRect(0,710,W,H-710)
   const item=map[name]
   if(item){
    const delta=T.duration-u
    const k=Math.min(1,u*5,delta*4)
    c.globalAlpha=Math.max(k,0)
    c.translate(102-(1-k)**2*55,894)
    c.fillStyle='#ffc685'; c.fillRect(0,-15,52*k,3)
    c.font='600 18px Orbitron, sans-serif'; c.letterSpacing='3px'
    c.shadowColor='#010611';c.shadowBlur=7;c.fillStyle='#b5e9ff'
    c.fillText(item[0],68,-7)
    c.font='600 46px "PingFang SC",sans-serif';c.letterSpacing='3px'
    c.fillStyle='#f3fcff';c.fillText(item[1],-2,60)
   }
  }
  c.restore()
}
