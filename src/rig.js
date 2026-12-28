import { deploy27 } from './armature27.js'
import * as T from 'three'
import { Kit } from './models.js'
import { introLength } from './ops.js'
import { stagePose, transformJoint } from './duel25.js'
import { tell } from './encounters.js'
const sat = (x) => Math.max(0, Math.min(1, x))
const tau = 2 * Math.PI
const hinges = new WeakMap()
export function mechanize(m, b, g, opt, flare, dt = 1 / 60) {
  const s = g.stage,
    n = [4, 4, 4, 4, 12][s],
    t = b.t + introLength - (g.entry || 0)
  // Timers reset instantly on release. The hull keeps its momentum across the reset.
  const wound = 1 - b.hp / b.max,
    rage = sat((b.t - (b.enrageTime ?? b.t)) / 0.96)
  const targets = [
    b.stun ? 0 : tell(b),
    sat(1 - b.fire / 0.54),
    sat((wound - 0.43) * 18),
    sat((wound - 0.75) * 18),
  ]
  let state = hinges.get(m)
  if (!state || t < state.t - 0.05 || t - state.t > 0.18) {
    state = { t, values: targets.slice(), velocity: [0, 0, 0, 0] }
    hinges.set(m, state)
  }
  const delta = Math.min(0.06, dt)
  for (let i = 0; i < 4; i++) {
    const w = i < 2 ? (targets[i] > state.values[i] ? 34 : 18) : 12
    const y = state.values[i] - targets[i],
      v = state.velocity[i],
      e = Math.exp(-w * delta)
    const c = (v + w * y) * delta
    state.values[i] = targets[i] + (y + c) * e
    state.velocity[i] = (v - w * c) * e
  }
  state.t = t
  const [charge, fire, first, last] = state.values,
    drive = charge * charge + 0.42 * rage
  const speed = opt.calm ? 0.26 : 1
  const socket = m.children[0]
  if (!socket.children.length) {
    for (let i = 0; i < n; i++) {
      const pivot = new T.Group()
      const lamp = flare([0xff3c28, 0xd449ff, 0xff6d20, 0xffbf31, 0x68eaff][s], 1)
      const ember = flare(0xff480c, 1)
      pivot.add(lamp, ember)
      socket.add(pivot)
    }
  }
  const pose = stagePose(m, b, g, opt.calm, rage)
  deploy27(socket, s, pose, t, charge, opt.calm)
  for (const o of m.children) {
    const j = o.userData.joint - 1
    if (!(j >= 0)) continue
    if (s === 0 && j === 4) {
      o.rotation.set(0.32, -t * 0.31 * speed, 0.1 * Math.sin(t * 0.42), 'XYZ')
      continue
    }
    const left = j % 2 === 1 ? -1 : 1
    const anchor = [
      [
        [3.28, 1.06 - 0.46 * left, 1.69],
        [1.61, -2.86, 0.94],
      ],
      [
        [4.44, 0.51, -0.36],
        [1.47, -2.76, 3.5],
      ],
      [
        [4.97, 2.27, 1.2],
        [2.36, -2.18, 3.24],
      ],
      [
        [4.12, 1.68, 0.34],
        [2.13, -1.07, 0.78],
      ],
    ][s]?.[j >> 1]
    const a = s === 4 ? (j * tau) / n : Math.atan2(anchor[1], anchor[0] * left)
    const x = Math.cos(a),
      y = Math.sin(a)
    const wave = Math.sin(2.2 * t * speed + 2 * a),
      side = x < 0 ? -1 : 1
    const broken = (wound > 0.46 && j === 1) || (wound > 0.78 && j === n - 1)
    const drift = (j === 1 ? first : j === n - 1 ? last : 0) * 0.36
    const open = 0.11 * wave + drive + [0.24, 0.55, 0.27, 0.84, 0.22][s] * fire
    const d = [open * 0.63, open * 0.38, 0.48 * open, 0.39 * open, 0.56 * drive][s]
    o.position.set(x * (d + drift), y * (d + drift), -0.23 * wave - 0.62 * drive + 0.39 * fire)
    o.rotation.set(
      y * (s === 2 ? 0.27 * open : 0.06 * open),
      -x * (s === 3 ? 0.32 * wave + 0.24 * drive : 0.095 * open),
      [open * 0.12, side * 0.14 * open, side * open * -0.11, side * 0.18 * wave, -0.47 * drive][s] +
        drift * 0.16,
    )
    const node = socket.children[j]
    if (s !== 4) {
      const secondary = j >= 2
      const phase = wave * (0.052 + 0.026 * s) + (secondary ? 0.17 : -0.095) * drive
      o.rotation.z = left * phase * (s === 2 ? 0.61 : 1.13)
      o.rotation.y = left * (0.047 * wave + 0.087 * drive)
      if (s === 0) {
        o.rotation.z *= 0.32
        o.position.multiplyScalar(0.57)
      }
      if (s === 3) {
        o.rotation.x += 0.17 * wave
        o.rotation.z = left * (0.058 * wave + (secondary ? -0.16 : 0.14) * drive)
      }
      if (s === 2) {
        // Rig the jaws and walking legs about their proximal joints. A broad
        // swing around the skull centre forced the teeth through the face.
        const beat = opt.calm ? 0 : Math.sin(t * 2.2 + (secondary ? .5 : 0))
        const spread = secondary
          ? .27 + .066*beat + .13*charge - .06*fire
          : -.025 + .045*beat + .037*charge
        o.rotation.set(secondary ? -.025*fire : .036*beat, 0, left*spread)
        o.position.set(0,0,0)
      }
      node.position.set(anchor[0] * left, anchor[1], anchor[2])
    } else {
      o.rotation.z = -drive * 0.21
      o.position.z = 0.14 * Math.cos(t + a * 4) + 0.51 * drive
      node.position.set(x * 5.41, y * 5.41, 1.23)
    }
    transformJoint(o, s, j, pose, opt.calm)
    node.position.applyEuler(o.rotation).add(o.position)
    node.children[0].scale.setScalar(0.48 + charge * 2.8 + 0.91 * fire + 2.7 * pose.flash + 0.49 * pose.power)
    node.children[1].scale.setScalar(broken ? (opt.calm ? 1.1 : 1.8 + 0.68 * Math.sin(t * 17 + j)) : 0)
  }
  return drive
}
// Independently pivoted control surfaces and two banks of thermal shutters.
export function equip(m, flare, color) {
  for (const side of [-1, 1]) {
    const kit = new Kit()
    for (let j = 0; j < 4; j++) {
      kit.box(0x243448, 0.15 * side * j, 0, 0.12 * j, 0.138, 0.07, 0.71, 0.05 * side)
      kit.box(color, 0.15 * side * j, 0.045, 0.2 + 0.12 * j, 0.082, 0.018, 0.23, 0, true)
    }
    const part = kit.done()
    part.name = 'vent'
    part.position.set(0.78 * side, 0.24, 0.62)
    part.add(flare(0xff6824, 0))
    m.add(part)
  }
}
export function animateShip(m, p, t, opt) {
  const flare = p.cloak > 0 ? 1 : 0,
    thrust = sat(p.dash),
    damage = sat(1 - (1.6 * p.hp) / p.max)
  for (const o of m.children) {
    if (o.name !== 'vent') continue
    const side = Math.sign(o.position.x)
    const flex =
      p.vx * 0.018 * side +
      0.11 * Math.cos(t * 3) +
      0.41 * flare +
      0.39 * thrust +
      0.25 * sat(p.charge || 0)
    o.rotation.set(-0.14 - flex, side * (-0.18 + flex * 0.45), side * (0.13 + 0.29 * flare))
    o.position.y = 0.245 + 0.08 * flex
    o.position.z = 0.59 + Math.min(0.22, p.fire) * 0.88
    const ember = o.children.at(-1)
    ember.position.set(0.22 * side, 0.17, 0.39 + 0.19 * Math.sin(t * 9))
    ember.scale.setScalar(damage * (opt.calm ? 1.4 : 2.46 + 0.64 * Math.sin(t * 26 + side)))
  }
}
