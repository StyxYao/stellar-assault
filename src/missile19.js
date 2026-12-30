import { bytes431 } from './bytes431.js'
import { bend33, curved33 } from './corridor33.js'
import * as T from 'three'
import { firingPlane } from './rosette.js'
import { scaleAt } from './sim.js'

const laneDir = new T.Vector3(), lanePos = new T.Vector3()
// Local +Z is the seeker's axis. One immutable, packed Blender mesh per rack.
export function dartMesh(uri) {
  const bytes = bytes431(uri.split(',')[1])
  if (!bytes.length || bytes.length % 36) throw Error('Invalid dart mesh')
  const view = new DataView(bytes.buffer),
    size = bytes.length / 4
  const positions = new Float32Array(size),
    colors = new Float32Array(size)
  const c = new T.Color()
  for (let i = 0, j = 0; i < bytes.length; i += 12, j += 3) {
    for (let k = 0; k < 3; k++) positions[j + k] = view.getInt16(i + 2 * k, true) / 30000
    c.setHex(view.getUint32(i + 8) >>> 8).toArray(colors, j)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}
export function missileRack(root) {
  const body = new T.InstancedMesh(
    dartMesh(ASSETS.dart20),
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.48,
      roughness: 0.27,
      side: T.DoubleSide,
    }),
    1024,
  )
  body.instanceMatrix.setUsage(T.DynamicDrawUsage)
  body.frustumCulled = false
  body.count = 0
  root.add(body)
  const ship = new T.Object3D(),
    axis = new T.Vector3(0, 0, 1),
    dir = new T.Vector3(),
    tip = new T.Vector3(),
    tail = new T.Vector3()
  let n = 0,
    frame = 0
  // At >380 total shots the dense wake pass is skipped. Two sets cover
  // complete rack turnover between frames, even before stale ids retire.
  const history = new Map()
  const free = Array.from({ length: 760 }, () => ({
    points: Array.from({ length: 8 }, () => new T.Vector3()),
  }))
  const retire = (path, id) => {
    if (path.frame !== frame) {
      history.delete(id)
      free.push(path)
    }
  }
  return {
    firstOrigin: () => body.count ? Array.from(body.instanceMatrix.array.subarray(12,15)) : null,
    add(m, g, line, amp, dense, calm = false) {
      if (n >= body.instanceMatrix.count) return
      const f = scaleAt(m.z),
        size = f * (m.wing ? .5 : 1) * (m.clone ? 0.76 : m.od ? 1.15 : 1 + 0.012 * (m.level || 1))
      dir
        .set(
          m.vx * f + (0.023 * m.x) * m.vz,
          m.vy * f + (0.023 * m.y) * m.vz,
          -m.vz,
        )
        .normalize()
      ship.position.set(m.x * f, m.y * f, -m.z)
      if (g.boss?.fractal && g.boss.guard) {
        tip.copy(ship.position).addScaledVector(dir, .2)
        firingPlane(ship.position)
        dir.copy(firingPlane(tip)).sub(ship.position).normalize()
      }
      if (curved33) {
        lanePos.copy(ship.position)
        laneDir.copy(dir)
        tip.copy(ship.position).addScaledVector(dir,.2)
        bend33(ship.position)
        dir.copy(bend33(tip)).sub(ship.position).normalize()
      }
      ship.quaternion.setFromUnitVectors(axis, dir)
      ship.scale.setScalar(size)
      ship.updateMatrix()
      body.setMatrixAt(n++, ship.matrix)
      if (curved33) {
        ship.position.copy(lanePos)
        dir.copy(laneDir)
      }
      tip.copy(ship.position).addScaledVector(dir, -0.63 * size)
      const kind = m.od ? (m.row ? 0 : 2) : m.row ? 0 : 1
      const throttle = calm ? 1.5 : 1.75 + 0.21 * Math.sin(g.timer * 24 + m.id)
      tail.copy(tip).addScaledVector(dir, -size * throttle)
      line(tail, tip, 0.32 * size, 12 + kind, Number(!!m.od), amp)
      if (g.shots.length > 380 || calm) return
      let path = history.get(m.id)
      if (!path) {
        path = free.pop()
        history.set(m.id, path)
        path.length = 0
      }
      const points = path.points
      if (!path.length || g.timer < path.t || points[path.head].distanceToSquared(tip) > 196) {
        path.head = 0
        path.length = 1
        points[0].copy(tip)
        path.t = g.timer
      }
      path.frame = frame
      if (g.timer - path.t > 0.018) {
        path.head = (path.head + 1) % 8
        points[path.head].copy(tip)
        if (path.length < 8) path.length++
        path.t = g.timer
      }
      const step = g.shots.length > 200 ? 3 : dense ? 1 : 2
      tail.copy(tip)
      for (let j = 1; j < path.length; j += step) {
        const k = j / 8,
          sample = points[(path.head + 8 - j) % 8]
        // Fade all the way to zero even before the ring fills. The last
        // interval may be shorter on lower quality settings.
        const strength = amp * (1 - (j === 1 ? 0 : j - step) / path.length) ** 2
        const ratio = j + step >= path.length ? 0 : ((1 - j / path.length) ** 2 * amp) / strength
        line(sample, tail, size * (0.16 + k * 0.27), 3 + kind, 1 - ratio, strength * 0.53)
        if (dense && g.shots.length < 160 && j % 3 === 1) {
          // Hot flecks follow the actual sampled turn, not the current heading.
          line(sample, tail, size * 0.08, m.od ? 15 : 16, 0, strength)
        }
        tail.copy(sample)
      }
    },
    finish() {
      history.forEach(retire)
      frame++
      body.count = n
      body.visible = !!n
      body.instanceMatrix.clearUpdateRanges()
      if (n) body.instanceMatrix.addUpdateRange(0, n * 16)
      body.instanceMatrix.needsUpdate = n > 0
      n = 0
    },
  }
}
