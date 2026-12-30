import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { aegisAction } from '../src/arsenal.js'
const dt = 1/60
const down = { charge:true }
function setup(code=3) {
  const hits=[0,0]
  const g=new Flight({codes:[code,4],cinema:false},(k,p)=>{if(k==='lance') hits[p.slot]++})
  for (const p of g.team) p.weapon=2
  const run=(n,i={},slot=0)=>{for(let t=0;t<n;t++) g.updatePilot(g.team[slot],i,dt)}
  return {g,run,hits,p:g.team[0],q:g.team[1]}
}
for (const code of [3,4,5]) {
  const {g,p,q,run,hits}=setup(code)
  run(23,down)
  run(23,down,1)
  run(1,{chargeCancel:true})
  run(1,{},1)
  assert.deepEqual(hits,[0,1])
  assert.equal(p.charging,false)
  assert.ok(q.lance19)
  run(24,down)
  assert.equal(aegisAction(p),'释放')
  const fatal=()=>{ Object.assign(p,{hp:1,shield:0,grace:0});g.hurt(p) }
  fatal()
  assert.equal(p.hp,p.max)
  run(90,down)
  assert.equal(aegisAction(p),'松开')
  assert.equal(p.charging,false)
  run(1)
  run(24,down)
  run(1)
  assert.deepEqual(hits,[1,1])
  run(1,down)
  assert.equal(p.chargeQueued,true)
  run(1,{chargeCancel:true})
  assert.ok(p.aegisCool>0)
  run(80)
  assert.deepEqual(hits,[1,1])
  run(23,down)
  fatal()
  assert.equal(p.hp,0)
  assert.equal(p.charging,false)
  assert.equal(p.lance19,null)
  assert.equal(g.phase,'run')
}
for(const key of ['entry','cross25','shift25','witness41']) {
  for(const skip of [false,true]) {
    const {g,p,q,run,hits}=setup()
    run(24,down)
    g.clearApproach()
    g[key]=skip?2:dt
    g.step(dt,[{},down])
    if (skip) g.skipBeat()
    assert.equal(g[key],0)
    run(60)
    run(60,down,1)
    assert.deepEqual(hits,[0,0])
    assert.equal(p.charging || q.charging,false)
    run(1,{},1)
    run(1,down,1)
    assert.equal(q.charging,true)
  }
}
// Exercise production pointer ownership and network handlers with DOM / socket stubs.
globalThis.document={addEventListener(){},createElement(){return {}},body:{append(){}}}
const {chargeDown,chargeUp,thumbDown,thumbUp,wheelFeedback}=await import('../src/thumbs.js')
const drag={}, held=[false,false], taps={}, touch={}
const el={id:'stick',dataset:{},closest(){return this},setPointerCapture(){},getBoundingClientRect(){return {x:0,y:0,width:80,height:80}},
  classList:{add(){},remove(){}},style:{setProperty(){},removeProperty(){}}}
const ev=(pointerId,type='pointerup')=>({pointerId,type,target:el,pointerType:'touch',clientX:80,clientY:40,preventDefault(){}})
thumbDown(ev(1),touch)
chargeDown(ev(2),0,drag,held,taps)
chargeDown(ev(3),1,drag,held,taps)
chargeDown(ev(4),0,drag,held,taps)
assert.equal(chargeUp(ev(4),drag,held,taps),false)
assert.deepEqual(held,[true,true])
assert.ok(touch[0].x>0.9)
chargeUp(ev(2,'pointercancel'),drag,held,taps)
assert.deepEqual(held,[false,true])
assert.deepEqual(taps,{charge2:true,cancel:true})
thumbUp(ev(1),touch)
assert.deepEqual(touch,{})
assert.ok(held[1])
chargeUp(ev(3),drag,held,taps)
assert.equal(chargeUp(ev(3,'lostpointercapture'),drag,held,taps),false)
assert.equal(taps.cancel2,undefined)
{
  const {g,p,q,run}=setup()
  const buttons=[{dataset:{},style:{getPropertyValue(){},setProperty(){}}},{dataset:{p2:'1'},style:{getPropertyValue(){},setProperty(){}}}]
  const ui={querySelector(){},querySelectorAll:k=>k.includes('trim')?buttons:[]}
  run(23,down,1)
  wheelFeedback(ui,g,p)
  assert.equal(buttons[1].dataset.phase,'ready')
  assert.equal(buttons[0].textContent,'蓄力')
  q.hp=0
  wheelFeedback(ui,g,p)
  assert.equal(buttons[1].hidden,true)
}
let socket
const packets=[]
globalThis.WebSocket=class {
  constructor(){socket=this;this.readyState=1;this.bufferedAmount=0}
  send(data){packets.push(data)}
}
globalThis.location={protocol:'http:',host:'localhost',pathname:'/'+ 'a'.repeat(32)+'/wing'}
const wing=await import('../src/link.js?wing')
wing.connect(()=>{},()=>{})
socket.onmessage({data:'+'})
wing.transmit(100,{charge:true,chargeEdge:true})
wing.transmit(104,{charge:false})
wing.transmit(108,{charge:true,chargeEdge:true})
wing.transmit(112,{chargeCancel:true})
assert.equal(packets.length,4,'fast releases and interrupts must bypass throttle')
location.pathname=location.pathname.replace('wing','host')
const host=await import('../src/link.js?host')
let remote={}
host.connect(d=>{remote=host.mergeWing(remote,d)},()=>{})
const receive=i=>socket.onmessage({data:packets[i]})
const {hits,run,q}=setup()
receive(0)
receive(1)
assert.ok(remote.chargeEdge)
remote={}
receive(0)
run(1,remote,1)
remote.chargeEdge=false
run(23,remote,1)
assert.deepEqual(hits,[0,0])
assert.equal(q.charging,true)
receive(1)
run(1,remote,1)
assert.deepEqual(hits,[0,1])
run(30,{},1)
receive(2)
receive(3)
assert.ok(remote.chargeCancel && !remote.chargeEdge)
run(1,remote,1)
assert.equal(q.charging,false)
console.log('PASS AEGIS revival, queued cancel, 4 cinematic boundaries, multitouch ownership, dual HUD and LAN press/release/cancel')
