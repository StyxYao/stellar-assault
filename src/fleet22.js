import * as T from 'three'

// Stamped vanes in the same two draw calls as the hull. The light rail and
// titanium lip ride on the same hinge, independent of the object's bank.
const shadow = 0x0d1628,
  edge = 0xc3d7ea,
  alloy = 0x6c829b,
  gold = 0xf4bb68
const sat = (x) => Math.max(0, Math.min(1, x))
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
function press(k, light, paint, hinge = false) {
  const groups = new Map()
  function quad(a, b, c, d, color, hot = false) {
    const key = color + Number(hot) * 0x1000000
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  // Three cross-sections meeting at a raised ridge. Shoulder, dark cutback,
  // micro-bevel and coloured flank use different normals under the HDR probe.
  function vane(a, b, c, halfWidth, tint = paint, strip = light) {
    const dx = c[0] - a[0],
      dy = c[1] - a[1],
      r = halfWidth / Math.hypot(dx, dy)
    const ring = (p, w) =>
      [
        [-1, -0.35],
        [-0.89, 0.02],
        [-0.51, 0.39],
        [0.05, 0.66],
        [0.87, 0.13],
        [1, -0.12],
        [0.32, -0.65],
      ].map(([u, v]) => [p[0] - dy * r * u * w, p[1] + dx * r * u * w, p[2] + halfWidth * v * w])
    const colors = [shadow, edge, tint, alloy, edge, shadow, shadow]
    const root = ring(a, 0.46),
      mid = ring(b, 1),
      tip = ring(c, 0.018)
    for (const [p, q] of [
      [root, mid],
      [mid, tip],
    ]) {
      for (let j = 0; j < 7; j++) {
        const n = (j + 1) % 7
        quad(p[j], q[j], q[n], p[n], colors[j])
      }
      // Inset running light along the widest facet.
      if (strip) {
        const rail = (u, v) => {
          const w = lerp(lerp(p[3], p[4], u), lerp(q[3], q[4], u), v)
          w[2] += 0.008
          return w
        }
        quad(rail(0.13, 0.05), rail(0.13, 0.89), rail(0.52, 0.89), rail(0.52, 0.05), strip, true)
      }
    }
    quad(root[0], root[1], root[2], root[3], shadow)
    quad(root[0], root[3], root[4], root[5], alloy)
    groups.get(shadow).push(...root[0], ...root[5], ...root[6])
  }
  function finish() {
    for (const [key, points] of groups) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
      g.computeVertexNormals()
      k.add(g, key & 0xffffff, 0, 0, 0, 0, 0, 0, key >= 0x1000000)
      // Kit.done concatenates parts in insertion order per material.
      if (hinge) g.userData.hinge = true
    }
  }
  return { vane, quad, finish }
}

export function flightVanes(k, id, light, paint) {
  const { vane, finish } = press(k, light, paint, true)
  const family = [0, 1, 2, 3, 3, 1, 0, 2, 3, 0, 1, 2, 3, 2, 1][id]
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [side * x, y, z]
    if (family === 0) {
      vane(p(0.18, 0.14, 0.36), p(0.5, 0.31, 0.16), p(0.82, 0.78, -0.74), 0.16)
      vane(p(0.14, -0.03, 0.4), p(0.31, -0.21, 0.36), p(0.22, -0.53, 1.02), 0.11, edge, null)
    } else if (family === 1) {
      vane(p(0.13, 0.07, 0.42), p(0.48, 0.24, 0.29), p(1.16, 0.38, 0.68), 0.15, edge)
      vane(p(0.12, -0.12, 0.35), p(0.45, -0.28, 0.03), p(1.16, -0.8, -0.45), 0.11)
    } else if (family === 2) {
      vane(p(0.07, 0.17, 0.33), p(0.24, 0.39, 0.45), p(0.1, 0.82, 0.83), 0.144, gold)
      vane(p(0.18, -0.05, 0.42), p(0.46, -0.22, 0.42), p(0.22, -0.37, 1.01), 0.18)
    } else {
      vane(p(0.11, 0.19, 0.39), p(0.34, 0.33, 0.46), p(0.67, 0.54, 0.86), 0.19)
      vane(p(0.11, -0.11, 0.38), p(0.48, -0.29, 0.33), p(0.69, -0.61, -0.67), 0.19, alloy)
    }
  }
  finish()
}

// One relative position target per batch, never per instance. A vertex can
// only belong to one vane. All its facets, including the light, move
// around the socket together. The shader uses geometric flat normals.
export function equipRaider(k) {
  const root = k.done()
  for (const [batch, m] of root.children.entries()) {
    const g = m.geometry,
      p = g.attributes.position
    const moving = k.parts[batch].reduce(
      (n, a) => n + (a.userData.hinge ? a.attributes.position.count : 0),
      0,
    )
    const delta = new Float32Array(p.count * 3)
    for (let j = p.count - moving; j < p.count; j++) {
      const x = p.getX(j),
        y = p.getY(j),
        z = p.getZ(j),
        sign = Math.sign(x)
      const f = z - 0.35,
        u = Math.abs(x) - 0.16
      delta[3 * j] = sign * (0.67 * f - 0.2576 * u + 0.16)
      delta[3 * j + 1] = y * 0.14
      delta[3 * j + 2] = -0.67 * u - 0.2576 * f
    }
    g.morphTargetsRelative = true
    g.morphAttributes.position = [new T.BufferAttribute(delta, 3)]
    m.updateMorphTargets()
  }
  return root
}

export function poseFleet(m, a, stage, calm, quality) {
  if (a.fractal || a.echo !== undefined || a.node || a.arrayGun) return
  if (a.big) {
    if (!a.mini) scarHull(m, a, stage, !calm && quality)
    return
  }
  if (a.mini) return
  const hull = m.children[0]?.morphTargetInfluences
  if (!hull) return
  const motion = calm || !quality ? 0 : 1,
    t = a.t || 0
  const open = sat(1 - (a.fire ?? 2) / 0.68)
  const reverse = 1 - sat(t / 1.24)
  const recoil = (a.cracked ? 0.36 : 0) + 0.047 * Math.sin(t * 3.5 + (a.id || 0))
  const target = motion * sat(0.08 + open * open * 0.82 + reverse * reverse * 0.72 + recoil)
  // Decay against game time so a paused render cannot retract an actuator.
  const dt = t - (m.userData.fleetTime ?? t)
  m.userData.fleetTime = t
  const f = !motion || dt < 0 || dt > 0.28 ? target : Math.max(target, hull[0] * Math.exp(-dt * 8))
  hull[0] = m.children[1].morphTargetInfluences[0] = f
}
// Hull, glowing inlays and joint sockets must travel together. Only swap
// palettes on the visible limb; the shared blueprint and time echoes stay cold.
const states = new WeakMap()
function plateStates(part) {
  const base = part.material
  function make(gain, tone) {
    const mat = base.clone()
    mat.onBeforeCompile = base.onBeforeCompile
    mat.customProgramCacheKey = base.customProgramCacheKey
    mat.color.set(tone).multiplyScalar(gain)
    return mat
  }
  const levels = base.isMeshBasicMaterial
    ? [
        base,
        make(1.45, 0xffffff),
        make(2.18, 0xffffff),
        make(3.14, 0xfff7e1),
        make(0.095, 0xff4920),
        make(1.26, 0xff7325),
      ]
    : [base, base, base, base, make(0.53, 0xac6b52), base]
  if (base.isMeshStandardMaterial) {
    levels[5] = levels[4]
    levels[4].roughness = 0.94
    levels[4].metalness = 0.12
    levels[4].emissive.set(0x170402)
  }
  for (const material of levels) states.set(material, levels)
  return levels
}
function scarHull(m, a, stage, quality) {
  const n = stage === 4 ? 12 : 4
  const damage = 1 - a.hp / Math.max(1, a.max),
    remaining = a.beam ?? 10
  const charge = a.stun || remaining <= 0 ? 0 : sat(1 - remaining / 1.22)
  for (const part of m.children) {
    const joint = part.userData.joint
    if (!joint || joint > n || !part.isMesh) continue
    const burnt = (joint === 2 && damage > 0.46) || (joint === n && damage > 0.78)
    const seq = stage === 4 ? (joint - 1) / n : joint > 2 ? 0.38 : 0
    const intensity = burnt
      ? 4 + Number(quality && Math.sin(a.t * 6.3 + joint) + Math.sin(a.t * 4) > 0.6)
      : Math.round(3 * sat((charge - seq * 0.38) * 1.57))
    const levels = states.get(part.material)
    if (levels || intensity) part.material = (levels ?? plateStates(part))[intensity]
  }
}

export function sentryArmor(k, arm, id, light) {
  const paint = [0xc44b29, 0xbc761f, 0xc43269, 0x885225, 0x994cd6, 0x466592][id - 9]
  const body = press(k, light, paint),
    wing = press(arm, light, paint)
  const vane = wing.vane
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z]
    const offset = id === 10 ? 0.26 : 0
    const brow = (x, y, z) => p(x, y, z + offset)
    body.vane(brow(0.035, 0.11, 0.79), brow(0.26, 0.21, 0.85), brow(0.62, 0.04, 0.48), 0.13, edge)
    body.vane(
      brow(0.12, -0.03, 0.74),
      brow(0.23, -0.21, 0.81),
      brow(id === 12 ? 0.08 : 0.32, -0.52, 0.98),
      0.125,
      paint,
    )
    if (id === 9 || id === 10 || id === 12) {
      const d = id === 12 ? 0.46 : 0.63
      for (let l = 0; l < 3; l++) {
        const y = 0.13 + 0.096 * l
        body.vane(
          p(0.06, y, 0.61),
          p(0.24, y + 0.05, 0.55 - l * 0.06),
          p(d - 0.05 * l, y + 0.08, 0.22 - l * 0.07),
          0.056,
          l === 2 ? gold : shadow,
          l === 1 ? light : null,
        )
      }
    }
  }
  if (id === 9) {
    for (const s of [-1, 1]) {
      const p = (x, y, z) => [x, y * s, z]
      vane(p(0.29, 0.75, 0.21), p(0.94, 0.98, 0.42), p(1.58, 1.32, -0.24), 0.19, edge)
      vane(p(0.8, 0.15, 0.32), p(1.19, 0.39, 0.31), p(1.36, 1.18, 0.49), 0.16, paint)
      for (let j = 0; j < 4; j++) {
        const y = 0.06 + j * 0.135
        vane(
          p(1, y, 0),
          p(1.25, y + 0.11, 0.21),
          p(1.54 - j * 0.04, y + 0.27, -0.27),
          0.073,
          alloy,
          j === 0 ? light : null,
        )
      }
    }
  } else if (id === 10) {
    vane([0.43, 0.25, 0.3], [0.96, 0.55, 0.14], [1.64, 1.02, -0.68], 0.29, paint)
    vane([0.45, -0.37, 0.19], [0.82, -0.42, 0.14], [1.54, -0.78, -0.62], 0.19, edge)
    for (let j = 0; j < 4; j++) {
      const x = 0.49 + 0.146 * j
      vane(
        [x, 0.2, 0.28],
        [x + 0.1, 0.51, 0],
        [x + 0.28, 1.01 - 0.1 * j, -0.68],
        0.085,
        j ? shadow : gold,
        j ? null : light,
      )
    }
  } else if (id === 11 || id === 13) {
    for (let j = 0; j < 7; j++) {
      const a = id === 11 ? j * 0.31 - 0.92 : j * 0.44 - 0.91
      const r = id === 11 ? 0.97 + 0.031 * j : 1.26 - 0.115 * j
      const p = (rad, off, z) => [
        rad * Math.cos(a + off),
        rad * Math.sin(a + off),
        z + (id === 11 ? 0.31 * Math.sin(a) : 0),
      ]
      vane(
        p(0.78 * r, -0.07, 0.12),
        p(1.05 * r, 0, 0.21),
        p(1.27 * r, 0.49, 0.35),
        0.109,
        j % 2 ? paint : gold,
      )
      vane(p(0.84 * r, 0.04, 0.18), p(0.74 * r, 0.16, 0.28), p(0.55 * r, 0.31, 0.51), 0.078, edge, null)
    }
  } else if (id === 12) {
    for (const s of [-1, 1]) {
      const p = (x, y, z) => [x, s * y, z]
      vane(p(0.3, 0.33, 0.14), p(0.67, 0.94, 0.18), p(0.35, 1.44, -0.13), 0.2, paint)
      vane(p(0.74, 0.07, 0.33), p(1.08, 0.41, 0.16), p(1.29, 1.15, -0.47), 0.15, edge)
    }
    for (let i = 0; i < 3; i++) {
      const x = 0.95 + 0.08 * i
      vane(
        [x, -0.47, -0.15],
        [x + 0.09, -0.07, 0.24],
        [x + 0.34, 0.42, 0.13],
        0.062,
        alloy,
        i % 2 ? null : light,
      )
    }
  } else {
    for (let j = 0; j < 3; j++) {
      const x = 0.47 + 0.32 * j,
        y = 0.4 - 0.34 * j
      vane(
        [x - 0.22, y - 0.5, 0.13],
        [x + 0.14, y + 0.12, 0.32],
        [x + 0.42, y + 1.24 - 0.16 * j, -0.23],
        0.155,
        edge,
      )
      vane([x - 0.15, y + 0.46, 0.27], [x + 0.04, y - 0.08, 0.43], [x - 0.01, y - 1.05, 0.09], 0.111, paint)
      for (let i = 0; i < 4; i++) {
        const h = y + 0.42 - i * 0.137
        vane(
          [x, h, 0.21],
          [x + 0.11, h - 0.05, 0.31],
          [x + 0.35, h + 0.05, 0.12],
          0.041,
          gold,
          i % 2 ? null : light,
        )
      }
    }
  }
  body.finish()
  wing.finish()
}
