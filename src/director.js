import * as T from 'three'
import { sizes } from './capitals.js'
import { introLength } from './ops.js'
import { scaleAt } from './sim.js'
const tau = 2 * Math.PI
export function flyby(camera, game) {
  const u = 1 - game.entry / introLength
  const b = game.boss,
    f = scaleAt(b.z)
  const side = game.stage % 2 === 1 ? -1 : 1
  const yaw = side * (1.29 * (1 - u) ** 2 - 0.26 * u),
    r = ((8.8 + 12.4 * u) * f * sizes[game.stage]) / Math.min(1, camera.aspect / 1.42)
  const focus = new T.Vector3(b.x * f, b.y * f, -b.z)
  camera.fov = 54 - 9 * u
  camera.position
    .copy(focus)
    .add(new T.Vector3(Math.sin(yaw) * r, Math.sin((u - 0.18) * 3.25) * r * 0.225, Math.cos(yaw) * r))
  camera.lookAt(
    focus.x - (camera.aspect > 1.2 ? f * 1.6 * u : 0),
    focus.y + f * (game.stage === 2 ? -0.45 : 0.25),
    focus.z,
  )
  camera.rotateZ(0.14 * (1 - u) * side)
}
// Assign whole triangles to radial pieces once, retaining mesh normals, UVs and paint.
const cache = new Map()
function split(kind, source) {
  if (cache.has(kind)) return cache.get(kind)
  let chunks = Array.from({ length: 18 }, () => new T.Group())
  for (const m of source.children) {
    if (!m.isMesh) continue
    const src = m.geometry,
      attr = src.attributes.position,
      indices = chunks.map(() => [])
    for (let i = 0; i < attr.count; i += 3) {
      let x = 0,
        y = 0
      for (let j = i; j < i + 3; j++) {
        x += attr.getX(j)
        y += attr.getY(j)
      }
      const slot = Math.floor(((Math.atan2(y, x) + Math.PI) * 16) / tau) % 16
      indices[Math.hypot(x, y) < 4 ? 16 + (slot % 2) : slot].push(i, i + 1, i + 2)
    }
    indices.forEach((idx, i) => {
      if (!idx.length) return
      const geometry = new T.BufferGeometry()
      for (const [name, attribute] of Object.entries(src.attributes)) geometry.setAttribute(name, attribute)
      geometry.setIndex(idx)
      chunks[i].add(new T.Mesh(geometry, m.material))
    })
  }
  const g = new T.Group()
  g.add(...chunks)
  cache.set(kind, g)
  return g
}
export function fragments(b, source) {
  return split(b.kind, source).clone()
}
export function disassemble(b, m, t) {
  const f = scaleAt(b.z)
  m.position.set(b.x * f, b.y * f, -b.z)
  m.scale.setScalar(f * (b.fractal ? 1.08 : sizes[b.kind - 4]))
  for (let i = 0; i < 18; i++) {
    const o = m.children[i],
      a = ((i + 0.5) * tau) / 16 - Math.PI
    const age = Math.max(0, t - 0.03 * (i % 6)),
      speed = 3.2 + ((i * 17) % 7) * 0.9
    const r = age * speed * (0.66 + 0.63 * age)
    o.position.set(r * Math.cos(a), r * Math.sin(a), age * ((i % 3) - 1) * 6 + age * age * 3.4)
    o.rotation.set(age * Math.sin(i * 42) * 0.96, age * Math.cos(i) * 1.3, age * 0.45)
    o.scale.setScalar(Math.max(0.001, 1 - Math.max(0, age - 0.93) * 0.88))
  }
}
export function steadyRoll(a) {
  if (a.kind === 4) return Math.sin(a.t * 0.41) * 0.047
  return a.kind >= 4 && a.kind <= 7
    ? Math.sin(a.t * 0.57) * (a.kind === 6 ? 0.082 : 0.124)
    : a.t * 0.21 + Math.max(0, a.t - (a.enrageTime ?? a.t)) * 0.35
}
