// Pick the same performers for the tell, interrupt and release. The five
// stored attacks survive inside the exposed crystal after the seals are gone.
import { furyName, furyCast } from './fury29.js'
export function voices(g,b) {
  const turn=b.cycle
  const live=b.guard ? g.actors.filter(a=>a.echo!=null && a.hp>0).map(a=>a.echo).sort() : [0,1,2,3,4]
  if(!live.length)return []
  const first=live.find(i=>i>=turn%5) ?? live[0]
  const dual=live.length>1 && (b.guard ? turn%2===1 : turn%2===0 || b.rage && g.opts.difficulty===2)
  // Anchor the harmony to a physical sector. Breaking an unlit seal
  // must not transfer a nearly charged move to another hull.
  const sector=(first+2)%5
  const other=live.find(i=>i!==first && i>=sector) ?? live.find(i=>i!==first)
  return dual ? [first,other] : [first]
}
export function refrain(g,b) {
  const ids=voices(g,b)
  return (ids.length===2?'合奏　':'回响　')+ids.map((id,j)=>furyName(id,b.cycle+j)).join(' × ')
}
export function reprise(g,b,target) {
  const ids=voices(g,b)
  ids.forEach((id,j)=>{
    const origin=g.actors.find(a=>a.echo===id && a.hp>0) || b
    furyCast(g,origin,target,id,b.cycle+j,ids.length===2 || g.opts.difficulty===0)
    if(origin!==b) origin.glow=1.35
    if(!j)g.event('echo',{index:id,x:origin.x,z:origin.z})
  })
}
