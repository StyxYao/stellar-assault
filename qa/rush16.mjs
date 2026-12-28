import { introLength } from '../src/ops.js'
import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'

const frames = (g, n, controls = []) => {
  for (let i = 0; i < n; i++) g.step(1 / 60, controls)
}
const near = (a, b) => Math.abs(a - b) < 1e-6
for (const opts of [{}, { practice: true }, { mode: 1, practice: true, drill: 1 }, { mode: 1, training: true }]) {
  const g = new Flight(opts)
  assert.equal(g.team[0].level, opts.drill === 1 ? 5 : 1)
  assert.equal(g.rush, false)
}
{
  const g = new Flight({ mode: 1, practice: true, range: true })
  assert.equal(g.team[0].level, 5)
  assert.equal(g.rush, false)
}

// A stage and each rift regeneration get their own timed deliveries. Verify
// solo and co-op, including two pilots flying directly on top of each other.
for (const codes of [[0], [3, 6]]) {
  const events = []
  const g = new Flight({ mode: 1, codes, cinema: false }, (k, o) => {
    if (k === 'pickup') events.push(o)
  })
  assert.ok(g.team.every(p => p.level === 4))
  for (let leg = 0; leg < 7; leg++) {
    if (leg < 5) frames(g, 91)
    const b = g.boss
    assert.equal(b.fractal === true, leg >= 5)
    g.team.forEach(p => { p.x = 0 })
    events.length = 0
    frames(g, 180)
    assert.equal(g.wave, 0)
    assert.equal(events.length, codes.length)
    for (const p of g.team) {
      const item = events.find(a => a.slot === p.slot)
      assert.equal(item.kind, 'power')
      assert.equal(item.supplySlot, p.slot)
      assert.equal(item.level, Math.min(8, leg + 5))
      assert.equal(p.level, item.level)
    }
    if (leg === 6) for (const a of [...g.actors]) if (a.node) g.hit(a, a.max * 2)
    g.hit(b, b.max * 20)
    if (leg < 4) {
      frames(g, 140)
      assert.equal(g.phase, 'clear')
      g.next(1)
    }
  }
  frames(g, 140)
  assert.equal(g.phase, 'won')
}

// Test the bounded follow-up schedule independently of aim and boss DPS.
{
  const g = new Flight({ mode: 1, codes: [0, 3] })
  g.spawnBoss()
  const [a, b] = g.team
  a.hp--
  for (let i = 0; i < 8; i++) {
    g.drops = []
    g.boss.t = 7 * i
    g.rushSupply(g.boss)
    g.rushSupply(g.boss)
    assert.equal(g.drops.length, i === 7 ? 0 : 2)
    if (i === 7) break
    assert.equal(g.drops[0].kind, ['power', 'spread', 'repair', 'flux', 'laser', 'repair', 'repair'][i])
    assert.equal(g.drops[1].kind, ['power', 'spread', 'flux', 'flux', 'laser', 'flux', 'flux'][i])
    assert.equal(g.drops[0].supplySlot, a.slot)
    assert.equal(g.drops[1].supplySlot, b.slot)
  }
}

// Stage and rift retries restart the delivery clock without banking
// partial upgrades earned on a failed attempt.
{
  const g = new Flight({ mode: 1, stage: 4, cinema: true })
  for (let leg = 4; leg < 7; leg++) {
    if (leg === 4) frames(g, 91)
    assert.ok(g.boss)
    const level = g.team[0].level
    if (leg === 4) frames(g, Math.round(60 * introLength))
    frames(g, 350)
    assert.equal(g.team[0].level, level + 1)
    g.phase = 'lost'
    g.retry()
    assert.equal(g.phase, 'run')
    assert.equal(g.team[0].level, level)
    if (leg === 4) frames(g, Math.round(60 * introLength))
    frames(g, 450)
    assert.equal(g.team[0].level, level + 1)
    if (leg === 6) break
    g.hit(g.boss, g.boss.max * 20)
    assert.equal(g.phase, 'rift')
    for (let i = 0; i < 1200 && g.phase === 'rift'; i++) frames(g, 1)
    assert.equal(g.phase, 'run')
  }
}

// Switching weapons preserves the upgraded damage budget, including
// over-cap modifications. Test the actual first volley, not just the HUD.
for (let code = 0; code < 9; code++) {
  const g = new Flight({ codes: [code] })
  g.nextWave = Infinity
  const p = g.team[0]
  p.level = 8
  p.over = 1.12
  const actor = g.uidFor({ hp: 1000, dummy: true, t: 0, x: 0, y: 0, z: 35, r: 1 })
  g.actors.push(actor)
  const base = (5 + (p.type === 0 ? p.variant : 0)) * 1.8 * p.over *
    (p.type === 0 ? [1, 1.2, 1.4][p.variant] : 1)
  for (const [kind, weapon] of [['laser', 2], ['missile', 3], ['spread', 1]]) {
    g.drop(kind, p.x, p.y, 1)
    frames(g, 1)
    assert.equal(p.weapon, weapon)
    assert.equal(p.level, 8)
    assert.equal(p.beam, null)
    g.shots = []
    const hp = actor.hp
    frames(g, 1)
    if (weapon === 2) assert.ok(near(hp - actor.hp, base / (5 + (p.type === 0 ? p.variant : 0)) * 5 * 0.455))
    else {
      const main = g.shots.filter(s=>!s.wing)
      const wing = g.shots.filter(s=>s.wing)
      assert.ok(near(main.reduce((n,s)=>n+s.damage,0),base*(weapon===3?2.12:1.2)))
      assert.equal(wing.length,p.type===0?4:0)
      assert.ok(wing.every(s=>near(s.damage,main[0].damage*.3)))
    }
  }
}
{
  const g = new Flight({ codes: [6, 0] })
  const [a, b] = g.team
  a.x = b.x = 0
  g.phantomClones(a, 1)
  g.drop('power', 0, 0, 1, 0)
  g.drop('laser', 0, 0, 1)
  frames(g, 1, [{ weaponLock: true }, {}])
  assert.equal(a.clones[0].power, 2)
  assert.equal(a.weapon, 0)
  assert.equal(b.weapon, 2)
  assert.equal(b.level, 1)
  frames(g, 1)
  assert.equal(a.weaponLock, true)
  frames(g, 1, [{ weaponLock: false }])
  assert.equal(a.weaponLock, false)
}
{
  // Over-cap upgrade applies to both charged and copied fire.
  const g = new Flight({ codes: [3, 6] })
  const [a, b] = g.team
  a.level = b.level = 8
  const base = g.aegisNormalDps(a)
  a.over = 1.12
  assert.ok(near(g.aegisNormalDps(a), base * a.over))
  g.phantomClones(b, 1)
  const fire = () => {
    g.shots = []
    g.fireClone(b, b.clones[0])
    return g.shots.reduce((n, o) => n + o.damage, 0)
  }
  const copy = fire()
  b.over = 1.12
  assert.ok(near(fire(), copy * b.over))
}
{
  let cleared = -1
  const g = new Flight({}, (k, o) => { if (k === 'bomb') cleared = o.cleared })
  g.shots = [{ hostile: true }, { hostile: true }, { hostile: true, dead: true }, {}]
  g.useBomb(g.team[0])
  assert.equal(cleared, 2)
  assert.equal(g.shots.length, 1)
}
console.log('PASS rush supply and checkpoints, all 9 loadouts, cross-weapon damage, co-op and bomb tally')
