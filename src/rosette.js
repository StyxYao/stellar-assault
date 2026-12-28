import * as T from 'three'
// Simulation uses a shared XY plane. Rebase each view onto its own camera-facing
// plane so that network peers retain identical lock and damage calculations.
let members = 0
const points = Array.from({ length: 5 }, () => new T.Vector3())
const across = new T.Vector3(), vertical = new T.Vector3(), ray = new T.Vector3()
const cameraOrigin = new T.Vector3()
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
  across.set(rad/4.55,0,0).applyQuaternion(camera.quaternion)
  vertical.set(0,rad/4.55,0).applyQuaternion(camera.quaternion)
  cameraOrigin.copy(camera.position)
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

// A defeated seal disappears from actors before its pilot's first render.
// Reconstruct its last position even after the final seal clears active.
export function releaseOrigin(out, ally, camera) {
  const o = ally.origin28
  out.set(o.x * scale(o.z), o.y * scale(o.z), -o.z)
  eye.copy(out).applyMatrix4(camera.matrixWorldInverse)
  const r = Math.min(9.9, -eye.z * .227 * Math.min(1, camera.aspect / .78))
  eye.set(r * Math.cos(o.angle), r * Math.sin(o.angle), 0).applyQuaternion(camera.quaternion)
  out.add(eye)
  return out.lerp(camera.position, (out.z + ally.fromZ) / (out.z - camera.position.z))
}

// Project the full firing plane, including empty space, through the same
// basis as the five seals. No target search or changes to projectile physics.
export function firingPlane(v) {
  if(!active)return v
  const depth=-v.z, plane=-boss.z-8
  if(depth<=10 || depth>=plane+12)return v
  const k=depth<=plane ? T.MathUtils.smoothstep(depth,10,plane) :
    1-T.MathUtils.smoothstep(depth,plane,plane+12)
  const x=v.x/scale(depth)-boss.x/scale(-boss.z)
  const y=v.y/scale(depth)-boss.y/scale(-boss.z)
  ray.copy(boss).addScaledVector(across,x).addScaledVector(vertical,y)
  ray.lerp(cameraOrigin,(ray.z+depth)/(ray.z-cameraOrigin.z))
  return v.lerp(ray,k)
}
