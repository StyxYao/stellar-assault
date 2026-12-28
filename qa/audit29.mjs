import { rollSignal } from '../src/guide27.js'
import { Flight, dist } from '../src/sim.js'
import assert from 'node:assert/strict'
export function ai(g, p) {
  const a = g.actors.filter((a) => a.z > 4).sort((a, b) => a.z - b.z)[0]
  const hazard = g.shots.find(
    (o) =>
      o.hostile &&
      o.z > 0 &&
      o.z < 7 &&
      Math.hypot(o.x - (o.vx * o.z) / o.vz - p.x, o.y - (o.vy * o.z) / o.vz - p.y) < 1,
  )
  let tx = a?.x ?? Math.sin(g.timer) * 3,
    ty = a?.y ?? 0
  for (let b of g.beams)
    if (b.t < 0.62) {
      if (b.axis) ty = b.y > 0 ? b.y - 2 : b.y + 2
      else tx = b.x > 0 ? b.x - 2 : b.x + 2
    }
  const wantBomb = p.bombs > 0 && !!a && (!!g.boss || g.actors.length >= 4 || !!hazard)
  return {
    tx,
    ty,
    bomb: wantBomb && g.timer % 2.2 < 0.05,
    charge: p.type === 1 && !!a && g.timer % 1.3 < 0.05,
    // React to the same perfect-dodge cue the player sees, including beam forecasts.
    roll: rollSignal(g, p)?.state === 'now',
  }
}
for (let code=0;code<9;code++){
 const g=new Flight({codes:[code],mode:0})
 const seen=new Map()
 for(let i=0;i<60*3200;i++){
   g.step(1/60,g.team.map(p=>ai(g,p)))
   const b=g.boss
   if(b){
      if(!seen.has(b))seen.set(b,{stage:b.crystal?'core':b.fractal?'final':g.stage+1,start:g.time,level:g.team[0].level})
      const r=seen.get(b)
      if(b.rage && !r.flip) r.flip=g.time
      r.seconds=Math.round(g.time-r.start)
      r.second=r.flip?Math.round(g.time-r.flip):0
      r.casts=b.fractal?(b.crystal?b.volley:b.cycle):b.fury29||0
   }
   if(g.phase==='clear')g.next(g.stage%3)
   if(['won','lost'].includes(g.phase))break
 }
 console.log(JSON.stringify({code,phase:g.phase,rounds:[...seen.values()]}))
}
