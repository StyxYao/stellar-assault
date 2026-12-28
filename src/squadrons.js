import { flightVanes, equipRaider } from './fleet22.js'
import * as T from 'three'

// Each warhead layout has a readable head-on silhouette. The two non-indexed
// batches are also the source triangles for wreck.js, including the light rails.
const ink = 0x152032,
  chrome = 0xbdccdf,
  gunmetal = 0x526077,
  ivory = 0xfff3cf
const visor = [
  0xff4a27, 0xff3871, 0xffaa30, 0xff4733, 0xffb02f, 0xff2654, 0xd77dff, 0xff3957, 0xff6122, 0xcd76ff,
  0xff5923, 0xcc69ff, 0xffba33, 0xff45a0, 0xff5141,
]
const paint = [
  0xc83525, 0xa92e59, 0xb7632d, 0x914046, 0xa3652c, 0x9e2049, 0x704896, 0x923144, 0xa74b23, 0x763794,
  0x7e3337, 0x58358b, 0x825533, 0x822450, 0xb33337,
]
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

export function raider(k, kind, design) {
  const id = design ?? [0, 1, 3, 5][kind]
  const fire = visor[id],
    trim = paint[id]
  const bins = new Map()
  function quad(a, b, c, d, color, light = false) {
    const key = color + (light ? 0x1000000 : 0)
    if (!bins.has(key)) bins.set(key, [])
    bins.get(key).push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  // Loft along a bent spar. Raised upper rails keep a dark gap on either
  // side of the light, even when the distant wing is only four pixels wide.
  function spar(path, shell = chrome, lit = true) {
    const outline = path.map(([x, y, z, w, h], i) => {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(path.length - 1, i + 1)]
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
      const nx = -Math.sin(angle) * w,
        ny = Math.cos(angle) * w
      return [
        [-1, 0],
        [-0.64, 0.8],
        [0, 1],
        [0.68, 0.69],
        [1, 0],
        [0, -0.84],
      ].map(([u, v]) => [x + u * nx, y + u * ny, z + v * h])
    })
    for (let i = 1; i < outline.length; i++) {
      const a = outline[i - 1],
        b = outline[i]
      for (let j = 0; j < 6; j++) {
        const n = (j + 1) % 6
        quad(a[j], a[n], b[n], b[j], [gunmetal, shell, trim, chrome, ink, gunmetal][j])
      }
      if (lit) {
        const rail = (t, lift) => {
          const x = mix(a[1], b[1], t),
            y = mix(a[2], b[2], t)
          const p = mix(x, y, 0.2),
            q = mix(x, y, 0.78)
          p[2] += lift
          q[2] += lift
          return [p, q]
        }
        const [p, q] = rail(0.04, 0.015),
          [r, s] = rail(0.95, 0.015)
        quad(p, q, s, r, ink)
        quad(mix(p, q, 0.24), mix(p, q, 0.72), mix(r, s, 0.72), mix(r, s, 0.24), fire, true)
        // Offset the luminous inset to avoid coplanar depth flicker.
        const arr = bins.get(fire + 0x1000000)
        for (let i = arr.length - 1; i >= arr.length - 18; i -= 3) arr[i] += 0.012
      }
    }
    for (const ring of [outline[0], outline.at(-1)]) {
      quad(ring[0], ring[1], ring[2], ring[3], gunmetal)
      quad(ring[3], ring[4], ring[5], ring[0], ink)
    }
  }
  const muzzle = (x, y, z, r) => {
    k.pipe(gunmetal, x, y, z - 0.34, r * 0.91, r, 0.87, false, 8)
    k.pipe(chrome, x, y, z + 0.09, r * 0.8, r * 0.93, 0.11, false, 8)
    k.pipe(ink, x, y, z + 0.15, r * 0.65, r * 0.76, 0.12, false, 8)
    k.pipe(fire, x, y, z + 0.21, r * 0.48, r * 0.47, 0.045, true, 8)
    k.pipe(ivory, x, y, z + 0.24, r * 0.22, r * 0.31, 0.03, true, 6)
  }
  const wide = kind === 2 ? 0.56 : kind === 3 ? 0.33 : 0.42
  k.shell(ink, [
    [-1.04, 0.04, 0, 0.04],
    [-0.48, wide * 0.83, 0.07, 0.25],
    [0.26, wide, 0, 0.34],
    [0.82, 0.12, 0, 0.08],
  ])
  if (kind === 2 || id === 11) muzzle(0, 0, 0.67, kind === 2 ? 0.26 : 0.17)
  else muzzle(0, 0, 0.65, 0.165)
  for (const side of [-1, 1]) {
    const fin = (path, ...args) =>
      spar(
        path.map(([x, ...rest]) => [side * x, ...rest]),
        ...args,
      )
    const port = (x, y, z, r) => muzzle(side * x, y, z, r)
    // Split brow over a recessed visor.
    fin(
      [
        [0.01, 0.25, 0.52, 0.06, 0.16],
        [wide * 0.76, 0.17, 0.34, 0.19, 0.31],
        [wide * 0.91, -0.25, 0.12, 0.05, 0.22],
      ],
      chrome,
      false,
    )
    fin(
      [
        [0.035, 0.03, 0.67, 0.034, 0.11],
        [wide * 0.67, 0.09, 0.5, 0.079, 0.15],
        [wide * 0.97, 0.17, 0.36, 0.011, 0.06],
      ],
      ink,
    )
    const wing = (x, y, z, w, lift, tint = chrome) =>
      fin(
        [
          [0.15, 0.04, 0.05, 0.17, 0.32],
          [x * 0.56, lift, -0.04, w, 0.36],
          [x, y, z, 0.016, 0.034],
        ],
        tint,
      )
    if (id === 0) {
      // Dart
      wing(1.48, -0.37, -0.72, 0.24, 0.13)
      port(0.64, -0.07, 0.12, 0.14)
    } else if (id === 1) {
      // Three-way fan
      for (let j = 0; j < 3; j++)
        wing(
          1.64 - 0.13 * j,
          0.78 - 0.52 * j,
          -0.4 - 0.31 * j,
          0.16,
          0.35 - 0.31 * j,
          j === 1 ? trim : chrome,
        )
      port(0.87, 0.09, 0.18, 0.17)
    } else if (id === 2 || id === 12) {
      // Five-point mine layer
      if (side < 0) continue
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * 0.4 + 0.31
        const radial = (d, b, z, w, h) => [Math.cos(a + b) * d, Math.sin(a + b) * d, z, w, h]
        spar([
          radial(0.19, 0, 0, 0.16, 0.18),
          radial(0.79, 0, 0.18, 0.32, 0.28),
          radial(1.29, 0.4, -0.06, 0.12, 0.14),
          radial(1.46, 0.75, -0.42, 0.01, 0.04),
        ])
        if (id === 12) muzzle(0.81 * Math.cos(a), 0.81 * Math.sin(a), 0.26, 0.22)
      }
    } else if (id === 3) {
      wing(1.65, 0.69 * side, -0.75, 0.41, 0.3 * side)
      port(0.74, 0.24 * side, 0.33, 0.28)
      port(1.07, 0.44 * side, 0.14, 0.18)
    } else if (id === 4 || id === 6) {
      // Offset twin cannon
      wing(1.38, id === 4 ? 0.87 : -0.83, -0.21, 0.28, 0.01)
      wing(1.36, id === 4 ? -0.47 : 0.57, -0.97, 0.18, -0.05)
      port(0.91, 0.11, 0.39, id === 4 ? 0.31 : 0.23)
    } else if (id === 5 || id === 11) {
      wing(1.02, 1.05, -1, 0.19, 0.18, trim)
      wing(0.89, -0.72, id === 11 ? 1.28 : -0.5, 0.17, -0.36)
      if (id === 11)
        fin([
          [0.14, 0, 0.45, 0.21, 0.14],
          [0.5, -0.16, 0.91, 0.17, 0.28],
          [0.24, -0.31, 1.42, 0.01, 0.05],
        ])
    } else if (id === 7 || id === 13) {
      // Vertical scissors
      for (const sign of [-1, 1])
        fin([
          [0.16, 0, 0.12, 0.22, 0.38],
          [0.64, 0.47 * sign, 0.01, 0.25, 0.39],
          [id === 7 ? 0.87 : 0.17, 1.25 * sign, -0.26, 0.02, 0.08],
        ])
      if (id === 13) port(0.56, 0.38, 0.14, 0.16)
    } else if (id === 8 || id === 9) {
      wing(1.56, 0.58, -0.86, 0.24, 0.37)
      wing(1.54, -0.43, -0.6, 0.17, -0.19)
      for (let j = 0; j < (id === 8 ? 3 : 2); j++)
        port(0.72 + 0.32 * j, 0.15 - j * 0.11, 0.4 - j * 0.16, 0.19)
      if (id === 9) wing(0.77, 1.19, -0.33, 0.17, 0.72, trim)
    } else if (id === 10) {
      for (let j = 0; j < 2; j++) {
        const rise = (0.88 - j * 0.67) * side
        wing(1.48 - 0.13 * j, rise, -0.56, 0.22, rise * 0.77)
        port(0.72 + 0.17 * j, rise * 0.78, 0.29, 0.21)
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const h = 0.82 - j * 0.78
        fin([
          [0.12, -0.02, 0.02, 0.32, 0.27],
          [0.89, h * 0.7, -0.24, 0.23, 0.41],
          [1.45 - 0.22 * j, h * 0.81, 0.04, 0.16, 0.31],
          [1.62 - 0.33 * j, h * 1.25, 0.63, 0.02, 0.03],
        ])
      }
      port(0.83, -0.39, 0.49, 0.22)
    }
  }
  for (const [key, points] of bins) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.computeVertexNormals()
    k.add(g, key & 0xffffff, 0, 0, 0, 0, 0, 0, key >= 0x1000000)
  }
  flightVanes(k, id, fire, trim)
  return equipRaider(k)
}
