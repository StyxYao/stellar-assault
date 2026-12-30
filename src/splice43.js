import {detourRadio431} from './detour431.js'
import {campaign37,ease36 as ease, portals36,portals37} from './transit36.js'
import {reprise43} from './reprise43.js'
export const continuous43=i=>i===0||i===1||i===2||i===3||i===4
export const crossings43=[null,null,portals37[2][0],portals36[3][1],portals37[4][1]]
export const lines43=[
 [2,249.8,2.9,'陆遥','敌炮转向了！目标是门轴！'],
 [2,252.8,2.9,'零七','只断了左侧锁爪。门还亮着，冲！'],
 [3,112.9,3.1,'沈砚','出口在收缩！后面还有船！'],
 [3,116,2.6,'舰长','我殿后。过门就散开！'],
 [3,118.7,3.0,'零七','通道塌了。缄默号，报位置。'],
 [3,121.8,2.8,'舰长','在你左边。刚好挤出来。'],
 [3,151.6,3.1,'零七','环舰解体了……等等，碎片在倒飞。'],
 [3,155,2.5,'陆遥','它又开火了！'],
 [3,157.6,3.2,'沈砚','又是那块装甲！六秒前它就碎了。'],
 [4,35.2,3.5,'零七','运输船中弹！那一排是……残影？'],
 [4,39,3.6,'沈砚','看护航灯。连熄灭的顺序都一样。'],
 [4,318.9,3.0,'零七','出口只剩半圈。要绕吗？'],
 [4,322,2.7,'沈砚','别转向。锁销在自己归位。'],
 [4,324.8,3.5,'零七','它在给我们开门。谁在等我们？'],
 [3,58.7,3.0,'零七','等等，前面那座门……只剩骨架了！'],
 [3,61.8,3.1,'舰长','别点火！穿过残骸，去下一座。'],
 [2,138.5,3.4,'沈砚','零七，我看见地幔了。就在舱窗外。'],
 [2,142,3.4,'零七','你明明还在晨曦站！你也看得见？'],
 [4,45,3.4,'陆遥','地面来电。三座城过了两遍午夜！'],
 [4,48.6,3.6,'零七','连地球也……塔台，关掉返航信标！'],
 [4,134.7,2.8,'零七','那颗行星……怎么从里面裂开了？'],
 [4,137.6,3.4,'沈砚','碎片全在往里落。地球那边呢？'],
 [4,141.1,3.0,'陆遥','第三遍午夜了！零七，快！'],
]
export function fieldRadio43(g){
 if(!campaign37(g)||!g.opts?.cinema||g.spawnTime!==360)return
 if(g.stage===1)return detourRadio431(g)
 for(const [i,at,len,who,line] of lines43){
  const t=g.timer-at
  if(i===g.stage&&t>=0&&t<len)return [t,[who,line],len]
 }
}
// Only scenery runs backwards. Never rewind flight, input, damage or networking.
export function localTime43(i,t){
 if(i!==2||t<=5.05)return t
 const u=Math.min(1,(t-5.05)/2.76)
 return 5.05*(1-ease(u))+.038*Math.sin(46*u)*Math.sin(Math.PI*u)**2
}
export function tracking43(g){
 if(!g)return 0
 const fade=(t,x,y)=>ease((t-x)/.29)*ease((y-t)/.38)
 if(g.witness41>0){
  const t=9.6-g.witness41
  return g.stage===2?fade(t,5,7.8):g.stage===4?fade(t,.85,6.36)*.72:0
 }
 if(!campaign37(g))return 0
 return reprise43(g)?.strength || (g.stage===4?fade(g.timer,319,323.4)*.74:0)
}
export function passage43(g,prev){
 if(!campaign37(g)||g.spawnTime!==360)return false
 const i=g.stage, now=g.timer
 const hit=(time,kind,x)=>{
  if(prev<time&&now>=time)g.event('fold43',{kind,index:i,x})
 }
 if(i===4){hit(135.3,'strike',-4);hit(137.12,'reverse',-4)}
 if(i===3){hit(60.05,'strike',-5);hit(63.7,'strike',6)}
 const f=reprise43(g)
 if(f){hit(f.rewind,'reverse',f.side*4);hit(f.resume,'seal',f.side*3);hit(f.second,'strike',f.side*5)}
 const at=crossings43[i]
 if(!at||now<at-5.2||now>at+.7)return false
 hit(at-4.8,i===4?'reverse':'strike',i===2?-6:6)
 hit(at-1.8,'seal',i===2?-3:3)
 if(!g.opts.cinema||g.actors.some(a=>a.mini&&a.hp>0))return false
 if(prev<at-5.2){
  g.interruptCannons()
  g.shots=g.shots.filter(o=>!o.hostile)
  g.beams=[]
 }
 for(const p of g.team)p.grace=Math.max(p.grace,1.05)
 for(const a of g.actors)if(Number.isFinite(a.fire))a.fire=Math.max(1.2,a.fire)
 return true
}
