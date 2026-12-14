import * as T from 'three'
import { scaleAt } from './sim.js'
// Cache hull triangles by their original position. Board-side and fore/aft sections
// inherit the unit's motion, then coast with different angular velocities.
export function wrecks(world, model) {
  const bins = new Map(),
    pool = []
  function split(k) {
    if (bins.has(k)) return bins.get(k)
    const chunks = Array.from({ length: 6 }, () => new T.Group())
    for (const part of model(k).children) {
      if (!part.isMesh) continue
      const pos = part.geometry.attributes.position,
        idx = chunks.map(() => [])
      for (let j = 0; j < pos.count; j += 3) {
        const x = (pos.getX(j) + pos.getX(j + 1) + pos.getX(j + 2)) / 3
        const z = pos.getZ(j) + pos.getZ(j + 1) + pos.getZ(j + 2)
        idx[(x < -0.4 ? 0 : x > 0.4 ? 2 : 1) + (z > 0 ? 3 : 0)].push(j, j + 1, j + 2)
      }
      idx.forEach((indices, j) => {
        if (!indices.length) return
        const geometry = new T.BufferGeometry()
        for (const [name, attr] of Object.entries(part.geometry.attributes))
          geometry.setAttribute(name, attr)
        geometry.setIndex(indices)
        chunks[j].add(new T.Mesh(geometry, part.material))
      })
    }
    const root = new T.Group()
    root.add(...chunks)
    bins.set(k, root)
    return root
  }
  return {
    add(o, settings) {
      if (!settings.quality || settings.calm || o.big || o.node || !(o.kind >= 0 && o.kind <= 3)) return
      const f = scaleAt(o.z),
        design = o.kind + 4 * (o.typeId || 0)
      let item = pool.find((p) => !p.root.visible && p.type === design)
      if (!item) {
        item = { root: split(design).clone(), type: design }
        const same = pool.filter((p) => p.type === design)
        if (same.length >= 2) item = same[0].age > same[1].age ? same[0] : same[1]
        else {
          pool.push(item)
          world.add(item.root)
        }
      }
      const m = item.root
      m.visible = true
      item.age = 0
      item.start = new T.Vector3(o.x * f, o.y * f, -o.z)
      item.drift = new T.Vector3((o.vx || 0) * 0.4, (o.vy || 0) * 0.38, Math.min(18, Math.abs(o.vz || 9)))
      item.seed = o.id ?? 0
      m.scale.setScalar(f * (o.kind === 2 ? 1.21 : 0.83))
      m.rotation.set(0.15, 0.14 * Math.sin((o.t || 0) * 2), Math.sin((o.t || 0) * 2 + (o.seed || 0)) * 0.52)
    },
    draw(dt, reset) {
      for (const data of pool) {
        const m = data.root
        if (!m.visible) continue
        const t = data.age
        data.age += dt
        if (reset || t > 1.17) {
          m.visible = false
          continue
        }
        m.position.copy(data.start).addScaledVector(data.drift, t)
        m.children.forEach((obj, j) => {
          const age = Math.max(0, t - 0.035 * (j % 3)),
            r = (1 - Math.exp(-2.6 * age)) * 0.385
          const k = j * 2.41 + data.seed
          obj.position.set(
            (((j % 3) - 1) * 5.6 + Math.cos(k) * 2) * r,
            Math.sin(k) * r * 6 - 1.17 * t * t,
            (j < 3 ? -1 : 1) * r * 4,
          )
          obj.rotation.set(age * Math.cos(k) * 4, age * 3.7 * Math.sin(k), age * (j % 2 ? -2.5 : 2.5))
          obj.scale.setScalar(Math.min(1, Math.max(0.001, (1.17 - t) * 2.18)))
        })
      }
    },
  }
}
