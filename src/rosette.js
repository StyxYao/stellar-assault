import * as T from 'three'
// Simulation uses a shared XY plane. Rebase each view onto its own camera-facing
// plane so that network peers retain identical lock and damage calculations.
let members = 0
const points = Array.from({ length: 5 }, () => new T.Vector3())
const boss = new T.Vector3(),
  eye = new T.Vector3(),
  shift = points.map(() => new T.Vector3())
const scale = (z) => 1 + 0.023 * z
let active = false,
  rad = 0
export function rosette(camera, g) {
  const b = g?.boss
  active = !!(g?.beyond && b?.guard && g.phase === 'run')
  members = 0
  if (!active) return
  camera.updateMatrixWorld()
  boss.set(b.x * scale(b.z), b.y * scale(b.z), -b.z)
  eye.copy(boss).applyMatrix4(camera.matrixWorldInverse)
  rad = Math.min(9.9, -eye.z * 0.227 * Math.min(1, camera.aspect / 0.78))
  for (const o of g.actors)
    if (o.echo !== undefined) {
      members++
      const i = o.echo,
        u = Math.atan2(o.y - b.y, o.x - b.x)
      const pos = points[i]
        .set(rad * Math.cos(u), rad * Math.sin(u), 0)
        .applyQuaternion(camera.quaternion)
        .add(boss)
      // Intersect the camera ray with the same z slab used by the flight model.
      pos.lerp(camera.position, (pos.z + o.z) / (pos.z - camera.position.z))
      shift[i].copy(pos).sub(new T.Vector3(o.x * scale(o.z), o.y * scale(o.z), -o.z))
    }
}
export function adjust(p, i, gain = 1) {
  if (active && i !== undefined) p.addScaledVector(shift[i], gain)
  return p
}
export function ringError(camera, w, h) {
  if (!active || members !== 5) return []
  const screen = (p) => {
    const a = p.clone().project(camera)
    return new T.Vector2(w * a.x * 0.5, h * a.y * 0.5)
  }
  const c = screen(boss),
    list = points.map((p) => screen(p).sub(c))
  return list.map((x, i) => x.distanceTo(list[0].clone().rotateAround(new T.Vector2(), i * Math.PI * 0.4)))
}
