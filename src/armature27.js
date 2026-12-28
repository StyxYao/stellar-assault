// The second-stage mechanisms live on the animated socket. Keep them out of
// the static capital blueprint used by the finale's instanced echoes.
// Both armatures share the same two buffers and the same materials.
import * as T from 'three'
import { carbonUV } from './lighting.js'

const { sin, cos, PI } = Math
const smooth = (x) => T.MathUtils.smoothstep(x, 0, 1)
const library = new Map()
const active = new WeakMap()
const dark = 0x202639,
  steel = 0x677699,
  white = 0xe0e4ef,
  brass = 0xc49754
const light = new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide,
})

function mechanism(stage, metal) {
  if (library.has(stage)) return library.get(stage)
  const root = new T.Group()
  const batches = [
    { p: [], c: [] },
    { p: [], c: [] },
  ]
  const color = new T.Color()
  const point = (a, r, z) => [cos(a) * r, sin(a) * r, z]
  function face(a, b, c, tint, glow = 0) {
    const mesh = batches[+!!glow]
    mesh.p.push(...a, ...b, ...c)
    color.set(tint).multiplyScalar(glow || 1)
    for (let i = 0; i < 3; i++) mesh.c.push(color.r, color.g, color.b)
  }
  function band(a, b, c, d, tint, glow = 0) {
    face(a, b, c, tint, glow)
    face(a, c, d, tint, glow)
  }
  // Four bevels, painted shoulders and a raised metal spine.
  function rail(a, b, w, h, tint, trim = brass, end = 1, glow = 0) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      inv = 1 / Math.hypot(dx, dy)
    const cut = ([x, y, z], k) =>
      [
        [-1, 0],
        [-0.72, 0.64],
        [-0.26, 1],
        [0.45, 1],
        [1, 0.15],
        [0.7, -0.7],
        [-0.69, -0.7],
      ].map(([u, v]) => [x - dy * inv * w * u * k, y + dx * inv * w * u * k, z + v * h * k])
    const p = cut(a, 1),
      q = cut(b, end)
    const paint = [dark, trim, tint, trim, dark, dark, steel]
    for (let i = 0; i < 7; i++) {
      const j = (i + 1) % 7
      band(p[i], p[j], q[j], q[i], glow ? tint : paint[i], glow)
      face(p[i], p[j], a, tint, glow)
      face(q[i], q[j], b, tint, glow)
    }
  }
  function wire(a, b, w, tint, end = 1, power = 2.4) {
    rail(a, b, w, w * 0.41, tint, tint, end, power)
  }
  function arc(a, b, r, z, width, tint, power, n) {
    const p = (i, k) => point(a + ((b - a) * i) / n, r + width * k, z)
    for (let i = 0; i < n; i++) band(p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1), tint, power)
  }
  if (stage === 0) {
    // Evacuation bridges become railguns. Paired occupied decks, traversing
    // truss bays and two forked accelerator rails on each satellite.
    const red = 0xff3726
    for (const sign of [-1, 1]) {
      rail([0.3, sign * 0.6, -1], [7, sign * 0.6, -1], 0.24, 0.29, steel)
      wire([2, sign * 0.72, -0.68], [7.3, sign * 0.72, -0.68], 0.039, red)
      for (let i = 0; i < 7; i++)
        rail([i, 0.46 * sign, -1], [i + 0.98, -0.46 * sign, -1], 0.086, 0.13, steel, dark)
      rail([7, 0, -1], [7.84, sign * 3.21, -0.51], 0.82, 0.82, 0x72212c, white, 0.58)
      rail([7.84, sign * 3.1, -0.51], [8.86, sign * 5.93, 0.78], 0.39, 0.28, steel, brass, 0.07)
      wire([7.73, sign * 3.09, -0.2], [8.88, sign * 5.99, 0.87], 0.056, red, 0.09)
      for (let i = 0; i < 8; i++) {
        const x = 7.07 + 0.092 * i,
          y = sign * (0.23 + i * 0.34)
        rail([x - 0.77, y, -0.34], [x + 0.79, y, -0.34], 0.104, 0.29, steel, i % 3 ? dark : white)
        wire([x - 0.64, y, 0.04], [x + 0.45, y, 0.04], 0.038, i % 3 ? 0xffac50 : red)
      }
      rail([6.64, sign * 0.66, 0], [6.59, sign * 0.72, 3.8], 0.28, 0.38, dark, white, 0.83)
    }
    for (let i = 0; i < 12; i++) {
      const wedge = (k, r, z) => [6.62 + r * cos((k * PI) / 6), r * sin((k * PI) / 6), z]
      band(
        wedge(i, 1.13, 0.5),
        wedge(i + 1, 1.13, 0.5),
        wedge(i + 1, 0.62, 1.01),
        wedge(i, 0.62, 1.01),
        i % 2 ? white : brass,
      )
      face(wedge(i, 0.6, 1), wedge(i + 1, 0.6, 1), [6.62, 0, 1.14], red, 3)
    }
  } else if (stage === 1) {
    // Reverse swept cutters scissor forward, exposing the inner plasma edge.
    const violet = 0xc348ff
    rail([0, 0, -0.7], [4.9, -0.33, -1.23], 0.96, 0.68, 0x4a386a, steel, 0.58)
    rail([4.8, -0.33, -1.23], [6.28, -1.8, 0.25], 0.57, 0.65, steel, white, 1.14)
    rail([6.21, -1.7, 0.25], [5.71, -4, 1.72], 0.65, 0.76, 0x7134b4, steel, 0.69)
    rail([5.71, -4, 1.72], [3.57, -6.89, 4.38], 0.46, 0.52, white, 0x8263bd, 0.013)
    wire([5.72, -1.59, 0.96], [5.26, -3.91, 2.28], 0.17, violet)
    wire([5.26, -3.91, 2.28], [3.55, -6.94, 4.44], 0.17, 0xe690ff, 0.02)
    for (let j = 0; j < 5; j++) {
      const x = 1.74 + 0.85 * j
      rail([x, -0.81, -0.69], [x + 0.68, -2.23, 0.13], 0.41, 0.42, 0x4d3680, white, 0.04)
      wire([x - 0.11, -0.48, -0.1], [x + 0.76, -1.17, -0.09], 0.059, violet)
    }
    for (let i = 0; i < 7; i++) {
      const s = i / 7,
        x = 6.14 - 0.42 * s,
        y = -1.93 - 2.01 * s,
        z = 1.03 + 1.32 * s
      rail([x - 0.28, y, z], [x + 0.64, y - 0.26, z - 0.32], 0.084, 0.13, i % 3 ? dark : steel, 0x9c69cd)
    }
    for (let i = 0; i < 12; i++) {
      const angle = (i * PI) / 6
      const p = (a, r) => [5.98 + cos(a) * r, -1.46 + sin(a) * r, 1.08]
      rail(p(angle, 0.45), p(angle, 0.91), 0.124, 0.13, steel, brass, 0.48)
      face(p(angle, 0.44), p(angle + PI / 6, 0.44), p(0, 0), 0xdc80ff, 3)
    }
  } else if (stage === 2) {
    // Folded hot vanes originate in the dorsal vents, clear of both mandibles.
    const tips = [
      [1.94, 7.86],
      [4.29, 7.42],
      [6.81, 6.77],
      [8.77, 5.68],
      [9.8, 4.18],
    ]
    const vein = (i, t) => [
      0.71 + (tips[i][0] - 0.71) * t,
      0.72 + (tips[i][1] - 0.72) * t,
      -2.48 - 1.22 * t + sin(PI * t) * 0.34,
    ]
    for (let i = 0; i < tips.length; i++) {
      const p = (t) => vein(i, t)
      rail(p(0), p(0.55), 0.29, 0.27, 0x512523, brass, 0.57)
      rail(p(0.55), p(1), 0.17, 0.16, 0x8f3021, brass, 0.023)
      wire(p(0.29), p(1), 0.071, i % 2 ? 0xff9528 : 0xff450b, 0.09)
      if (i === 4) continue
      for (let j = 0; j < 6; j++) {
        const t = 0.21 + 0.102 * j
        const cross = (u, v) => {
          const a = vein(i, u),
            b = vein(i + 1, u)
          return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, a[2] - 0.06]
        }
        for (const side of [0, 1]) {
          const a = cross(t, side),
            b = cross(t + 0.1, side)
          const c = cross(t + 0.036, 0.5),
            d = cross(t + 0.13, 0.5)
          band(a, b, d, c, side ? 0xa03016 : 0x62190a, 0.44 + j * 0.154)
          wire(a, c, 0.023, 0xff7613, 0.6, 1.9)
          rail(c, d, 0.047, 0.066, 0x501d19, brass, 0.65)
        }
      }
    }
  } else if (stage === 3) {
    // A split solar corona with suspended spearheads and a lower fan.
    const gold = 0xffc34a
    for (let j = -8; j <= 8; j++) {
      const a = (j * PI) / 18
      arc(a - 0.083, a + 0.083, 5.47, -3.93, 0.098, j % 3 ? gold : white, 1.8, 5)
      arc(a - 0.082, a + 0.082, 5.76, -3.98, 0.042, 0x78ffff, 2.1, 5)
      const p = (r, k = 0) => point(a + k, r, -3.91)
      face(p(5.91, -0.039), p(5.91, 0.039), p(j % 3 ? 6.32 : 7.32), gold, 1.86)
      face(p(5.23, -0.061), p(5.23, 0.061), p(4.11), white, 1.64)
    }
    for (let j = 0; j < 4; j++) {
      const theta = -1.49 + 0.23 * j
      const a = point(theta, 1.2, -2),
        b = point(theta + 0.12, 4.1, -0.4),
        c = point(theta, 7.16 - j * 0.17, 1.23)
      rail(a, b, 0.17, 0.2, white, brass, 2.3)
      rail(b, c, 0.4, 0.39, white, brass, 0.01)
      wire(point(theta + 0.05, 3.89, 0.18), c, 0.112, j % 2 ? gold : 0x7bffff, 0.03)
    }
  } else {
    // Half a second dial. Counter rotation of the minute hand is independent
    // of the rolling main escapement. Keep the central target uncovered.
    for (let i = -15; i < 15; i++) {
      const a = (i * PI) / 30
      arc(a + 0.004, a + 0.096, 8.16, -1.8, 0.18, i % 5 ? steel : brass, 0, 3)
      arc(a + 0.004, a + 0.096, 8.41, -1.75, 0.04, 0x6de7ff, 2.1, 3)
      wire(
        point(a, 8.09, -1.68),
        point(a, i % 5 ? 7.67 : 6.81, -1.68),
        i % 5 ? 0.026 : 0.081,
        0xffc85a,
        0.39,
      )
    }
    for (const d of [-1, 1]) {
      rail([1.79, d * 0.16, 2.07], [6.16, d * 0.51, 2.14], 0.172, 0.18, white, brass)
      rail([6.16, d * 0.51, 2.14], [9.58, 0, 2.06], 0.172, 0.18, white, brass, 0.036)
      wire([2.34, 0, 2.25], [9.51, d * 0.03, 2.38], 0.075, 0x7affff, 0.28)
    }
  }
  for (const [index, { p, c }] of batches.entries()) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(c, 3))
    if (!index) carbonUV(geo, 0.37)
    geo.computeVertexNormals()
    root.add(new T.Mesh(geo, index ? light : metal))
  }
  library.set(stage, root)
  return root
}

export function deploy27(socket, stage, pose, t, charge, calm) {
  let pair = active.get(socket)
  const deploy = smooth((pose.power - 0.03) / 0.97)
  if (!pair && !deploy) return
  if (!pair) {
    pair = new T.Group()
    pair.name = 'deployment27'
    const source = mechanism(stage, socket.material)
    pair.add(source.clone(), source.clone())
    socket.add(pair)
    active.set(socket, pair)
  }
  pair.visible = deploy > 0
  if (!pair.visible) return
  const tick = calm ? 0 : t
  const pulse = sin(tick * 2.34)
  for (let i = 0; i < 2; i++) {
    const arm = pair.children[i],
      sign = i ? -1 : 1
    arm.scale.set(sign * deploy, deploy, 1)
    if (stage === 0) {
      arm.rotation.z = sign * ((1 - deploy) * 0.94 + 0.041 * pulse - 0.18 * charge)
      arm.position.z = -1.39 + charge * 0.84
    } else if (stage === 1) {
      arm.rotation.z = sign * (0.76 * (1 - deploy) - 0.17 * charge + 0.056 * pulse)
      arm.position.set(0.98 * sign, -0.54, 0.29)
      arm.scale.y *= 0.8
    } else if (stage === 2) {
      arm.rotation.set(0.065 * pulse, sign * 0.09 * charge, sign * (1 - deploy) * 0.67)
      arm.scale.y *= 0.95 + 0.045 * pulse + 0.1 * charge
    } else if (stage === 3) {
      arm.rotation.z = sign * (0.29 * (1 - deploy) + 0.031 * pulse)
      arm.scale.y *= 1 + 0.063 * charge
    } else {
      arm.rotation.z = PI * 0.1 - tick * 0.73 + (1 - deploy) * 1.26
      arm.scale.y *= sign
      arm.position.z = charge * 0.45
    }
  }
}
