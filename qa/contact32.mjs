// Impact clocks are measured against live damage, without using the forecast
// to decide when a trajectory hits. Keep rollback, focus and timing gate in sync.
import assert from 'node:assert/strict'
import { Flight, depthAt, rollThreat, rollGate } from '../src/sim.js'
import { rollSignal } from '../src/guide27.js'

function rig(depth = 0, dash = 0, slow = 0) {
  const g = new Flight({ codes: [0], cinema: false })
  g.nextWave = Infinity
  g.slow = slow
  const p = g.team[0]
  Object.assign(p, { grace: 0, fire: 4, dash, depth })
  p.z = depthAt(p)
  return [g, p]
}

function firstDamage(g, hz = 480) {
  for (let i = 1; i <= hz; i++) {
    g.step(1 / hz)
    if (g.damage) return i / hz
  }
  return Infinity
}

// A diagonal shot misses the centre disc yet hits the front of the cylinder.
for (const hz of [30, 60, 120]) {
  const [g, p] = rig()
  g.shoot({ x: -7, y: 0, z: 12 }, .76, 0, 20)
  const forecast = rollThreat(g, p)
  assert(Math.abs(forecast.contact - .566) < 1e-6)
  assert(Math.abs(firstDamage(g, hz) - forecast.contact) <= 1 / hz)
}

// The first 34 ms inside the gate used to be unavailable on a 20-unit shot.
for (const lead of [.256, .264]) {
  const [g, p] = rig()
  g.shoot({ x: 0, y: 0, z: 20 * lead + .68 }, 0, 0, 20)
  const state = rollSignal(g, p)
  assert.equal(state.state === 'now', lead < rollGate)
  g.step(1 / 60, [{ roll: true }])
  assert.equal(g.evades, Number(lead < rollGate))
}

// On return from a boost, moving the ship one frame ahead of the shot
// could reject a button press during an already lit perfect window.
for (const hz of [30,60,120]) {
  const [g,p] = rig(0,.29)
  g.shoot({x:0,y:0,z:5.9},0,0,20)
  assert.equal(rollSignal(g,p).state, 'now')
  g.step(1/hz,[{ roll:true }])
  assert.equal(g.evades,1)
}

// An earlier shot consumed by protection must not silence a later live one.
for (const protect of ['odT', 'cloak', 'grace']) {
  for (const order of [[.30,.40], [.40,.30]]) {
    const [g, p] = rig()
    p[protect] = .32
    for (const t of order) g.shoot({ x: 0, y: 0, z: t * 20 + .68 }, 0, 0, 20)
    const signal = rollSignal(g, p)
    assert(signal.warning)
    assert(Math.abs(signal.threat.contact - .40) < 1e-6)
    assert(Math.abs(firstDamage(g) - .40) < .003)
  }
}

// Crossing after ignition. Starts outside the map bolt's impact disc.
for (const t of [.20, -.01]) {
  const [g, p] = rig()
  g.beams = [{ type: 2, x: 0, y: 1.2, r: 1, t, life: .3, angle: 0 }]
  const signal = rollSignal(g,p)
  assert(signal.warning)
  assert(Math.abs(firstDamage(g) - signal.threat.contact) < .003)
}

let caught = 0, safe = 0, error = 0
for (const depth of [0,4])
  for (const dash of [0,.48,1.8])
    for (const slow of [0,.2])
      for (const typeId of [0,7])
        for (const tx of [0,.7,1.15])
          for (const x of [-2.2,0,1.8]) {
            const [g, p] = rig(depth,dash,slow)
            g.shoot({ x, y: .2, z: 13, typeId }, tx, 0, 24)
            const expected = rollThreat(g,p)
            assert.equal(rollThreat(g,p,true), !!expected?.active)
            const hit = firstDamage(g)
            const meta = JSON.stringify({ depth, dash, slow, typeId, tx, x, expected, hit })
            if (hit === Infinity) {
              assert(!expected,meta)
              safe++
            } else {
              const diff = Math.abs(hit - expected?.contact)
              assert(diff < .005, meta)
              error = Math.max(error,diff)
              caught++
            }
          }
assert(caught > 20 && safe > 20)
console.log('PASS hull entry, late map crossing, gate, protected volleys and swept shots', {caught,safe,error})
