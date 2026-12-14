export function steer(g, gate = 102) {
  const o = g.orbit,
    p = g.team[0]
  const b = o.mode ? o.gates.find((a) => a.id === gate) : o.beacons.find((b) => b.capture < 1)
  if (!b) return {}
  const dx = b.pos.x - o.pos.x,
    dy = b.pos.y - o.pos.y,
    dz = b.pos.z - o.pos.z
  const delta = Math.atan2(dx, -dz) - o.yaw
  const x = Math.atan2(Math.sin(delta), Math.cos(delta)),
    y = Math.atan2(dy, Math.hypot(dx, dz)) - o.pitch
  const bound = (v) => Math.max(-1, Math.min(1, v)),
    d = Math.hypot(dx, dy, dz)
  return {
    x: bound(x * 2.9),
    y: bound(y * 3),
    trim: d < 14 || Math.abs(x) > 0.88 ? -1 : d > 65 ? 1 : 0,
    dash: d > 125 && Math.abs(x) + Math.abs(y) < 0.22,
    skill: o.mobs.filter((a) => a.hp > 0 && a.pos.distanceTo(o.pos) < 40).length > 1 && p.energy >= 100,
    roll: o.bolts.some((a) => a.enemy && a.pos.distanceTo(o.pos) < 7) && d > 25,
  }
}
