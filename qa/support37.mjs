import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group } from 'three'
import { Flight, scaleAt } from '../src/sim.js'
import { assemble, flyEchoes } from '../src/encounters.js'
import { spectra } from '../src/spectra.js'
import { beamStyle } from '../src/ion19.js'

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
function battle(code=0, party=false, ids=[0,1,2,3,4]) {
  const g = new Flight({stage:4, codes:party ? [code,(code+2)%9] : [code], cinema:false})
  assemble(g,true)
  for (const i of ids) g.hit(g.actors.find(o=>o.echo===i),1e6)
  for (const p of g.team) { p.fire=1e3; p.grace=1e3 }
  return g
}
globalThis.ASSETS = {dart20:'data:;base64,'+readFileSync('art/dart20.bin').toString('base64')}
const root = new Group(), optics = spectra(root)
let beam, darts
root.traverse(o=>{
  if(o.geometry?.attributes.iA && o.geometry.attributes.iD) beam=o
  if(o.isInstancedMesh && o.instanceMatrix.count===1024) darts=o
})
const metrics=[]
for (let code=0; code<9; code++) {
  const g=battle(code)
  g.boss.stun=0
  const b=g.boss
  const dt=1/60
  for (const p of g.allies) {
    Object.assign(p,{age:2,fire:0})
    assert.equal(p.level,8)
  }
  flyEchoes(g,dt)
  const rail=g.shots.filter(o=>o.rail29), fan=g.shots.filter(o=>o.weapon===1)
  const rack=g.shots.filter(o=>o.weapon===3), pulse=g.shots.filter(o=>o.pulse37)
  assert.deepEqual([rail.length,fan.length,rack.length,pulse.length],[5,9,11,5])
  assert.equal(g.shots.length,30)
  assert.ok(g.shots.every(o=>o.timeline && !o.charged && o.level===8))
  assert.ok(rack.every(o=>o.target===b))
  assert.ok(fan.at(-1).vx-fan[0].vx>8)
  assert.ok(pulse.every(o=>!o.rail29))
  for(const rounds of [rail,fan,rack,pulse]) near(rounds.reduce((n,r)=>n+r.damage,0),2.6)
  const l=g.allies[2], seg=l.beam.segments[0]
  assert.equal(seg.targetId,b.id)
  near(b.max-b.hp,2.6)
  for(const calm of [false,true]) {
    optics.draw(g,0,dt,{quality:calm?0:2,calm})
    assert.equal(darts.count,11)
    assert.equal(beam.geometry.instanceCount,1)
    near(beam.geometry.attributes.iA.getW(0),beamStyle(8).radius*scaleAt(seg.z))
    for (const a of Object.values(root.getObjectByName('tracers34').geometry.attributes))
      assert.ok(a.array.every(Number.isFinite))
  }
  b.hp=1.2
  b.stun=1
  g.echoSalvo37(l)
  near(b.hp,1)
  for(const s of g.shots) g.hit(b,1000,s)
  assert.equal(b.hp,1)
  g.hit(b,2,{weapon:0,owner:0})
  assert.ok(b.hp<=0)
}
// The support beam may break a seal. The newly freed pilot should not
// update twice on the release tick or erase the upcoming combined salvo.
{
  const g=battle(0,false,[2])
  for (const a of g.actors) if(a.echo!==undefined) a.hp=Math.min(a.hp,1)
  Object.assign(g.allies[0],{age:1.5,fire:0})
  flyEchoes(g,1/60)
  assert.equal(g.boss.guard,3)
  assert.equal(g.allies[1].age,0)
}
for (const fps of [30,60,120]) {
  const g=battle(6,true)
  for(let n=0; n<fps*12; n++) g.step(1/fps)
  const loss=g.boss.max-g.boss.hp
  assert.ok(g.boss.salvo28)
  assert.ok(loss>180 && loss<500,loss)
  metrics.push(loss)
  g.retry()
  assert.equal(g.allies.length,0)
  assert.ok(!g.shots.some(o=>o.timeline))
}
assert.ok(Math.max(...metrics)-Math.min(...metrics)<20,metrics.join('/'))
console.log('PASS support 9 variants, 5 LV8 emitters, 11 seekers, ion width, seal assist, core floor, retry. Co-op 12s damage at 30/60/120Hz',metrics.map(n=>n.toFixed(1)))
