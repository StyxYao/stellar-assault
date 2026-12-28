import assert from 'node:assert/strict'
import { Flight } from '../src/sim.js'
import { MINI_WARN_LEAD, miniHp, miniBossReference } from '../src/miniboss.js'
import { radioTimes, omenTime } from '../src/story.js'

const dt = 1 / 60
// Follow targets with real primary fire. Grace keeps a missed dodge from
// ending this timing audit. Survival and full clears are tested in sim.mjs.
for (let stage = 0; stage < 5; stage++) {
  const parts = new Set(), lines = [], warnings = [], fights = [], volleys = []
  let hazards = 0
  const g = new Flight({ stage, cinema: true }, (kind, data) => {
    if (kind === 'voice') lines.push(data.line)
    if (kind === 'warning' && data.type === stage) hazards++
    if (kind === 'miniWarn') warnings.push(g.timer)
    if (kind === 'miniGroup') fights.push({ start: g.timer })
    if (kind === 'miniDown') volleys.push(data.volley)
    if (kind === 'miniClear') fights.at(-1).duration = g.timer - fights.at(-1).start
  })
  assert.equal(g.spawnTime, 360)
  const schedule = g.miniRun.schedule
  assert.deepEqual(schedule.map(e => Math.round(e.at)), stage === 4 ? [180, 198, 216] : [198])
  assert.equal(radioTimes(g)[4], omenTime(g))
  assert.ok(omenTime(g) - schedule.at(-1).at > 30)
  g.team[0].grace = 500
  for (let frame = 0; frame < 60 * 390 && !g.boss; frame++) {
    const minis = g.actors.filter(a => a.mini && a.hp > 0)
    if (minis.length === 2) {
      const [left, right] = minis
      assert.ok(right.x - left.x > left.r + right.r)
    }
    const target = minis[0] ?? g.actors.filter(a => a.z > 4).sort((a,b) => a.z - b.z)[0]
    g.step(dt, [{ tx: target?.x, ty: target?.y }])
    parts.add(g.movement)
  }
  assert.ok(g.boss && g.timer >= 360 && g.timer <= 360 + dt + 1e-8)
  assert.equal(g.boss.t, 0)
  assert.deepEqual([...parts], [0, 1, 2, 3, 4, 5])
  assert.deepEqual(lines, [3*stage, 24+2*stage, 3*stage+1, 25+2*stage, 3*stage+2])
  assert.ok(hazards >= 10 && g.wave >= 60)
  assert.equal(warnings.length, schedule.length)
  assert.equal(fights.length, schedule.length)
  assert.ok(volleys.every(n => n >= 2))
  for (const [i, fight] of fights.entries()) {
    assert.ok(fight.start - warnings[i] >= MINI_WARN_LEAD - 1e-8)
    // A previous pair may still be alive at the next call time. Never skip
    // the full warning interval and never overlap two encounters.
    const previous = fights[i - 1]
    const ready = previous ? previous.start + previous.duration + MINI_WARN_LEAD : 0
    assert.ok(Math.abs(fight.start - Math.max(schedule[i].at, ready)) < 3 * dt + 1e-8)
    assert.ok(fight.duration > 5 && fight.duration < 35)
  }
  const t = g.timer
  g.step(dt)
  assert.equal(g.timer, t, 'boss entrance is separate from the approach clock')
  console.log('Stage', stage + 1, g.wave, 'waves, mini seconds', fights.map(f => +f.duration.toFixed(2)))
}

// Capture a real transmitted host frame without a browser or a live server.
globalThis.location = { protocol: 'http:', pathname: '/' + 'a'.repeat(32) + '/host', host: 'localhost' }
globalThis.document = { createElement: () => ({}), body: { append() {} } }
let socket, frame
globalThis.WebSocket = class {
  constructor() { socket = this }
  readyState = 1
  bufferedAmount = 0
  send(data) { frame = JSON.parse(data).game }
}
const { connect, transmit } = await import('../src/link.js')
connect(() => {}, () => {})
socket.onmessage({ data: '+' })
for (let stage = 0; stage < 5; stage++) {
  const g = new Flight({ stage, codes: [0, 3] })
  g.nextWave = Infinity
  for (const e of g.miniRun.schedule) {
    g.timer = e.at - MINI_WARN_LEAD
    g.step(dt)
    g.timer = e.at
    g.step(dt)
    assert.ok(transmit(g.timer * 1000 + stage * 360000, { state: 'play', game: g }))
    assert.equal(frame.spawnTime, 360)
    assert.ok(Math.abs(frame.timer - g.timer) < 0.001)
    assert.deepEqual(frame.actors.map(a => a.miniType), e.types)
    for (const a of frame.actors) {
      assert.equal(a.max, miniHp(g, e))
      assert.ok(a.max > miniBossReference(g) * (stage === 4 ? [0.105, 0.12, 0.135][e.group] : 0.24))
      assert.ok(a.miniScale >= 1.2 && Math.abs(a.r - 1.68 * a.miniScale) < 0.001)
    }
    for (const a of g.actors) g.hit(a, a.max)
    assert.equal(g.miniRun.lastClear.group, e.group)
  }
}
console.log('PASS six-minute chapters, dialogue, hazards, interceptors, co-op snapshots and boss entrance')
