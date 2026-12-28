import { serve } from '../lan.mjs'
import { launch } from './base.mjs'
import assert from 'node:assert/strict'
const s = await serve(true),
  { b, p } = await launch(),
  { b: second, p: g } = await launch()
try {
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  g.on('pageerror', (e) => errors.push(e.message))
  await g.setViewport({ width: 1024, height: 768, isMobile: true, hasTouch: true })
  await Promise.all([p.goto(s.host + '#qa'), g.goto(s.wing + '#qa')])
  await p.bringToFront()
  await p.waitForFunction(() => document.querySelector('.network')?.textContent.includes('已连接'), {
    timeout: 6000,
  })
  await p.evaluate(() => { qa.store.second = 4 })
  await p.click('[data-do=start]')
  await g.waitForFunction(() => qa.cut?.i === 0)
  await p.keyboard.press('KeyP')
  await g.waitForFunction(() => qa.cut?.paused)
  await p.click('[data-do=skip]')
  await g.waitForFunction(() => qa.state === 'play', { timeout: 6000 })
  assert.equal(await g.evaluate(() => qa.game.team[1].skin?.shieldMult), 0.6)
  await g.evaluate(() => {
    window.events5 = []
    qa.record = (k, o) => events5.push(k)
  })
  await g.evaluate(() => {
    const record = qa.record
    window.hitTypes26 = []
    window.roll31 = []
    qa.record = (k, o) => {
      record(k, o)
      if (k === 'perfect' || k === 'roll') roll31.push([k, o.slot, o.dir, o.perfect])
      if (k === 'impact' && o.id === -260) hitTypes26.push([o.ion, o.missile, o.damage, o.echo])
    }
  })
  await p.evaluate(() => {
    for (const key of ['perfect','roll']) qa.game.event(key, {slot:1,dir:-1,perfect:0.52,x:1,y:0,z:0})
    for (const ion of [true, false])
      qa.game.event('impact', {id:-260, x:0, y:0, z:26, ion, missile:!ion, damage:ion ? 3 : 7, echo:ion ? 0 : 4})
  })
  await g.waitForFunction(() => hitTypes26.length >= 2, {timeout:4000})
  assert.deepEqual(await g.evaluate(() => hitTypes26), [[true,false,3,0],[false,true,7,4]])
  assert.deepEqual(await g.evaluate(() => roll31), [['perfect',1,-1,0.52],['roll',1,-1,0.52]])
  console.log('PASS perfect roll slot, sweep direction and sound suppression flag')
  console.log('PASS ion and missile guest impact relay')
  await g.keyboard.press('KeyX')
  await p.waitForFunction(() => qa.game.team[1].weaponLock, {timeout: 4000})
  assert.equal(await p.evaluate(() => !!qa.game.team[0].weaponLock),false)
  await g.waitForSelector('#module1[data-box]',{visible:true,timeout:6500})
  assert.equal(await g.$eval('#module1', el => {
    const r=el.getBoundingClientRect()
    return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2) === el
  }),true,'right thumb wheel must clear P2 weapon lock')
  await g.tap('#module1')
  await p.waitForFunction(() => !qa.game.team[1].weaponLock, {timeout: 4000})
  await g.keyboard.down('KeyA')
  await p.waitForFunction(() => qa.game.team[1].x < 0, { timeout: 6000 })
  await g.keyboard.up('KeyA')
  await p.evaluate(() => {
    const pilot = qa.game.team[1]
    Object.assign(pilot, { weapon: 2, odT: 0, od: 0 })
  })
  await g.tap('.thumbs [data-trim="2"]')
  await p.waitForFunction(() => qa.game.team[1].charging, { timeout: 5000 })
  await g.waitForFunction(() => !!qa.game?.team[1].lance19, { timeout: 5000 })
  assert.equal(await p.evaluate(() => !!qa.game.team[0].lance19), false)
  console.log('PASS guest touch charge and host lance snapshot')
  await g.keyboard.press('KeyQ')
  await p.waitForFunction(() => qa.game.slow > 0, { timeout: 3500 })
  await g.keyboard.press('KeyE')
  await p.waitForFunction(() => qa.game.team[1].z > 4, { timeout: 4000 })
  await g.keyboard.press('Space')
  await p.waitForFunction(() => qa.game.team[1].manual > 0, { timeout: 4000 })
  console.log('P2', await p.evaluate(() => [qa.game.team[1].manual, qa.game.team[1].x]))
  await g.waitForFunction(
    () =>
      events5.includes('slow') &&
      events5.includes('dash') &&
      events5.some((k) => ['bomb', 'force', 'phase'].includes(k)),
    { timeout: 4000 },
  )
  assert.equal(await g.evaluate(() => events5.filter((k) => k === 'slow').length), 1)
  console.log('P2 cue relay OK', await g.evaluate(() => events5.length))
  await g.reload()
  await p.waitForFunction(() => qa.state === 'pause', { timeout: 5000 })
  await p.waitForFunction(() => document.querySelector('.network')?.textContent.includes('已连接'), {
    timeout: 6000,
  })
  await p.click('[data-do=continue]')
  await g.waitForFunction(() => qa.state === 'play', { timeout: 5000 })
  assert.equal(await g.evaluate(() => qa.game.team.length), 2)
  const finger = await g.createCDPSession()
  const stick = await (await g.$('#stick')).clickablePoint()
  const tap = await (await g.$('[data-do=roll]')).clickablePoint()
  const send = (type, touchPoints) =>
    finger.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints })
  await send('Start', [{ ...stick, id: 1 }])
  await send('Move', [{ ...stick, x: stick.x + 38, id: 1 }])
  await p.waitForFunction(() => qa.game.team[1].vx > 3, { timeout: 3500 })
  await send('Start', [{ ...tap, id: 2 }])
  await send('End', [{ ...tap, id: 2 }])
  await p.waitForFunction(() => qa.game.team[1].roll > 0, { timeout: 4000 })
  assert.ok(await g.evaluate(() => !!document.querySelector('#stick.engaged')))
  await send('End', [])
  console.log('PASS two fingers on LAN guest')
  await p.evaluate(() => {
    const g=qa.game
    g.nextWave=Infinity
    g.actors=Array.from({length:5},(_,i)=>g.uidFor({
      dummy:true,kind:0,t:0,x:(i-2)*3,y:0,z:46,hp:5000,max:5000,r:.7,bank:0,seed:i,
    }))
    Object.assign(g.team[1],{weapon:3,level:8,fire:0})
  })
  await g.waitForFunction(() => {
    const ids=qa.game.shots.filter(o=>o.weapon===3 && Number.isInteger(o.target)).map(o=>o.target)
    return new Set(ids).size>=5 && ids.every(id=>qa.game.actors.some(a=>a.id===id))
  },{timeout:4000})
  console.log('PASS LAN guest sees five independent missile locks')
  await g.evaluate(() => {
    const record = qa.record
    window.energy33 = []
    qa.record = (k, o) => {
      record?.(k, o)
      if (k === 'cloneDown' || k === 'resonate') energy33.push([k, o.owner, o.slot])
    }
  })
  await p.evaluate(() => {
    const g = qa.game
    g.begin(1)
    g.nextWave = 999
    g.timer = 14
    const pilot = g.team[1]
    Object.assign(pilot, {grace:0, cool:0, roll:0, odT:0, cloak:0, fire:10, x:1, y:0, z:0, shield:0, force:'broken'})
    g.shoot({x:pilot.x, y:pilot.y, z:4}, pilot.x, pilot.y, 20)
    g.step(1/60, [{}, {roll:true}])
    if (!pilot.guard33) throw Error('host missed perfect roll')
    g.event('cloneDown', {owner:1, slot:2, x:2, y:0, z:0})
  })
  await g.waitForFunction(() => {
    const p = qa.game.team[1]
    return p.guard33 && p.cool > 0 && p.grace >= p.cool &&
      energy33.some(([k, owner, slot]) => k === 'cloneDown' && owner === 1 && slot === 2)
  }, {timeout:4000})
  console.log('PASS guest guard, cooldown and clone owner/slot')
  await p.evaluate(() => {
    let g = qa.game
    g.begin(4)
    g.spawnBoss()
    g.boss.z = 40
    g.hit(g.boss, 1e6)
    for (let j = 0; j < 610; j++) g.step(1 / 60)
    if (!g.boss.crystal) throw Error('missing crystal')
    // Same entrance, simultaneous crossing. Test the authoritative simulation
    // and the guest snapshot at low firepower. No additional trial-only RPC.
    g.boss.windows=[{angle:0,eta:1/60}]
    g.boss.fire=6
    for(const pilot of g.team)Object.assign(pilot,{hp:3,level:1,weapon:2,weaponLock:true,x:5.7,y:0,z:0,fire:8,grace:5})
    g.step(1/60,[{tx:5.7,ty:0},{tx:5.7,ty:0}])
    if(!g.team.every(p=>p.level===2 && p.riposte>1.4))throw Error('missing paired reward')
  })
  await g.waitForFunction(()=>qa.game?.boss?.crystal && qa.game.team.length===2 &&
    qa.game.team.every(p=>p.level===2 && p.riposte>0 && p.weapon===2),{timeout:5000})
  await g.waitForFunction(() => [0,1].every(i =>
    energy33.some(([k,,slot]) => k === 'resonate' && slot === i)), {timeout:3000})
  console.log('PASS both pilots Lv.1 to Lv.2 in same crystal gap, reflected in guest')
  await p.evaluate(()=>{
    const g=qa.game
    g.hit(g.boss, 1e6)
    for (let j = 0; j < 610; j++) g.step(1 / 60)
  })
  await g.waitForFunction(() => qa.game?.boss?.guard === 5, { timeout: 5000 })
  await p.evaluate(() => {
    const g = qa.game
    for (const a of [...g.actors]) if (a.node) g.hit(a, 1e6)
    g.hit(g.boss, 1e6)
    for (let j = 0; j < 141; j++) g.step(1 / 60)
  })
  await g.waitForFunction(() => qa.cut?.i === 9)
  await p.click('[data-do=skip]')
  await g.waitForFunction(() => !!qa.film, { timeout: 5000 })
  assert.deepEqual(errors, [])
  console.log('LAN PASS incl. tablet reconnect, touch, five shards and end credits')
} finally {
  await Promise.all([b.close(), second.close()])
  s.close()
}
