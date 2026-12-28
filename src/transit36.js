// The crossing is measured in stage seconds, independent of rendering,
// network joins and retries. The first route bend is for getting oriented.
export const portals36 = [[78,116],[79,117],[77,115],[80,118],[78,119]]
const idle=Object.freeze({active:false,inside:0,flash:0,launch:0,arrival:0,drive:0,aim:0,gate:0,dist:0})
export function ease36(v){
  const u=Math.max(0,Math.min(1,v))
  return u*u*(3-2*u)
}
export function transit36(g) {
  if(!g || g.phase!=='run' || g.opts?.mode || g.opts?.range || g.opts?.practice || g.lesson || g.orbit ||
      g.drill>=0 || g.boss || g.beyond || g.entry || g.cross25 || !Number.isFinite(g.spawnTime) ||
      g.timer>=g.spawnTime || !portals36[g.stage])return idle
  const [inTime,outTime]=portals36[g.stage], a=g.timer-inTime, b=g.timer-outTime
  if(a < -14 || b>5)return idle
  const arrival=b>-12
  const delta=arrival?b:a
  const pulse=(d,t1,t2)=>ease36(1+d/t1)*ease36(1-d/t2)
  const flash=pulse(delta,.21,.55)
  const gate=ease36((delta+11)/2)*ease36((1.05-delta)/.45)
  const inside=ease36((a+.15)/.32)*ease36((.17-b)/.32)
  const drive=arrival?pulse(delta,3.9,.64):pulse(delta,.87,3.7)
  const aim=Math.max(pulse(a+1.3,11,8),pulse(b+1.3,10,6))
  // Approach slowly for recognition, then the last 45 metres in under one second.
  const dist=delta>0?-delta*91:-delta*12.5+47*ease36(-delta/1.45)
  return {active:true,inside,flash,drive,gate,aim,delta,arrival,dist,
    launch:a, exit:b, time:g.timer, stage:g.stage, progress:Math.max(0,Math.min(1,a/(a-b)))}
}
