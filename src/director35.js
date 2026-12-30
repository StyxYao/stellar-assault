import {ease36,portals36,portals37} from './transit36.js'
// Hold the chosen shoulder for the opening pursuit. Show the deck separating
// from above. Sight through the gates, then bank underneath the formation.
// Each camera key owns the transition from the previous key, with a hold
// instead of a snap back to the bay preset between adjoining manoeuvres.
const angles={
  A:[-3.9,-3.45], B:[3.9,-3.45], K:[0,-3.95], H:[0,8.3],
  P:[0,2.45], G:[0,1.65], L:[-4.4,3.55], R:[4.4,3.55]
}
const plans=portals36.map(([start,end],s)=>{
  const right=s%2, [late,exit]=portals37[s]
  // Stage 3 has an inverted slope, stage 5 holds the clock on axis.
  const bank=(right||s===2)?'B':'A', far=bank==='A'?'B':'A'
  return [
    [0,0,'home'], [30,11,'H'], [51,11,right?'L':'R'],
    [start-14,10,'G'],[start+1.5,9,bank],[end-14,10,'G'],
    [end+2,10,s===2?'K':far],...(s===3?[[137,6,'K'],[145,5,'P']]:[[145,10,s===2?far:'K']]),[161,12,'home'],
    [230,11,'H'], ...(s===4 ? [[249,10,'P']] : []),
    [late-13,9,'G'],[late+2,9,s===4?'K':far],[exit-13,9,'G'],
    [exit+1.5,10,s===4?'P':bank],[341,13,'home']
  ]
})
export function manualUntil35(time,stage=0){
  return plans[stage]?.find(([start])=>start>time)?.[0]??360
}
export function director35(stage,time,base,wide,resume=0) {
  const plan=plans[stage]
  if(!plan || time<30 || time<resume)return base
  let i=plan.length-1
  while(i>0 && time<plan[i][0])i--
  const [start,duration,id]=plan[i]
  const prev=plan[i-1], from=start<=resume?base:(angles[prev[2]]||base),to=angles[id]||base
  const u=ease36((time-start)/duration)
  const y=a=>a[1]*(a[1]<0?.66+.34*wide:1)
  return [from[0]+(to[0]-from[0])*u,y(from)+(y(to)-y(from))*u]
}
