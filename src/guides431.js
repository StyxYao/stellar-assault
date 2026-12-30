import { attitude33, bend33 } from './corridor33.js'
import * as T from 'three'
import { arc } from './route19.js'
import { detouring431, lead431, lock431, relay431 } from './detour431.js'
import { ease36 } from './transit36.js'

// Two rows of in-world marker lamps. The unused branch peels outwards,
// the chosen row settles into the new lane and is left behind in depth.
export function guides431(world) {
  const shape = new T.BoxGeometry(),
    metal = new T.MeshStandardMaterial({
      color: 0x5d7485,
      roughness: 0.42,
      metalness: 0.69,
    })
  const light = new T.MeshBasicMaterial({ toneMapped: false })
  const plates = new T.InstancedMesh(shape, metal, 96),
    lamps = new T.InstancedMesh(shape, light, 192)
  const root = new T.Group(),
    base = new T.Object3D(),
    arm = new T.Object3D(),
    tint = new T.Color()
  root.name = 'Relay forks'
  root.add(plates, lamps)
  root.visible = false
  world.add(root)
  for (const mesh of root.children) mesh.frustumCulled = false
  function bar(mesh, x, y, z, w, h, d, r) {
    arm.position.set(x, y, z)
    arm.rotation.z = r
    arm.scale.set(w, h, d)
    arm.updateMatrix()
    arm.matrix.premultiply(base.matrix)
    mesh.setMatrixAt(mesh.count, arm.matrix)
    if (mesh === lamps) mesh.setColorAt(mesh.count, tint)
    mesh.count++
  }
  function draw(g, route, calm) {
    root.visible = !!detouring431(g)
    if (!root.visible) return
    const age = g.timer - 126,
      lock = g.timer - lock431,
      selected = g.detour431 || lead431(g)
    plates.count = lamps.count = 0
    for (const side of [-1, 1]) {
      const use = side === selected,
        split = ease36(lock / 1.4)
      for (let j = 0; j < 18; j++) {
        const dist = 182 + j * 10 - age * 35
        if (dist < -25 || dist > 230) continue
        arc(base, route, -dist)
        base.updateMatrix()
        const f = 1 + Math.max(0, dist) * 0.026
        const offset = use ? 3.6 + split * 5 : 3.6 + split * 31
        const x = side * offset * f,
          y = side * 1.28 * f - (use ? split * 3 : 0)
        const pulse = calm ? 1 : 0.78 + 0.22 * Math.cos(j * 1.1 - age * 7)
        tint.setHex(side < 0 ? 0x2ce8ff : 0xffa447).multiplyScalar((use ? 4.4 : 1.1) * pulse)
        for (const dir of [-1, 1]) {
          const a = -side * dir * 0.72
          bar(plates, x + dir * 0.54 * f, y, 0, 1.59 * f, 0.24 * f, 0.41 * f, a)
          bar(lamps, x + dir * 0.54 * f, y, 0.23 * f, 1.26 * f, 0.096 * f, 0.059 * f, a)
          bar(lamps, x + dir * 0.93 * f, y - side * 0.39 * f, -1.8 * f, 0.045 * f, 0.045 * f, 3.6 * f, 0)
        }
      }
    }
    // On the high line the mast lights answer the crew's three-two-one code.
    if (g.detour431 === 1) {
      let pulse = 0
      for (const at of relay431) pulse = Math.max(pulse, Math.exp(-Math.abs(at - lock) * (calm ? 6 : 14)))
      if (calm) pulse = 0.24 + 0.16 * pulse
      for (let j = 0; j < 5; j++) {
        const dist = 102 + 24 * j - lock * 35
        if (dist < -23) continue
        arc(base, route, -dist)
        base.updateMatrix()
        const x = (j % 2 ? 1 : -1) * 12,
          y = 2 + Math.sin(j * 2) * 2
        bar(plates, x, y - 8, 0, 0.68, 16, 0.86, 0)
        bar(plates, x, y, 0, 4, 0.58, 1.4, 0)
        tint.setHex(0xff9f35).multiplyScalar(0.5 + 8 * pulse)
        bar(lamps, x, y + 0.46, 0, 3.5, 0.26, 1.2, 0)
        bar(lamps, x, y - 2.4, 0.59, 0.18, 4.5, 0.14, 0)
      }
    }
    for (const mesh of root.children) mesh.instanceMatrix.needsUpdate = true
    if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true
  }
  lamps.setColorAt(0, tint)
  draw.root = root
  return draw
}

// The low-line passenger banks before the course does. This ship never enters
// the simulation's actor list, targeting code, collision pass or network state.
export function reflection431(g, entity, visitors, calm) {
  if (g.detour431 !== -1 || !detouring431(g)) return
  const u = (g.timer - lock431 - 0.18) / 4.86
  if (u < 0 || u >= 1) return
  const code = (g.team.find((p) => p.hp > 0) || g.team[0]).code
  const hull = entity('refraction36-' + code, () => visitors.get(code))
  const d = 5 + 75 * u * u,
    anticip = ease36((u - 0.13) * 3)
  const fade = ease36(7 * u) * ease36(4 * (1 - u))
  bend33(hull.position.set(-5.4 + 10.8 * anticip, 1.4 + Math.sin(u * 3.14) * 2, -d))
  attitude33(hull, d, 0.31 * Math.sin(u * 3.14), 0.04, calm ? 0 : 0.91 * Math.sin((u - 0.27) * 6.28))
  hull.scale.setScalar(1.13 + 0.61 * u)
  visitors.opacity(hull, fade * (calm ? 0.44 : 0.78))
}
