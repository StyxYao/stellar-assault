export const views = ['右后方 · 斜俯', '左后方 · 斜俯', '高位俯视', '正后方']
const presets = [
  [4.95, 6.45],
  [-4.95, 6.45],
  [0.3, 8.65],
  [0, 2.1],
]
const damper = (a, b, t, rate) => a + (b - a) * (1 - Math.exp(-rate * t))
let rig = null
export function chase(camera, g, dt, opt, shake) {
  const alive = g.team.filter((p) => p.hp > 0),
    p = alive[0] || g.team[0],
    coop = alive.length > 1
  const [sx, sy] = presets[opt.view] || presets[0]
  const wide = Math.min(1, camera.aspect / 1.56),
    d = (coop ? 16.4 : 10.55) / wide
  const v = coop ? (p.vx + alive[1].vx) * 0.5 : p.vx
  const target = {
    cx: coop ? 0 : p.x * 0.76,
    cy: coop ? 0 : p.y * 0.81,
    side: sx * (coop ? 0.62 : 1) * wide,
    up: sy * (coop ? 1.07 : 1),
    bank: opt.shake ? v * -0.0042 : 0,
    boost: Math.max(...g.team.map((x) => (x.z || 0) / 10)),
    roll: Math.max(...g.team.map((x) => Math.sin((Math.PI * x.roll) / 0.41))),
    depth: coop ? 0 : p.z || 0,
  }
  if (!rig || rig.stage !== g.stage || g.timer < rig.timer || rig.coop !== coop || rig.wide !== wide)
    rig = { ...target, stage: g.stage, coop, wide }
  rig.timer = g.timer
  for (const k of Object.keys(target))
    rig[k] = damper(rig[k], target[k], dt, k === 'side' || k === 'up' ? 6 : k === 'roll' ? 21 : 12)
  const lift =
    !g.beyond && g.boss ? [0.193, 0.065, 0.062, 0.12, 0.065][g.stage] * wide * (coop ? 0.64 : 1) : 0
  rig.lift = damper(rig.lift ?? lift, lift, dt, 5.7)
  const { cx, cy, side, up, bank, boost, roll, depth } = rig
  const alt = up * (wide < 1 ? 1 + (1 - wide) * 0.4 : 1)
  const high = Math.max(0, (up - 6.9) / 1.75),
    z = d - depth * 0.65 + high * 1.6
  const yaw = Math.atan2(side, d * (coop ? 1.44 : 2.47))
  const pitch = Math.atan2(alt, (d + high * 1.65) * (coop ? 1.63 : 2.08)) - 0.009 * cy * wide
  camera.fov = (coop ? 57 : 55) + high * 6 + (opt.shake ? 3.8 * boost + 3.8 * roll : 0)
  rig.clock = (rig.clock || 0) + dt
  const a = rig.clock
  camera.position.set(
    cx + side + (0.28 * Math.sin(67 * a) + 0.15 * Math.sin(104 * a)) * shake,
    cy +
      alt -
      rig.lift * (d - depth * 0.65) * 0.86 +
      (0.31 * Math.sin(81 * a) + 0.12 * Math.sin(46 * a)) * shake,
    z,
  )
  camera.rotation.set(-pitch + rig.lift + (g.beyond ? 0.067 * wide : 0), yaw, bank, 'YXZ')
  return [cx, cy]
}
export function resetRig() {
  rig = null
}
