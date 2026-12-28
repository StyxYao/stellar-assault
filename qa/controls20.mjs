import assert from 'node:assert/strict'
import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
const {b,p} = await launch(), errors = []
p.on('pageerror', e => errors.push(e.message))
try {
  for (const [width,height] of [[1440,810],[844,390],[390,844],[320,568],[568,320],[1024,768]]) {
    const touch = width !== 1440
    await p.setViewport({width,height,hasTouch:touch,isMobile:touch})
    await p.goto('about:blank')
    await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
    await p.evaluate(()=>{qa.act('school'); qa.act('range')})
    await p.waitForSelector('.switchers')
    const hit = (id,k) => touch ? p.tap('[data-do='+id+']') : p.keyboard.press('Digit'+k)
    await hit('formation',7)
    for(let i=0;i<3;i++) {await hit('ammo',4);await hit('rank',5)}
    await hit('switch1',2)
    const before = await p.evaluate(()=>{
      const g=qa.game,p=g.team[0]
      return [g.rangeTargets,g.actors.length,p.weapon,p.level,p.type]
    })
    assert.deepEqual(before,[true,11,3,8,1])
    await p.waitForFunction(()=>qa.game.actors.every(a=>qa.game.timer-a.lastHit<1),{timeout:4200})
    await p.screenshot({path:'build/range-'+width+'.jpg'})
    await hit('boostTest',6)
    await p.waitForFunction(()=>qa.game.team[0].odT>0,{timeout:1500})
    await hit('boostTest',6)
    await p.waitForFunction(()=>!qa.game.team[0].odT,{timeout:1500})
    await hit('rank',5)
    await hit('formation',7)
    assert.deepEqual(await p.evaluate(()=>[qa.game.rangeTargets,qa.game.team[0].level]),[false,1])
    console.log('PASS range controls',width,height)
  }
  assert.deepEqual(errors,[])
} finally { await b.close() }
