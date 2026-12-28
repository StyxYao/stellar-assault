import { coat } from './coating23.js'
import { station17 } from './station17.js'
import * as T from 'three'
import { normalMap, carbonUV } from './lighting.js'
// Ships are lofted from transverse sections. A moving part contains its own
// plating and light strips, so opening a wing never pulls a stripe off it.
const { sin, cos, PI, hypot } = Math,
  tau = 2 * PI
const ink = 0x101624,
  iron = 0x283246,
  slate = 0x52647a,
  nickel = 0xa6bacb,
  bone = 0xece3c9,
  brass = 0xc28951,
  ice = 0xd2fcff
const paint = [0x922637, 0x624591, 0xad4d2c, 0xe2d8be, 0x527b94]
const emit = [0xff233b, 0xc06aff, 0xff741b, 0xffb936, 0x45ecff]
const plating = [0x485466, 0x393250, 0x524442, 0x937252, 0x3b506a]
const cold = [0x96dfff, 0xfcd4ff, 0xffedd8, 0xe3faff, 0xffcd83]
const rgb = new Map()
// Keep the silhouette light. All surface detail now comes from the
// mipmapped carbon maps, including during the close-up hinge animation.
function finish(material) {
  material.onBeforeCompile = (program) => {
    coat(program)
    program.fragmentShader = program.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
     float grazing=1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.);
     // Grazing light comes from cool sky above, reflected brass below.
     vec3 bounce=mix(vec3(.23,.094,.044),vec3(.084,.174,.32),smoothstep(-.45,.55,normal.y));
     outgoingLight+=bounce*grazing*grazing*grazing;
     // Narrow grazing lobes stay visible on polished leading edges.
     float rim=clamp(1.-roughnessFactor,0.,1.)*grazing*grazing;
     outgoingLight+=rim*rim*vec3(.16,.21,.31);
     #include <opaque_fragment>
   `,
    )
  }
  material.customProgramCacheKey = () => 'capital30-rim'
  return material
}
const flat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })
let metal
function mix(p, q, k) {
  return p.map((x, i) => x + (q[i] - x) * k)
}
function shell(s, texture, wear) {
  metal ??= finish(
    new T.MeshStandardMaterial({
      map: texture,
      vertexColors: true,
      metalness: 0.56,
      roughness: 0.49,
      roughnessMap: wear,
      normalMap,
      normalScale: new T.Vector2(0.86, 0.86),
      side: T.DoubleSide,
      flatShading: true,
    }),
  )
  const palette = paint[s],
    lit = emit[s],
    body = plating[s],
    glass = cold[s]
  const batches = new Map()
  let joint = 0,
    dir = 1
  const curl = (a, r, z) => [r * cos(a), r * sin(a), z]
  function tri(p, q, r, c, light = false, ao = 1) {
    const key = 2 * joint + Number(light)
    if (!batches.has(key)) batches.set(key, { pos: [], col: [] })
    const { pos, col } = batches.get(key)
    if (!rgb.has(c)) rgb.set(c, new T.Color(c))
    const v = rgb.get(c)
    for (const [x, y, z] of [p, q, r]) {
      pos.push(x * dir, y, z)
      const shade = light ? 1.27 : ao * Math.min(1, 0.69 + Math.max(-0.31, z * 0.18))
      col.push(v.r * shade, v.g * shade, v.b * shade)
    }
  }
  function quad(a, b, c, d, col, light = false, ao = 1) {
    tri(a, b, c, col, light, ao)
    tri(a, c, d, col, light, ao)
  }
  // Tapered strakes with chamfered edges, a raised keel and an inset service trench.
  function foil(points, base = body, accent = palette, detail = 1) {
    // Soft shoulders between authored sections. Keep tips sharp.
    if (points.length >= 4) {
      points = [
        points[0],
        ...points.slice(1, -1).flatMap((q, i) => [mix(q, points[i], 0.18), mix(q, points[i + 2], 0.18)]),
        points.at(-1),
      ]
    }
    const sections = points.map(([x, y, z, w, h], j) => {
      const A = points[Math.max(0, j - 1)],
        B = points[Math.min(j + 1, points.length - 1)]
      const dx = B[0] - A[0],
        dy = B[1] - A[1],
        len = hypot(dx, dy) || 1
      const cross = (u, v) => [x - (dy / len) * u * w, y + (dx / len) * u * w, z + v * h]
      return [
        [-1, 0],
        [-0.77, 0.66],
        [-0.34, 1],
        [0.04, 1.18],
        [0.64, 0.79],
        [1, 0.06],
        [0.74, -0.65],
        [-0.68, -0.78],
      ].map((row) => cross(...row))
    })
    const face = [iron, base, base, accent, slate, iron, ink, iron]
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1],
        b = sections[i]
      for (let j = 0; j < 8; j++) {
        let l = (j + 1) % 8
        quad(a[j], b[j], b[l], a[l], face[j], false, j === 3 || j === 1 ? 1.18 : 0.96)
      }
      const band = (j, u, v, start, end, c, light = false, lift = 0.012) => {
        const p = mix(a[j], a[j + 1], u),
          q = mix(b[j], b[j + 1], u)
        const r = mix(a[j], a[j + 1], v),
          t = mix(b[j], b[j + 1], v)
        const f = (p, q, k) => {
          const a = mix(p, q, k)
          a[2] += lift
          return a
        }
        quad(f(p, q, start), f(p, q, end), f(r, t, end), f(r, t, start), c, light)
      }
      if (detail) {
        band(3, 0.06, 0.15, 0.018, 0.978, nickel)
        band(1, 0.23, 0.53, 0.03, 0.98, ink)
        band(1, 0.33, 0.46, 0.065, 0.9, lit, true, 0.03)
        band(2, 0.09, 0.98, 0.015, 0.049, iron)
        band(3, 0.06, 0.92, 0.72, 0.76, ink)
        band(3, 0.1, 0.66, 0.76, 0.8, nickel)
        if (detail > 1) {
          for (let j = 0; j < 6; j++) {
            band(2, 0.21, 0.85, 0.19 + j * 0.091, 0.245 + j * 0.091, ink)
            band(2, 0.23, 0.78, 0.24 + j * 0.091, 0.254 + j * 0.091, slate, false, 0.023)
            if ((i + j) % 3) band(3, 0.48, 0.62, 0.09 + j * 0.095, 0.149 + j * 0.095, glass, true, 0.03)
          }
          band(4, 0.19, 0.69, 0.06, 0.9, iron)
          band(4, 0.37, 0.48, 0.2, 0.9, lit, true, 0.027)
        }
      }
    }
    for (const row of [sections[0], sections.at(-1)])
      for (let j = 1; j < 7; j++) tri(row[0], row[j], row[j + 1], iron)
  }
  // Radial shoulders, sunken observation promenades and segmented raceways.
  function arc(x, y, z, r, w, h, a, b, base, glow = false, N = 0) {
    const n = N || Math.max(2, Math.ceil(Math.abs(b - a) * Math.max(r * 3, 6)))
    const section = (t) =>
      [
        [r - w, z - h],
        [r - w, z],
        [r - w * 0.69, z + h],
        [r + w * 0.74, z + h],
        [r + w, z],
        [r + w, z - h],
      ].map(([d, k]) => [x + d * cos(t), y + d * sin(t), k])
    let last = section(a)
    for (let i = 1; i <= n; i++) {
      const next = section(a + ((b - a) * i) / n)
      for (let j = 0; j < 6; j++) {
        const l = (j + 1) % 6
        quad(last[j], last[l], next[l], next[j], base, glow, [0.54, 1.34, 1, 0.76, 0.5, 0.43][j])
      }
      if (i === 1 || i === n)
        for (const row of [i === 1 ? last : next])
          for (let j = 1; j < 5; j++) tri(row[0], row[j], row[j + 1], glow ? base : iron, glow)
      last = next
    }
  }
  function loop(z, r, w, h, col, glow = false) {
    arc(0, 0, z, r, w, h, 0, tau, col, glow)
  }
  function spindle(x, y, z, r, h, base, litColor, count = 16) {
    if (r > 0.42) {
      arc(x, y, z + h * 0.95, r * 0.78, r * 0.036, 0.037, 0, tau, brass, false, 40)
      arc(x, y, z + h * 0.64, r * 0.46, r * 0.052, 0.05, 0, tau, litColor, true, 40)
      for (let j = 0; j < 14; j++) {
        const u = (j * tau) / 14
        arc(
          x,
          y,
          z + h * 0.92,
          r * 0.94,
          0.089 * r,
          h * (0.18 + 0.053 * (j % 2)),
          u,
          u + 0.31,
          j % 2 ? base : iron,
          false,
          2,
        )
      }
    }
    const sections = [
      [r * 0.64, -h * 0.69],
      [r, -h * 0.35],
      [r, h * 0.53],
      [r * 0.81, h * 0.87],
      [r * 0.62, h * 0.92],
      [r * 0.54, h * 0.47],
      [r * 0.34, h * 0.49],
      [r * 0.23, h * 0.51],
      [0, h * 0.52],
    ]
    const colors = [ink, base, nickel, base, iron, ink, litColor, ice]
    const edge = (a) => sections.map(([d, k]) => [x + cos(a) * d, y + sin(a) * d, z + k])
    if (r > 0.38) count = 24
    let prev = edge(0)
    for (let j = 1; j <= count; j++) {
      const next = edge((j * tau) / count)
      for (let i = 0; i < 8; i++)
        quad(prev[i], next[i], next[i + 1], prev[i + 1], colors[i], i >= 6, i === 2 && j % 3 === 0 ? 0.51 : 1)
      prev = next
    }
  }
  function louvre(a, r, z, len, w, c, glow = false) {
    const pt = (d, k) => [cos(a) * d - sin(a) * k, sin(a) * d + cos(a) * k, z]
    quad(pt(r, -w), pt(r + len, -w * 0.7), pt(r + len, w * 0.7), pt(r, w), c, glow)
  }
  function windows(x, y, z, len, count, angle = 0) {
    for (let j = 0; j < count; j++) {
      if ((j * 3 + count) % 7 < 2) continue
      const pt = (d, k) => [x + d * cos(angle) - k * sin(angle), y + d * sin(angle) + k * cos(angle), z]
      const d = (j * len) / count,
        e = d + (len * 0.52) / count
      quad(pt(d, 0), pt(e, 0), pt(e, 0.032), pt(d, 0.032), j % 4 ? glass : lit, true)
    }
  }
  function halo(z, r, n, h = 0.22) {
    loop(z - 0.21, r, 0.35, 0.17, iron)
    loop(z + 0.04, r - 0.22, 0.032, 0.045, lit, true)
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n,
        b = (tau * (j + 0.94)) / n
      arc(0, 0, z, r, 0.19, h, a, b, j % 4 ? body : nickel)
      arc(0, 0, z + h + 0.023, r, 0.043, 0.012, a + 0.026, b - 0.03, j % 3 ? ink : glass, j % 3 === 0)
      louvre(a + 0.042, r - 0.17, z + h + 0.049, 0.31, 0.016, lit, true)
    }
  }
  function wings(fn) {
    for (dir of [-1, 1]) {
      // The fixed plating on each side must not inherit the last opposing hinge.
      joint = 0
      fn(dir === 1 ? 1 : 2)
    }
    dir = 1
    joint = 0
  }

  // A swept iris with a raised glass face and a dark sclera. The rim,
  // carved facets and seam lighting all belong to the enclosing actuator.
  function lens(x, y, z, w, h, tilt, tint, trim) {
    const pt = (a, r, rise) => {
      const u = w * r * cos(a)
      return [x + u, y + h * r * sin(a) + tilt * u, z + rise * h]
    }
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14,
        b = ((i + 1) * tau) / 14
      const band = (u, v, p, q, c, bright = false) =>
        quad(pt(a, u, v), pt(b, u, v), pt(b, p, q), pt(a, p, q), c, bright)
      band(1, -0.91, 0.91, 0.08, iron)
      band(0.91, 0.08, 0.78, 0.16, i % 7 === 1 ? nickel : trim)
      band(0.78, 0.16, 0.67, 0.04, ink)
      band(0.67, 0.04, 0.31, 0.39, tint, true)
      tri(pt(a, 0.31, 0.39), pt(b, 0.31, 0.39), pt(0, 0, 0.49), s === 2 ? ink : ice, s !== 2)
    }
  }
  // The fixed fuselage, armour plates and limb roots are independent of the moving joints.
  const skin = (sections, col = body, trim = palette, lod = 2) => foil(sections, col, trim, lod)
  const edge = (a, b, c, w = 0.074, color = lit) => {
    for (const [l, r] of [
      [a, b],
      [b, c],
    ])
      quad(l, r, [r[0], r[1] + w, r[2] + 0.012], [l[0], l[1] + w, l[2] + 0.012], color, true)
  }
  if (s === 0) {
    // Terminus. A hollow elevator column with a decaying centrifuge and a tide of red growth.
    station17(tri)
    const basalt = 0x182734,
      white = 0xc1c9c8,
      red = 0xd02924,
      amber = 0xff9046
    skin(
      [
        [0, -7.9, 0, 0.04, 0.08],
        [0, -4, -0.1, 0.55, 0.66],
        [0, -1, 0, 1.22, 1.33],
        [0, 1.6, 0, 1.31, 1.06],
        [0, 4.3, -0.14, 0.73, 0.59],
        [0, 8.33, -0.3, 0.021, 0.02],
      ],
      basalt,
      slate,
    )
    // The red seam follows the stationary spine under the broken centrifuge.
    wings(() => {
      for (let i = 0; i < 5; i++) {
        const y = 2.18 + i * 0.58,
          x = 0.96 - i * 0.091
        skin(
          [
            [0.04, y, 1.29, 0.04, 0.11],
            [x * 0.47, y + 0.19, 1.44, 0.17, 0.13],
            [x, y + 0.53, 1.14, 0.025, 0.08],
          ],
          iron,
          white,
          1,
        )
        edge([0.05, y, 1.44], [x * 0.47, y + 0.19, 1.61], [x, y + 0.53, 1.22], 0.076, i % 2 ? lit : amber)
      }
      for (let i = 0; i < 3; i++) {
        const x = 0.11 + i * 0.132
        edge([x, 1.95, 1.61], [x + 0.29, 0.26, 1.94], [x * 0.55, -2.61, 1.62], 0.109, i === 0 ? amber : lit)
      }
    })
    // Horizontal arcologies, built as separate annular decks around Y.
    function torus(y, r, w, h, count, tilt, damage = false) {
      const pt = (a, k, b) => [k * cos(a), y + b + k * 0.33 * sin(a) + tilt * k * cos(a), k * sin(a)]
      for (let j = 0; j < count; j++) {
        if (damage && [2, 3, 4, 10, 11, 18, 21].includes(j)) continue
        const a = (j * tau) / count,
          da = tau / count,
          b = a + 0.966 * da
        const ring = (a) =>
          [
            [r - w, -h],
            [r + w * 0.8, -h],
            [r + w, -h * 0.5],
            [r + w, h * 0.51],
            [r + w * 0.79, h],
            [r - w, h],
          ].map(([k, d]) => pt(a, k, d))
        const l = ring(a),
          m = ring(b)
        for (let k = 0; k < 6; k++)
          quad(
            l[k],
            m[k],
            m[(k + 1) % 6],
            l[(k + 1) % 6],
            [iron, basalt, j % 4 ? body : white, slate, j % 5 ? nickel : brass, iron][k],
          )
        for (const f of [l, m]) for (let k = 1; k < 5; k++) tri(f[0], f[k], f[k + 1], iron)
        for (let k = 0; k < 5; k++) {
          const u = a + da * (0.02 + 0.176 * k),
            v = u + da * (j % 4 ? 0.107 : 0.144),
            rad = r + w + 0.015
          quad(
            pt(u, rad, -0.18 * h),
            pt(v, rad, -0.18 * h),
            pt(v, rad, h * 0.14),
            pt(u, rad, h * 0.14),
            j % 5 ? glass : amber,
            true,
          )
        }
        if (j % 3 === 1) {
          const rad = r + w + 0.044
          quad(
            pt(a, rad, -0.75 * h),
            pt(b, rad, -0.75 * h),
            pt(b, rad, -0.58 * h),
            pt(a, rad, -0.58 * h),
            lit,
            true,
          )
        }
      }
    }
    torus(1.02, 4.14, 0.49, 0.35, 40, -0.135, true)
    torus(0.48, 3.92, 0.28, 0.095, 40, -0.135, true)
    torus(-2.82, 2.35, 0.33, 0.26, 28, 0.12)
    joint = 5
    torus(-0.22, 5.54, 0.18, 0.12, 48, 0, true)
    // Spaced elevator gondolas follow the moving centrifuge. The taxi
    // lights are on the outward wall, visible without a top-down camera.
    for (const sector of [0, 6, 13, 16, 23, 27, 31, 35, 39, 43]) {
      const a = ((sector + 0.5) * tau) / 48
      const p = (u, y, r) => [r * cos(a + u), y + 0.33 * r * sin(a + u), r * sin(a + u)]
      for (const sign of [-1, 1]) {
        const q = (u, t, r) => p(u, -0.22 + sign * t, r)
        quad(q(-0.104, 0.03, 5.68), q(0.104, 0.03, 5.68), q(0.065, 0.36, 5.86), q(-0.065, 0.36, 5.86), basalt)
        quad(q(-0.065, 0.36, 5.86), q(0.065, 0.36, 5.86), q(0.03, 0.39, 5.33), q(-0.03, 0.39, 5.33), white)
        for (const u of [-1, 1]) {
          quad(
            q(0.104 * u, 0.03, 5.68),
            q(0.065 * u, 0.36, 5.86),
            q(0.03 * u, 0.39, 5.33),
            q(0.08 * u, 0.03, 5.33),
            iron,
          )
        }
        quad(q(-0.03, 0.39, 5.33), q(0.03, 0.39, 5.33), q(0.08, 0.03, 5.33), q(-0.08, 0.03, 5.33), basalt)
        for (let k = -2; k <= 2; k++) {
          const u = k * 0.027
          quad(
            q(u - 0.009, 0.14, 5.78),
            q(u + 0.009, 0.14, 5.78),
            q(u + 0.009, 0.27, 5.84),
            q(u - 0.009, 0.27, 5.84),
            k ? glass : amber,
            true,
          )
        }
      }
    }
    joint = 0
    torus(4.06, 1.52, 0.28, 0.23, 24, 0.08)
    torus(-3.37, 1.84, 0.31, 0.19, 24, 0.12)
    wings((j) => {
      for (let k = 0; k < 3; k++) {
        const x = 0.42 + 0.39 * k,
          z = 0.92 - 0.16 * k
        skin(
          [
            [0.12, -6.95 + k * 0.54, z, 0.04, 0.04],
            [x, -3.94, z, 0.23, 0.32],
            [x + 0.55, -1.48, z, 0.29, 0.42],
            [x + 0.78, 1.52, z, 0.28, 0.34],
            [x, 3.7, z, 0.19, 0.19],
            [x * 0.56, 7.21 - 0.93 * k, z, 0.06, 0.06],
          ],
          k === 1 ? white : iron,
          k ? body : red,
        )
        skin(
          [
            [0.4, 1.69, 0.1, 0.25, 0.24],
            [2.74, 0.97 - 0.12 * dir, -0.2 + k * 0.46, 0.24, 0.25],
            [4.02, 1 - 0.54 * dir, 0.11 + k * 0.27, 0.073, 0.11],
          ],
          body,
          white,
          1,
        )
      }
      for (let i = 0; i < 11; i++) {
        const x = 0.2 + i * 0.094,
          y = 4.18,
          z = 0.22 + 0.44 * cos(i * 1.4)
        const top = 4.8 + 3.25 * (0.6 + 0.39 * sin(9 * i + dir)) - 0.89 * x
        skin(
          [
            [x, y, z, 0.096, 0.13],
            [x, top - 0.34, z, 0.075, 0.085],
            [x, top, z, 0.016, 0.015],
          ],
          body,
          white,
          0,
        )
        windows(x, top - 0.04, z + 0.06, 0.12, 2, 1.57)
      }
      for (let k = 0; k < 9; k++) {
        const q = k * 0.44,
          y = -2.49 + q
        const p = [0.09 + Math.abs(sin(k * 0.8)) * 0.23, y, 1.48]
        const b = [0.66 + 0.11 * sin(k), y + 0.2, 1.54]
        edge(p, b, [1.67 + 0.22 * sin(k), y + 0.57 + 0.17 * sin(k), 1.24], 0.04, k % 3 ? lit : amber)
      }
      joint = j
      // Ruptured launch gantries. The disconnected claws are still carrying
      // working taxi lights, several storeys above the visible observation deck.
      for (let n = 0; n < 3; n++) {
        const x = 2.48 + n * 0.46,
          y = 2.22 + n * 0.06,
          z = 0.79 - n * 0.26
        const rise = (dir === 1 ? 0.6 : 1.2) + n * 0.39
        skin(
          [
            [x - 0.6, y - 0.31, z, 0.24, 0.22],
            [x, y, z + 0.14, 0.33, 0.32],
            [x + 0.52, y + rise * 0.74, z - 0.2, 0.16, 0.12],
            [x + 0.62, y + rise, z - 0.25, 0.06, 0.05],
          ],
          n === 1 ? iron : nickel,
          basalt,
          1,
        )
        windows(x, y + 0.14, z + 0.41, 0.92, 10, 1.06)
        edge(
          [x - 0.03, y, z + 0.47],
          [x + 0.39, y + rise * 0.51, z + 0.18],
          [x + 0.62, y + rise, z - 0.18],
          0.043,
          n === 2 ? amber : lit,
        )
      }
      // Irregular growth wraps around the outer arc, diverging on the broken side.
      for (let k = 0; k < 5; k++) {
        const v = (k - 2) * 0.21,
          x = 3.4 + v,
          y = 1.09 - 0.49 * dir
        skin(
          [
            [1.15, 2.75 + v, 0.37, 0.07, 0.1],
            [2.65, 2.03 + v, 0.79, 0.32, 0.35],
            [x + 0.28, y, 1.24 + v, 0.29, 0.29],
            [x + 0.66, -0.07, 1.18 + v, 0.26, 0.31],
            [x + 0.84 + sin(k) * 0.17, -1.8 + v, 1.07, 0.12, 0.12],
            [x + 0.5 + 0.6 * sin(k), -2.47 + sin(2 * k + dir), 1.76, 0.012, 0.024],
          ],
          k % 2 ? basalt : 0x4c1921,
          k === 2 ? red : iron,
          1,
        )
      }
      spindle(3.28, 1.06 - 0.46 * dir, 1.23, 0.44, 0.32, basalt, amber)
      joint = j + 2
      for (let k = 0; k < 3; k++) {
        const x = 1.29 + 0.22 * k
        skin(
          [
            [0.84, -1.8, 0.41, 0.14, 0.23],
            [x + 0.32, -2.97, 0.59, 0.24, 0.22],
            [x + 0.28, -4.02, 0.43, 0.14, 0.13],
            [x * 0.91, -5.88 + 0.53 * k + 0.34 * dir, 0.81, 0.014, 0.015],
          ],
          iron,
          k ? slate : red,
          1,
        )
      }
    })
    skin(
      [
        [0, -3, 1.35, 0.011, 0.12],
        [0, -0.26, 1.57, 0.46, 0.25],
        [0, 1.32, 1.47, 0.24, 0.31],
        [0, 3.54, 1.11, 0.024, 0.08],
      ],
      0x640b1b,
      red,
      1,
    )
    for (let j = 0; j < 3; j++)
      edge([0, -2.1, 1.62], [(j - 1) * 0.1, 0.26, 1.97], [0, 2.58, 1.42], 0.18, j === 1 ? 0xffc395 : lit)
  } else if (s === 1) {
    // Arrowhead interceptor with a long ventral lance, negative space and raked tail fins.
    skin(
      [
        [0, -4.82, 5.44, 0.04, 0.04],
        [0, -2.04, 3.76, 0.48, 0.83],
        [0, 0.37, 0.52, 1.06, 1.32],
        [0, 2.1, -1.81, 0.82, 0.98],
        [0, 4.5, -5, 0.07, 0.08],
      ],
      0x2d224a,
      nickel,
    )
    wings((j) => {
      skin(
        [
          [0.06, -2.69, 3.44, 0.05, 0.18],
          [0.97, -0.06, 0.54, 0.72, 1.08],
          [1.58, 1.49, -2.96, 0.71, 0.72],
          [1.94, 4.87, -4.28, 0.035, 0.08],
        ],
        0x211c3a,
        0x8357ce,
      )
      joint = j
      skin(
        [
          [0.44, -1.51, 1.52, 0.54, 0.37],
          [2.49, -0.27, 0.56, 1.16, 0.62],
          [4.99, 1.13, -1.27, 0.74, 0.42],
          [8.86, 3.92, -4.71, 0.01, 0.028],
        ],
        0x352658,
        0x8977ba,
      )
      for (let k = 0; k < 3; k++) {
        const d = k * 0.57
        skin(
          [
            [1.08 + d, -1.13, 1.45, 0.24, 0.26],
            [2.53 + d, 0.22, 0.54, 0.51, 0.55],
            [3.66 + d, 1.86, -2.12, 0.23, 0.26],
            [4.35 + d, 3.59, -3.77, 0.016, 0.053],
          ],
          iron,
          palette,
          1,
        )
      }
      // Swept, stepped radiator bank over the compressor. Separate the fan
      // tips in projection so the charge motion reads at the horizon.
      for (let i = 0; i < 5; i++) {
        const u = i / 4,
          x = 3.97 + u * 2.25,
          y = 1.19 + u * 1.07,
          z = -1.32 - u * 1.36
        const run = 2.15 - u * 0.87
        skin(
          [
            [x - 0.66, y - 0.42, z, 0.22, 0.21],
            [x, y, z + 0.21, 0.36, 0.33],
            [x + run * 0.59, y + 1.26, z - 0.64, 0.14, 0.1],
            [x + run, y + 2.92 - u * 0.92, z - 1.9, 0.012, 0.022],
          ],
          i % 2 ? 0x524074 : 0x1d1840,
          i % 2 ? nickel : 0x9c68dd,
          1,
        )
        edge(
          [x - 0.22, y - 0.07, z + 0.54],
          [x + 0.58 * run, y + 1.26, z - 0.5],
          [x + run, y + 2.92 - u * 0.92, z - 1.83],
          0.059,
          i % 2 ? lit : glass,
        )
      }
      // Paired pulse compressors ride the outer hinges through the charge.
      for (let n = 0; n < 3; n++) {
        const x = 2.74 + n * 0.88,
          y = 0.19 + n * 0.37,
          z = 1.16 - n * 0.48
        spindle(x, y, z, 0.34 - n * 0.042, 0.44, iron, lit)
        // Canted guide vanes around each compressor throat.
        const radius = 0.34 - n * 0.042
        for (let k = 0; k < 10; k++) {
          const a = (tau * k) / 10
          const p = (u, r, h) => [x + cos(a + u) * radius * r, y + sin(a + u) * radius * r, z + h]
          const tip = p(0.38, 1.65, 0.17)
          tri(p(0, 0.79, 0.38), p(0.29, 0.89, 0.36), tip, k % 2 ? nickel : brass)
          tri(p(0.29, 0.89, 0.36), p(0.61, 1.13, 0.21), tip, ink)
          tri(p(0.04, 0.72, 0.42), p(0.13, 0.8, 0.41), p(0.36, 1.59, 0.23), k % 2 ? lit : glass, true)
        }
        edge(
          [x - 0.16, y + 0.35, z + 0.21],
          [x + 0.46, y + 1.19, z - 1.19],
          [x + 1.03, y + 2.69, z - 3.41],
          0.087,
          n === 0 ? glass : lit,
        )
      }
      edge([1.64, -0.97, 1.66], [4.44, 0.51, -0.36], [7.54, 2.96, -3.28])
      joint = j + 2
      skin(
        [
          [1.49, -2.82, 3.44, 0.02, 0.034],
          [2.15, -1.1, 2, 0.42, 0.57],
          [2.65, -0.14, -0.44, 0.53, 0.51],
          [3.78, 1.51, -3.4, 0.09, 0.12],
        ],
        iron,
        nickel,
      )
      skin(
        [
          [1.46, -1.38, 1.29, 0.4, 0.37],
          [3.4, -1.45, 0.56, 0.45, 0.21],
          [6.86, -0.01, -2.14, 0.018, 0.026],
        ],
        palette,
        slate,
      )
      edge([1.47, -2.76, 3.5], [2.15, -1.1, 2.7], [2.59, -0.11, 0.23])
    })
  } else if (s === 2) {
    // A carapace, six weight-bearing limbs and four hooked mandibles.
    skin(
      [
        [0, -2.13, -0.1, 0.32, 0.32],
        [0, -0.31, 0.51, 2.13, 1.71],
        [0, 1.17, -0.18, 2.63, 1.98],
        [0, 2.92, -1, 1.93, 1.55],
        [0, 3.92, -2, 0.1, 0.12],
      ],
      0x492e29,
      brass,
    )
    wings((j) => {
      // The dorsal vents are rooted in the carapace beneath the folded sails.
      joint = 0
      for (let i = 0; i < 5; i++) {
        const u = i / 4,
          x = 0.68 + u * 2.23,
          y = 2.31 - 0.61 * u,
          z = 1.21 - 0.66 * u
        const crown = 0.42 + 1.18 * (1 - u)
        skin(
          [
            [x - 0.38, y - 0.38, z, 0.26, 0.22],
            [x, y, z + 0.27, 0.38, 0.36],
            [x + 0.25, y + crown * 0.74, z, 0.22, 0.23],
            [x + 0.63, y + crown + 0.69, z - 0.64, 0.012, 0.012],
          ],
          i % 2 ? 0x4c241e : iron,
          0xc16834,
          1,
        )
        edge(
          [x - 0.19, y, z + 0.58],
          [x + 0.21, y + crown * 0.74, z + 0.26],
          [x + 0.61, y + crown + 0.66, z - 0.59],
          0.071,
          i % 2 ? lit : 0xffb251,
        )
      }
      joint = 0
      // Compound eyes cling to the fixed skull above the hinged jaws.
      lens(0.47, 0.83, 3.33, 0.49, 0.35, 0.5, 0xff550e, brass)
      lens(0.94, 1.16, 2.59, 0.25, 0.16, 0.54, 0xffbf2e, iron)
      lens(1.23, 1.48, 2.34, 0.188, 0.145, 0.59, 0xff701b, brass)
      // Bioluminescent plates and hooked antennae frame the movable jaw.
      skin(
        [
          [0.46, 0.53, 2.31, 0.29, 0.43],
          [1.06, 1.82, 2.12, 0.29, 0.33],
          [1.39, 2.87, 1.36, 0.16, 0.18],
          [1.29, 4.27, 0.91, 0.01, 0.02],
        ],
        iron,
        brass,
        1,
      )
      for (let i = 0; i < 5; i++) {
        const y = 1.34 + 0.49 * i,
          z = 2.19 - 0.38 * i
        edge(
          [0.12, y, z],
          [0.94, y - 0.14, z - 0.03],
          [1.74, y - 0.5, z - 0.39],
          0.077,
          i % 2 ? lit : 0xffbb39,
        )
      }
      for (let k = 0; k < 6; k++) {
        const v = k * 0.47
        skin(
          [
            [0.08, 1.2 + v, 1.5 - v * 0.8, 0.21, 0.32],
            [1.43, 0.89 + v, 1.31 - v * 0.67, 0.54, 0.47],
            [2.28, 0.11 + v, 0.64 - v * 0.58, 0.25, 0.29],
            [2.97, -0.87 + v, 0.82 - v * 0.43, 0.015, 0.05],
          ],
          k % 2 ? 0x632e20 : iron,
          brass,
          1,
        )
      }
      for (let k = 0; k < 3; k++) {
        // All three walking legs share a shoulder. The old outermost leg
        // rode the jaw pivot and swept through its neighbour on every bite.
        joint = j
        const d = k * 1.2,
          h = 2.64 - 1.26 * k
        skin(
          [
            [1.27, h * 0.42, -0.54, 0.75, 0.61],
            [2.81, h + 0.45, 0.53, 0.78, 0.72],
            [4.24 + d, h + 0.84, -1.1 + d, 0.55, 0.66],
            [4.88 + d, h + 0.13, -0.31 + d, 0.48, 0.41],
          ],
          0x382628,
          brass,
        )
        skin(
          [
            [4.19 + d, h + 0.69, -0.78 + d, 0.44, 0.59],
            [4.97 + d, h - 0.35, 0.43 + d, 0.61, 0.74],
            [5.2 + d, h - 2.04, 1 + d, 0.29, 0.29],
            [4.28 + d, h - 4.44, 2.4 + d, 0.015, 0.026],
          ],
          iron,
          0xc65821,
        )
        skin(
          [
            [4.6 + d, h + 0.53, d, 0.21, 0.27],
            [5.9 + d, h + 1.95, d - 0.9, 0.02, 0.02],
          ],
          brass,
          palette,
          1,
        )
      }
      // The inner tusks are fixed to the forged muzzle. Only the outer
      // mandibles swing, from a hinge beside the skull.
      joint = 0
      skin(
        [
          [0.46, 0.08, 3.19, 0.24, 0.34],
          [1.17, -0.48, 3.44, 0.25, 0.22],
          [1.24, -1.54, 3.68, 0.14, 0.21],
          [0.92, -2.27, 3.97, 0.019, 0.038],
        ],
        0x6f3820,
        bone,
        1,
      )
      edge([0.75, 0.13, 3.48], [1.22, -0.54, 3.71], [1.26, -1.43, 3.94], 0.087, lit)
      joint = j + 2
      for (let k = 0; k < 2; k++) {
        edge([1.67, -.6, 1.85], [1.97 + k*.78, -1.52, 2.67],
          [1.24 + k*.86, -2.62 - k*.38, 3.31], .052, lit)
        skin(
          [
            [1.3, -0.15, 1.05, 0.46, 0.41],
            [1.7 + k * 0.9, -1.09, 2, 0.61, 0.6],
            [1.48 + k * 0.88, -2.18, 2.86, 0.41, 0.38],
            [0.62 + k * 0.88, -3.13 - k * 0.73, 3.24, 0.03, 0.02],
          ],
          0x6f3820,
          brass,
        )
      }
    })
  } else if (s === 3) {
    // A delta interceptor with a hovering double aureole and six unfolding light sails.
    const obsidian = 0x19122e,
      gold = 0xffac3b,
      pearl = 0xfff6ec,
      bluelight = 0x76f6ff
    const leaf = (a, b, c, d, col) => {
      const axis = mix(b, c, 0.5)
      quad(a, b, d, axis, col, true)
      quad(a, axis, d, c, 0xfff0b6, true)
    }
    for (const r of [2.35, 2.47, 2.72]) {
      arc(0, 1.23, -1.93, r, r === 2.47 ? 0.05 : 0.017, 0.022, 0, tau, r === 2.47 ? pearl : gold, true, 96)
    }
    for (let j = 0; j < 32; j++) {
      const a = (j * tau) / 32
      if (j % 2 === 0) {
        const pt = (r, da) => [r * cos(a + da), 1.23 + r * sin(a + da), -1.89]
        leaf(pt(2.7, 0), pt(2.89, -0.035), pt(2.89, 0.035), pt(j % 4 ? 3.03 : 3.41, 0), bluelight)
      }
      arc(0, 1.23, -1.93, 2.61, 0.069, 0.02, a, a + 0.14, j % 4 ? brass : pearl, true, 3)
    }
    skin(
      [
        [0, -2.97, 3.64, 0.017, 0.031],
        [0, -1.32, 2.91, 0.64, 0.44],
        [0, 0.24, 1.2, 1.11, 0.77],
        [0, 1.01, 0.11, 0.68, 0.84],
        [0, 1.49, -2, 0.39, 0.41],
        [0, 2.4, -3, 0.035, 0.04],
      ],
      obsidian,
      pearl,
    )
    wings((j) => {
      skin(
        [
          [0.04, -2.87, 3.55, 0.019, 0.02],
          [0.7, -0.92, 2.24, 0.24, 0.25],
          [1.36, 0.08, 0.99, 0.55, 0.47],
          [2.2, 0.42, -0.78, 0.49, 0.37],
          [5.4, 0.79, -3.08, 0.029, 0.048],
        ],
        pearl,
        brass,
      )
      skin(
        [
          [0.56, -1.48, 2.3, 0.09, 0.15],
          [1.71, -0.42, 1.18, 0.53, 0.44],
          [2.68, 0.38, 0.1, 0.81, 0.52],
          [4.27, 0.78, -1.21, 0.37, 0.4],
          [6.11, 1.62, -3, 0.019, 0.031],
        ],
        obsidian,
        nickel,
      )
      skin(
        [
          [1.08, -0.96, 2, 0.09, 0.12],
          [1.69, 0.24, 1, 0.58, 0.56],
          [1.33, 1.62, -1.1, 0.34, 0.32],
          [0.93, 3.14, -2.29, 0.02, 0.025],
        ],
        pearl,
        brass,
      )
      edge([0.04, -2.7, 3.63], [0.69, -0.87, 2.62], [1.78, 0.22, 1.59], 0.088, bluelight)
      spindle(1.73, -0.19, 1.48, 0.29, 0.39, obsidian, bluelight)
      for (let l = 0; l < 3; l++) {
        joint = j + (l === 2 ? 2 : 0)
        const y = [0.38, 0.01, -0.47][l],
          sy = [1, -1, -1][l],
          z = -0.18 - l * 0.21
        const x = [1.48, 1.78, 1.04][l]
        // A line of sapphire ocelli links each sail to its pivot.
        for (let k = 0; k < 3; k++) {
          const u = k * 0.71
          lens(
            x + 1.11 + u,
            y + sy * (0.58 + u * 0.42),
            z + 0.98 - 0.38 * u,
            0.46 - 0.042 * k,
            0.17 - 0.02 * k,
            sy * 0.42,
            k === 0 ? bluelight : gold,
            k === 1 ? pearl : brass,
          )
        }
        for (let n = 0; n < 7; n++) {
          const k = n / 6
          const tipX = [8.96 - 3.75 * k, 9.17 - 2.61 * k, 5.67 - 2.32 * k][l]
          const tipY = y + sy * ([1.17, 0.26, 1.61][l] + k * [4.26, 2.14, 2.97][l])
          const base = [x + 0.34 * k, y + 0.47 * k * sy, z],
            tip = [tipX, tipY, -1.15 - 2.11 * k]
          const mid = mix(base, tip, 0.51)
          mid[1] += sy * 0.33
          const lo = mid.slice(),
            hi = mid.slice()
          lo[1] -= 0.084 + 0.097 * (1 - k)
          hi[1] += 0.11 + 0.086 * (1 - k)
          // Rigid black-and-gold feather roots cast a dark split through
          // the white wing. The hot tip still has its original silhouette.
          const shoulder = mix(base, tip, 0.45),
            pin = mix(base, tip, 0.79)
          shoulder[1] += sy * 0.09
          for (const p of [shoulder, pin]) p[2] += 0.24
          skin(
            [
              [base[0], base[1], base[2] + 0.12, 0.028, 0.08],
              [...shoulder, 0.103, 0.083],
              [...pin, 0.008, 0.016],
            ],
            n % 2 ? obsidian : brass,
            n % 2 ? brass : pearl,
            0,
          )
          leaf(base, lo, hi, tip, n % 2 ? gold : pearl)
          const splinter = mix(base, tip, 0.76)
          const v = mix(base, tip, 0.43)
          v[2] += 0.28
          leaf(
            [v[0], v[1] - 0.11, v[2]],
            [v[0] + 0.63, v[1] + 0.08, v[2]],
            [v[0] + 0.63, v[1] - 0.18, v[2]],
            splinter,
            n % 2 ? gold : bluelight,
          )
          if (n % 3 === 0)
            skin(
              [
                [x, y, z, 0.18, 0.29],
                [mid[0], mid[1] - 0.24 * sy, z, 0.11, 0.13],
                [tipX + 0.57, tipY + 0.058, -1.1, 0.012, 0.014],
              ],
              pearl,
              brass,
              1,
            )
          edge(
            base,
            [mid[0], mid[1] + 0.21 * sy, z + 0.04],
            [tipX + 0.37, tipY + 0.06, tip[2]],
            0.036,
            n % 2 ? 0xffd44f : bluelight,
          )
        }
      }
    })
    // Black canopy and the split vertical beacon.
    skin(
      [
        [0, -1.54, 3.21, 0.02, 0.012],
        [0, -0.1, 2.05, 0.52, 0.57],
        [0, 0.78, 1.33, 0.34, 0.43],
        [0, 1.65, 1.12, 0.01, 0.03],
      ],
      obsidian,
      0x463366,
      0,
    )
    edge([0, -1.42, 3.31], [0, 0.11, 2.64], [0, 1.31, 1.63], 0.11, bluelight)
    leaf([0, 1.71, 1.22], [-0.1, 2.64, 1.14], [0.1, 2.64, 1.14], [0, 5.37, -0.61], pearl)
  } else {
    loop(-0.38, 1.35, 0.88, 0.97, iron)
    loop(0.59, 1.58, 0.53, 0.48, body)
    halo(1.29, 1.58, 18, 0.28)
    loop(1.59, 1.29, 0.061, 0.043, lit, true)
    // The clock is an orbital settlement. Each deck has windows and a shadow gap.
    halo(0.69, 2.38, 24)
    loop(-0.52, 5.31, 0.68, 0.37, body)
    loop(0.04, 4.72, 0.08, 0.11, brass)
    loop(-1.28, 6.31, 0.13, 0.14, nickel)
    loop(-1.1, 6.43, 0.024, 0.024, lit, true)
    for (let j = 0; j < 12; j++) {
      joint = j + 1
      const a = (j * tau) / 12,
        b = ((j + 1) * tau) / 12
      const rib = (r, z, w, h, offset = 0) => [...curl(a + offset, r, z), w, h]
      // Paired escapement teeth under each rotating hour block. The cut
      // between them opens as the weapon winds up.
      for (const side of [-1, 1]) {
        const c = side * 0.11
        foil(
          [
            rib(4.99, 0.13, 0.16, 0.17, c),
            rib(4.37, 0.27, 0.27, 0.23, c * 1.4),
            rib(3.82, 0.55, 0.15, 0.11, c * 1.52),
            rib(3.04, 0.72, 0.01, 0.02, c * 0.68),
          ],
          side < 0 ? 0x1e3e55 : brass,
          side < 0 ? brass : slate,
          0,
        )
        louvre(a + c * 1.4, 3.89, 0.79, 0.57, 0.033, side < 0 ? lit : glass, true)
      }
      // Four cardinal index markers, with shorter paired hashes at each hour.
      const ticks = j % 3 === 0 ? 3 : 2
      for (let i = 0; i < ticks; i++) {
        const u = a + (i - (ticks - 1) / 2) * 0.049
        louvre(u, 3.34, 1.21, ticks === 3 ? 1.04 : 0.66, 0.056, ticks === 3 ? 0xffbd5a : lit, true)
      }
      foil(
        [
          rib(2, 0.05, 0.24, 0.25),
          rib(3.3, 0.03, 0.37, 0.42, 0.085),
          rib(4.8, 0.19, 0.57, 0.46, 0.12),
          rib(6.29, -0.82, 0.019, 0.045, 0.18),
        ],
        body,
        brass,
        2,
      )
      arc(0, 0, 0.23, 5.45, 0.58, 0.47, a + 0.017, b - 0.017, j % 3 ? slate : nickel)
      arc(0, 0, 0.73, 5.28, 0.32, 0.14, a + 0.034, b - 0.044, iron)
      arc(0, 0, 0.91, 5.31, 0.037, 0.015, a + 0.063, b - 0.075, lit, true)
      for (let i = 0; i < 17; i++) {
        const u = a + 0.032 + i * 0.027
        louvre(u, 5.78, 0.74, i % 4 ? 0.13 : 0.27, 0.026, i % 4 ? ice : lit, true)
        louvre(u, 4.86, 0.728, 0.19, 0.036, i % 3 ? iron : nickel)
      }
      // An escapement has an engraved index for the hour. Twelve o'clock
      // points up at rest and its neighbouring numerals rotate with the dial.
      const glyphs = ['III', 'II', 'I', 'XII', 'XI', 'X', 'IX', 'VIII', 'VII', 'VI', 'V', 'IV'][j]
      for (let k = 0; k < glyphs.length; k++) {
        const mid = a - (k - (glyphs.length - 1) * 0.5) * 0.039
        const mark = (r, d, t) => curl(mid + d, r, t)
        const stroke = (u, v) => {
          quad(
            mark(2.77, u - 0.007, 1.12),
            mark(2.77, u + 0.007, 1.12),
            mark(3.22, v + 0.007, 1.12),
            mark(3.22, v - 0.007, 1.12),
            j % 3 ? glass : ice,
            true,
          )
        }
        if (glyphs[k] === 'I') stroke(0, 0)
        else {
          const tip = glyphs[k] === 'V' ? 0 : 0.012
          stroke(-tip, 0.012)
          stroke(tip, -0.012)
        }
      }
      const [x, y] = curl(a, 5.41, 0)
      spindle(x, y, 0.52, 0.47, 0.61, body, glass)
      foil([rib(4.06, 1, 0.02, 0.04), rib(4.75, 1, 0.21, 0.2), rib(5.74, 1, 0.065, 0.04)], brass, nickel)
      if (j % 3 === 0)
        foil(
          [rib(5.8, -0.22, 0.43, 0.34), rib(6.38, -0.01, 0.28, 0.49), rib(7.54, 0.5, 0.016, 0.02)],
          body,
          brass,
          2,
        )
    }
    joint = 0
    for (let i = 0; i < 60; i++)
      louvre(
        (i * tau) / 60,
        2.68,
        0.83,
        i % 5 ? 0.21 : 0.68,
        i % 5 ? 0.015 : 0.052,
        i % 5 ? nickel : lit,
        true,
      )
  }
  // Slotted concentric gimbals and tiny guide lights provide a scale reference.
  if (s === 4)
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32
      arc(0, 0, 1.31, 1.94, 0.138, 0.17, a, a + 0.137, i % 4 ? body : brass, false, 2)
      louvre(a + 0.061, 1.86, 1.51, 0.14, 0.026, glass, true)
      if (i % 4 === 0) spindle(...curl(a + 0.06, 2, 1.45), 0.112, 0.13, body, lit, 8)
    }
  const root = new T.Group()
  for (const [key, { pos, col }] of [...batches.entries()].sort((a, b) => a[0] - b[0])) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    if (!(key % 2)) carbonUV(g, 0.37)
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, key % 2 ? flat : metal)
    mesh.userData.joint = key >> 1
    root.add(mesh)
  }
  return root
}
export { shell as capital }
export const sizes = [1.22, 1.64, 1.58, 1.43, 1.47]
