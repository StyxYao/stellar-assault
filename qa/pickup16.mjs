import { Flight } from '../src/sim.js'
import { canTake, catchRadius, magnetRange } from '../src/pickup.js'
import { rebind, codeFor } from '../src/pilot.js'
import assert from 'node:assert/strict'

const map = {}
assert.ok(rebind(map, 'KeyX', 'KeyE'))
assert.equal(codeFor(map,'KeyE'),'KeyX')
assert.equal(codeFor(map,'KeyX'),'KeyE')
const kinds = ['power','spread','laser','missile']
for (let i=0;i<4;i++) for(let j=1;j<=3;j++) {
  const drop={kind:kinds[j]}
  for(const locked of [true,false]) {
    const pilot={slot:0,weapon:i,weaponLock:locked}
    assert.equal(canTake(pilot,drop),!locked||i===j)
    assert.equal(magnetRange(pilot,drop)>0,!locked||i===j)
    assert.equal(catchRadius(pilot,drop,2.25),i===j?2.25:1.12)
    assert.equal(canTake(pilot,{...drop,supplySlot:1}),false)
    for(const kind of ['repair','power','flux','ring','pod']) assert.ok(canTake(pilot,{kind}))
    for(const x of [0,1.45,2.48]){
      const g=new Flight({codes:[0],cinema:false})
      const p=g.team[0]
      Object.assign(p,{weapon:i, level:7})
      g.entry=0
      g.drop(drop.kind,p.x+x,p.y,p.z+18)
      for(let f=0;f<85;f++)g.step(1/60,[{weaponLock:locked}])
      assert.equal(p.weapon,!locked && x < 2.1?j:i)
      assert.equal(p.level,7)
    }
  }
}
console.log('PASS 72 pickup paths, crossing, lock, team reservations, rebinding')
