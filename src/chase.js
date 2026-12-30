import { transit36 } from './transit36.js'
import { director35, manualUntil35 } from './director35.js'
export const views = ['右后方 · 斜俯', '左后方 · 斜俯', '高位俯视', '正后方']
const presets = [
  [4.95, 6.45],
  [-4.95, 6.45],
  [0.3, 8.65],
  [0, 2.1],
]
const damper = (a, b, t, rate) => a + (b - a) * (1 - Math.exp(-rate * t))
let rig = null
export function chase(camera, g, dt, opt, shake, route = null) {
  const alive = g.team.filter((p) => p.hp > 0),
    p = alive[0] || g.team[0],
    coop = alive.length > 1
  const base = presets[opt.view] || presets[0]
  const wide = Math.min(1, camera.aspect / 1.56),
    d = (coop ? 16.4 : 10.55) / wide
  const v = coop ? (p.vx + alive[1].vx) * 0.5 : p.vx
  // Keep the control plane below the lowest seal. At phone aspect ratios
  // backing up alone collapses parallax between the ship and the boss.
  const portrait = Math.max(0, Math.min(1, (1.08 - camera.aspect) / 0.62))
  // Ride lower with the pursuit wing. Pull up to read a broken deck or a
  // braking turn. Preserve the chosen shoulder, high and rear silhouettes.
  const flying = route?.active && !opt.calm && !g.boss && !g.beyond && !g.orbit
  // A manual shoulder change takes priority until the next scripted move.
  const continuing = rig && rig.stage === g.stage && g.timer >= rig.timer
  const manualUntil = continuing ? (opt.view !== rig.view ? manualUntil35(g.timer,g.stage) : rig.manualUntil) : 0
  const [sx, sy] =
    flying && opt.autoView !== false && g.timer >= manualUntil
      ? director35(g.stage, g.timer, base, wide,manualUntil)
      : base
  const gain = flying ? wide * (coop ? 0.54 : 1) : 0
  const dive = gain ? route.run * gain : 0
  const reveal = gain ? (0.46 * route.split + Math.max(0, -route.speed / 15)) * gain : 0
  const gate = flying ? transit36(g) : null
  // Separate the optical impulse from camera shake. The shoulder stays
  // locked during the crossing, even for a manually chosen viewpoint.
  const thrust = gain ? gate.surge * gain : 0
  const lag = gain ? gate.lag * gain : 0
  const target = {
    travel: 0.84 * reveal - 0.78 * dive + .38*thrust - .17*lag,
    zoom: gain ? route.sprint * 6.8 * gain + reveal * 1.2 + gate.aim*1.26*gain : 0,
    turn: gain ? -route.yaw * 0.43 * gain : 0,
    climb: gain ? route.rise * 0.4 * gain : 0,
    tilt: opt.shake && gain ? route.bank * gain : 0,
    offset28: g.beyond ? portrait * portrait * (3 - 2 * portrait) : 0,
    // During the crystal encounter the choice between two opposite
    // apertures must stay visible even when one pilot dives towards the core.
    // Ease back to normal pursuit when the fusion sequence takes over.
    paired: !coop && g.beyond && g.boss?.crystal ? 1 : 0,
    cx: coop ? 0 : p.x * 0.76,
    cy: coop ? 0 : p.y * 0.81,
    side: sx * (coop ? 0.62 : 1) * wide * (1 - 0.22 * dive + 0.08 * reveal),
    up: sy * (coop ? 1.07 : 1) * (1 - 0.14 * dive + 0.075 * reveal),
    bank: opt.shake ? v * -0.0042 : 0,
    boost: Math.max(...g.team.map((x) => (x.z || 0) / 10)),
    roll: Math.max(...g.team.map((x) => Math.sin((Math.PI * x.roll) / 0.41))),
    depth: coop ? 0 : p.z || 0,
  }
  if (!rig || rig.stage !== g.stage || g.timer < rig.timer || rig.coop !== coop || rig.wide !== wide)
    rig = { ...target, stage: g.stage, coop, wide }
  rig.view = opt.view
  rig.manualUntil = manualUntil
  rig.timer = g.timer
  for (const k of Object.keys(target))
    rig[k] = damper(rig[k], target[k], dt, k === 'paired' ? 5 : k === 'side' || k === 'up' ? 6 : k === 'roll' ? 21 : 12)
  const lift =
    !g.beyond && g.boss ? [0.193, 0.065, 0.062, 0.12, 0.065][g.stage] * wide * (coop ? 0.64 : 1) : 0
  rig.lift = damper(rig.lift ?? lift, lift, dt, 5.7)
  const { side, up, boost, roll, paired } = rig
  const cx = rig.cx * (1 - .64 * paired)
  const cy = rig.cy * (1 - .78 * paired)
  const bank = rig.bank * (1 - .55 * paired)
  const depth = rig.depth * (1 - paired)
  const alt = up * (wide < 1 ? 1 + (1 - wide) * 0.4 : 1)
  const high = Math.max(0, (up - 6.9) / 1.75),
    z = d - depth * 0.65 + high * 1.6 + rig.travel + 2.7 * paired
  const yaw = Math.atan2(side, d * (coop ? 1.44 : 2.47))
  let pitch = Math.atan2(alt, (d + high * 1.65) * (coop ? 1.63 : 2.08)) - 0.009 * cy * wide
  const rise28 = rig.offset28 * d * (coop ? 0.54 : 0.43)
  if (rise28 > 0) {
    const centre = Math.atan2(alt + rise28 + cy, z + 36)
    const pilot = Math.atan2(alt + rise28 + (coop ? 0 : cy * 0.1), z + depth)
    pitch += rig.offset28 * ((centre + pilot) * 0.5 + 0.031 - pitch)
  }
  pitch += .101 * wide * paired
  rig.lens = damper(rig.lens ?? high, high, dt, 0.78)
  camera.fov = (coop ? 57 : 55) + rig.lens * 6 + (opt.shake ? 3.8 * boost + 3.8 * roll : 0)
  rig.clock = (rig.clock || 0) + dt
  const a = rig.clock
  camera.position.set(
    cx + side + (0.28 * Math.sin(67 * a) + 0.15 * Math.sin(104 * a)) * shake,
    cy +
      alt +
      rise28 -
      rig.lift * (d - depth * 0.65) * 0.86 +
      (0.31 * Math.sin(81 * a) + 0.12 * Math.sin(46 * a)) * shake,
    z,
  )
  camera.rotation.set(-pitch + rig.lift + (g.beyond ? 0.067 * wide : 0), yaw, bank, 'YXZ')
  // Orbit the control plane. Rotating in place sweeps the pilot across
  // the screen on every bend, particularly when using a narrow viewport.
  camera.position.x += z * Math.sin(rig.turn)
  camera.position.y -= z * Math.sin(rig.climb)
  camera.rotation.z += rig.tilt
  camera.rotation.x += rig.climb
  camera.rotation.y += rig.turn
  camera.fov += rig.zoom + lensImpulse37(thrust,lag,gain ? gate.kick44 * gain : 0)
  return [cx, cy]
}
// This optical cue is evaluated directly on campaign time. Smoothing it
// with flight inertia would shift the peak away from the contact flash.
export const lensImpulse37=(surge,lag,kick=0)=>10.6*surge-1.56*lag+5*kick
export function resetRig() {
  rig = null
}
