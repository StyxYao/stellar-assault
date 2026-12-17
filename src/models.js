import { miniColour } from './miniboss.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { capital } from './capitals.js'
import { signature, rig } from './hangar.js'
import * as T from 'three'
import { normalMap } from './lighting.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { colours } from './sim.js'
const V = (...v) => new T.Vector3(...v),
  tau = 2 * Math.PI
const hull = 0xdce9f6,
  mid = 0x526681,
  dark = 0x142038,
  steel = 0x91a5bc
function armor() {
  const el = document.createElement('canvas')
  el.width = el.height = 1024
  const c = el.getContext('2d')
  let seed = 4313
  const r = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  c.fillStyle = '#535866'
  c.fillRect(0, 0, 1024, 1024)
  for (let y = 0; y < 1024;) {
    const h = 48 + Math.floor(r() * 116)
    for (let x = 0; x < 1024;) {
      let w = 100 + Math.floor(r() * 230),
        v = 210 + Math.floor(r() * 43)
      c.fillStyle = 'rgb(' + [v, v, v] + ')'
      c.fillRect(x + 1, y + 1, w - 2, h - 2)
      c.fillStyle = '#fff'
      c.fillRect(x + 2, y + 2, w - 4, 2)
      c.fillStyle = '#596678'
      for (let i = 0; i < 4; i++) c.fillRect(x + (i % 2 ? w - 9 : 6), y + (i < 2 ? 7 : h - 9), 3, 3)
      if (r() > 0.66) for (let i = 0; i < 7; i++) c.fillRect(x + w - 56 + i * 5, y + h - 23, 3, 13)
      if (r() < 0.35) {
        c.fillStyle = '#7c8790'
        c.fillRect(x + 14, y + 12, 23, 5)
        c.fillRect(x + 14, y + 21, 46, 2)
      }
      x += w
    }
    y += h
  }
  for (let i = 0; i < 70000; i++) {
    c.fillStyle = 'rgba(4,10,14,' + r() * 0.17 + ')'
    c.fillRect(r() * 1024, r() * 1024, r() * 7, 1)
  }
  // Fly-cut seams with bright worn edges and shadowed service ports.
  for (let i = 0; i < 84; i++) {
    const x = r() * 1012,
      y = r() * 1012,
      w = 6 + r() * 21
    c.fillStyle = '#515964'
    c.fillRect(x, y, w, 4)
    c.fillStyle = '#fcfeff'
    c.fillRect(x, y + 4, w, 1)
    if (i % 5 === 0) {
      c.strokeStyle = '#8c96a1'
      c.lineWidth = 2
      c.strokeRect(x - 4, y - 4, w + 8, 14)
      c.fillStyle = '#828992'
      c.fillRect(x - 5, y + 17, w + 10, 2)
    }
  }
  // Etched fasteners, alternating flush panels, inset inspection ports and fine drag marks.
  for (let j = 0; j < 16; j++) {
    const x = (j * 191) % 1012,
      y = (j * 331 + 74) % 1000
    c.fillStyle = '#3d424c'
    c.fillRect(x, y, 69, 21)
    c.fillStyle = '#9eabb2'
    c.fillRect(x + 1, y + 1, 67, 18)
    for (let b = 0; b < 12; b++) {
      c.fillStyle = '#212531'
      c.fillRect(x + 4 + 5 * b, y + 3, 3, 14)
      c.fillStyle = '#d6d3c7'
      c.fillRect(x + 4 + 5 * b, y + 3, 1, 14)
    }
  }
  for (let j = 0; j < 104; j++) {
    const x = 1014 * r(),
      y = r() * 1011
    c.strokeStyle = '#525667b0'
    c.lineWidth = 1.5
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + 11, y)
    c.lineTo(x + 18, y + 7)
    c.lineTo(x + 52, y + 7)
    c.stroke()
    c.fillStyle = '#565963'
    c.fillRect(x + 6, y + 4, 5, 4)
    c.fillStyle = '#f8fafa'
    c.fillRect(x + 6, y + 8, 5, 1)
  }
  for (let j = 0; j < 1450; j++) {
    const x = r() * 1024,
      y = r() * 1024
    c.fillStyle = r() > 0.6 ? '#fafaff42' : '#4548542f'
    c.fillRect(x, y, r() * 48, 0.7)
  }
  const tex = new T.CanvasTexture(el)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
const panels = armor()
const wear = panels.clone()
wear.colorSpace = T.NoColorSpace
wear.needsUpdate = true
const lit = new T.MeshStandardMaterial({
  map: panels,
  normalMap,
  normalScale: new T.Vector2(0.51, 0.51),
  bumpScale: 0.011,
  vertexColors: true,
  metalness: 0.41,
  roughness: 0.61,
  roughnessMap: wear,
  side: T.DoubleSide,
  flatShading: true,
})
const emit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
const aerometal = new T.MeshStandardMaterial({
  vertexColors: true,
  map: panels,
  metalness: 0.55,
  roughness: 0.38,
  roughnessMap: wear,
  bumpScale: 0.012,
  normalMap,
  normalScale: new T.Vector2(0.51, 0.51),
  side: T.DoubleSide,
})
const glass = new T.MeshPhysicalMaterial({
  color: 0x164273,
  metalness: 0.74,
  roughness: 0.105,
  clearcoat: 1,
  clearcoatRoughness: 0.04,
})
export class Kit {
  parts = [[], []]
  add(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, light = false) {
    if (g.index) g = g.toNonIndexed()
    g.deleteAttribute('uv')
    g.rotateX(rx)
    g.rotateY(ry)
    g.rotateZ(rz)
    g.translate(x, y, z)
    const p = g.attributes.position,
      n = g.attributes.normal,
      uv = []
    for (let i = 0; i < p.count; i++) {
      let x = Math.abs(n.getX(i)),
        y = Math.abs(n.getY(i)),
        z = Math.abs(n.getZ(i))
      const a = p.getX(i),
        b = p.getY(i),
        d = p.getZ(i)
      if (x >= y && x >= z) uv.push(d * 0.37, b * 0.37)
      else if (y >= z) uv.push(d * 0.37, a * 0.37)
      else uv.push(a * 0.37, b * 0.37)
    }
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    const a = new Float32Array(g.attributes.position.count * 3),
      c = new T.Color(col)
    for (let j = 0; j < a.length; j += 3) c.toArray(a, j)
    g.setAttribute('color', new T.BufferAttribute(a, 3))
    this.parts[+light].push(g)
  }
  box(col, x, y, z, w, h, d, rz = 0, lit = false, ry = 0) {
    const radius = Math.min(w, h, d) * 0.19
    this.add(
      this.chamfer && !lit && radius > 0.02
        ? new RoundedBoxGeometry(w, h, d, 1, radius)
        : new T.BoxGeometry(w, h, d),
      col,
      x,
      y,
      z,
      0,
      ry,
      rz,
      lit,
    )
  }
  pipe(col, x, y, z, r, r2, d, lit = false, N = 12) {
    this.add(new T.CylinderGeometry(r, r2, d, N), col, x, y, z, Math.PI / 2, 0, 0, lit)
  }
  hoop(col, r, t, z, lit = false, n = 64) {
    this.add(new T.TorusGeometry(r, t, 6, n), col, 0, 0, z, 0, 0, 0, lit)
  }
  plate(col, coords, y, h, lit = false) {
    const S = new T.Shape()
    coords.forEach(([x, z], i) => (i ? S.lineTo(x, -z) : S.moveTo(x, -z)))
    S.closePath()
    const g = new T.ExtrudeGeometry(S, {
      depth: h,
      bevelEnabled: h > 0.056,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 1,
    })
    this.add(g, col, 0, y, 0, -Math.PI / 2, 0, 0, lit)
  }
  shell(col, rings) {
    const A = []
    function pt([z, w, y, h], i) {
      let a = (tau * i) / 20
      return [Math.cos(a) * w, y + Math.sin(a) * h, z]
    }
    for (let i = 0; i < 20; i++)
      for (let j = 1; j < rings.length; j++) {
        const a = pt(rings[j - 1], i),
          b = pt(rings[j - 1], i + 1),
          d = pt(rings[j], i),
          e = pt(rings[j], i + 1)
        A.push(...a, ...b, ...d, ...d, ...b, ...e)
      }
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(A, 3))
    g.computeVertexNormals()
    this.add(g, col)
  }
  done() {
    let g = new T.Group()
    this.parts.forEach((all, i) => {
      const bins = [[]]
      if (this.joints)
        for (const part of all) {
          part.computeBoundingBox()
          const { x, y } = part.boundingBox.getCenter(new T.Vector3())
          const bin =
            Math.hypot(x, y) < 2.38
              ? 0
              : 1 + ((Math.round((Math.atan2(y, x) * this.joints) / tau) + this.joints) % this.joints)
          ;(bins[bin] ??= []).push(part)
        }
      else bins[0] = all
      bins.forEach((a, j) => {
        if (a.length) {
          g.add(new T.Mesh(mergeGeometries(a), i ? emit : lit))
          g.children.at(-1).userData.joint = j
          a.forEach((p) => p.dispose())
        }
      })
    })
    return g
  }
}
import { detail } from './foundry.js'
export function jet(code) {
  const f = Math.floor(code / 3),
    v = code % 3,
    k = new Kit(),
    accent = [0x0966ec, 0xff7e19, 0xe03282, 0xffa321, 0x257d9e, 0xeae9e0, 0x8b43d1, 0xdf2045, 0xf440eb][
      code
    ],
    light = colours[f],
    body = [hull, 0x677e91, 0x393e53, 0xa99a84, 0x344c71, 0xd9ede1, 0x424565, 0x2b203b, 0x604885][code]
  k.chamfer = true
  const span = [1.78, 2.54, 2.14, 2.19, 1.89, 1.94, 2.42, 2.16, 2.44][code]
  k.shell(body, [
    [-2.76, 0.015, 0.04, 0.01],
    [-1.1, 0.34, 0.03, 0.24],
    [0.34, 0.48, 0, 0.31],
    [1.45, 0.31, 0.03, 0.24],
    [1.5, 0.02, 0.02, 0.02],
  ])
  k.shell(0x102540, [
    [-1.67, 0.01, 0.24, 0.01],
    [-0.73, 0.235, 0.3, 0.21],
    [-0.2, 0.225, 0.33, 0.23],
    [0.11, 0.15, 0.32, 0.09],
  ])
  k.box(accent, 0, 0.324, 0.74, 0.12, 0.035, 1.03)
  for (let m of [-1, 1]) {
    let plate = (co, points, y, h, e) =>
      k.plate(
        co,
        points.map(([x, z]) => [m * x, z]),
        y,
        h,
        e,
      )
    let edge = [1.44, 0.08, -0.97, -0.31, -1.13, 0.17, 1.85, 2.31, 1.61][code]
    plate(
      dark,
      [
        [0.24, -1.28],
        [span, edge],
        [span - 0.07, edge + 0.42],
        [0.25, 1.25],
      ],
      -0.08,
      0.12,
    )
    plate(
      body,
      [
        [0.35, -1.15],
        [span - 0.02, edge + 0.03],
        [span - 0.15, edge + 0.26],
        [0.36, 0.92],
      ],
      0.04,
      0.085,
    )
    plate(
      accent,
      [
        [0.47, -0.96],
        [span, edge],
        [span - 0.13, edge + 0.18],
        [0.47, -0.65],
      ],
      0.128,
      0.018,
    )
    plate(
      mid,
      [
        [0.88, 0.26],
        [span - 0.35, edge + 0.21],
        [1.26, 1.04],
      ],
      0.134,
      0.018,
    )
    plate(
      light,
      [
        [0.96, 0.57],
        [span - 0.28, edge + 0.23],
        [1.07, 0.74],
      ],
      0.157,
      0.009,
      true,
    )
    if (f === 2 || v === 2)
      plate(
        accent,
        [
          [0.68, 0.34],
          [span * 0.89, 1.6],
          [span + 0.26, 2.15],
          [1.22, 1.66],
        ],
        -0.19,
        0.08,
      )
    for (let j = 0; j < 6; j++) {
      let x = m * (0.82 + 0.072 * j),
        z = -0.41 + 0.08 * j
      k.box(j === 0 ? accent : steel, x, 0.152, z, 0.032, 0.013, 0.26, 0, false, -m * 0.26)
    }
    k.pipe(dark, span * m, 0.032, edge + 0.15, 0.081, 0.038, 0.53, false, 8)
    k.pipe(m > 0 ? 0x22ffe8 : 0xff4e24, span * m, 0.033, edge + 0.42, 0.049, 0.069, 0.072, true)
    const x = 0.65 * m
    k.pipe(dark, x, 0, 0.34, 0.29, 0.24, 2.32)
    k.pipe(body, x, 0.03, 0.15, 0.298, 0.218, 1.76)
    k.pipe(accent, x, 0.03, -0.85, 0.21, 0.014, 0.83)
    k.pipe(mid, x, 0, 1.21, 0.32, 0.3, 0.36)
    k.pipe(dark, x, 0, 1.46, 0.245, 0.33, 0.29)
    k.pipe(light, x, 0, 1.608, 0.201, 0.195, 0.03, true)
    k.pipe(0xffffff, x, 0, 1.637, 0.136, 0.145, 0.032, true)
    for (let i = 0; i < 6; i++)
      k.box(i === 0 ? light : dark, x, 0.331, 0.74 - i * 0.119, 0.26, 0.018, 0.055, 0, i === 0)
    // Swept stabilizers and nested engine vanes
    function fin(y1, y2, z1, z2, z3, z4, col, em = false) {
      const outline = new T.Shape()
      outline.moveTo(-z1, y1)
      outline.lineTo(-z2, y1)
      outline.lineTo(-z3, y2)
      outline.lineTo(-z4, y2)
      outline.closePath()
      const g = new T.ExtrudeGeometry(outline, {
        depth: col === dark ? 0.045 : col === body ? 0.058 : 0.065,
        bevelSegments: 1,
        bevelSize: 0.005,
        bevelThickness: 0.005,
      })
      g.translate(0, 0, col === dark ? -0.0225 : col === body ? -0.029 : -0.0325)
      k.add(g, col, m * 0.721, 0, 0, 0, Math.PI * 0.5, -m * 0.46, em)
    }
    fin(0.12, 0.91, 0.06, 1.28, 1.57, 1.04, dark)
    fin(0.19, 0.68, 0.21, 1.29, 1.45, 0.88, body)
    fin(0.69, 0.82, 0.83, 1.5, 1.54, 0.973, accent)
    fin(0.88, 0.917, 1.05, 1.56, 1.57, 1.09, light, true)
    for (let i = 0; i < 16; i++) {
      let a = (i * Math.PI) / 8
      k.box(i % 2 ? mid : steel, x + 0.245 * Math.cos(a), 0.245 * Math.sin(a), 1.54, 0.045, 0.075, 0.165, a)
      k.box(dark, x + 0.293 * Math.cos(a), 0.293 * Math.sin(a), 1.18, 0.046, 0.073, 0.13, a)
    }
    k.pipe(mid, x, 0, -0.46, 0.278, 0.26, 0.09)
    k.pipe(dark, x, 0, -0.51, 0.265, 0.257, 0.022)
    for (let j = 0; j < 4; j++) {
      k.box(dark, x + m * 0.075, 0.285, -0.34 + j * 0.082, 0.18, 0.038, 0.049)
      k.box(
        j === 0 ? 0xff6c19 : steel,
        x + m * 0.075,
        0.312,
        -0.34 + j * 0.082,
        0.143,
        0.012,
        0.031,
        0,
        j === 0,
      )
    }
    plate(
      dark,
      [
        [0.265, -1.75],
        [0.345, -1.14],
        [0.47, -0.1],
        [0.415, 0.45],
        [0.328, -0.02],
      ],
      0.106,
      0.04,
    )
    plate(
      accent,
      [
        [0.257, -1.7],
        [0.315, -1.17],
        [0.422, -0.23],
        [0.367, -0.37],
      ],
      0.154,
      0.018,
    )
    k.box(mid, m * 0.294, 0.251, -0.62, 0.056, 0.062, 0.63, 0, false, m * 0.11)
    k.box(0xffbc49, m * 0.306, 0.285, -0.46, 0.034, 0.012, 0.142, 0, true)
    for (let j = 0; j < 3; j++)
      k.box(
        0xff7621,
        m * (span - 0.24 + 0.052 * j),
        0.162,
        edge - 0.1 + 0.044 * j,
        0.024,
        0.01,
        0.174,
        0,
        true,
        -m * 0.39,
      )
    k.pipe(mid, span * m, 0.026, edge, 0.082, 0.065, 1.03)
    k.pipe(light, span * m, 0.026, edge + 0.54, 0.058, 0.065, 0.09, true)
    for (let j = 0; j < 4; j++)
      k.pipe(
        j === 0 ? light : steel,
        x,
        0,
        1.29 + j * 0.066,
        0.325 - j * 0.022,
        0.335 - j * 0.022,
        0.027,
        j === 0,
        16,
      )
    k.box(mid, m * 0.43, 0.215, 0.12, 0.11, 0.085, 1.3, 0, false, -0.07 * m)
    k.box(light, m * 0.43, 0.264, 0.32, 0.028, 0.012, 0.55, 0, true)
    plate(
      steel,
      [
        [0.84, 0.16],
        [1.05, 0.32],
        [1.28, 0.91],
        [0.83, 1.07],
      ],
      0.112,
      0.01,
    )
    for (let j = 0; j < 6; j++)
      k.box(dark, m * (1.06 + j * 0.045), 0.165, 0.62 + j * 0.052, 0.024, 0.018, 0.153, 0, false, -m * 0.33)
    k.box(steel, 0.35 * m, 0.24, 0.4, 0.054, 0.05, 1.08)
    if (f === 1) {
      k.pipe(body, 1.51 * m, 0.09, 0, 0.21, 0.13, 2.2)
      k.pipe(light, 1.51 * m, 0.09, 1.14, 0.14, 0.16, 0.08, true)
    }
  }
  signature(k, code, light)
  const model = k.done()
  model.children[0].material = aerometal
  for (const sign of [-1, 1]) {
    const nozzle = detail('engine', light)
    nozzle.position.set(0.65 * sign, 0, 1.46)
    model.add(nozzle)
  }
  const hatch = detail('mantle', light)
  hatch.position.set(0, 0.296, 0.66)
  hatch.rotation.x = -Math.PI / 2
  model.add(hatch)
  const canopy = new T.SphereGeometry(1, 40, 20)
  canopy.scale(0.227, 0.254, 0.79)
  canopy.rotateX(-0.09)
  const cabin = new T.Mesh(canopy, glass)
  cabin.position.set(0, 0.33, -0.665)
  model.add(cabin)
  for (const z of [-1.085, -0.46, -0.12]) {
    const a = new T.Mesh(
      new T.TorusGeometry(0.225, 0.009, 5, 32),
      new T.MeshStandardMaterial({ color: 0x304357, metalness: 0.63, roughness: 0.31 }),
    )
    a.position.set(0, 0.33 + (z + 0.665) * 0.09, z)
    const r = Math.sqrt(1 - ((z + 0.665) / 0.79) ** 2)
    a.scale.set(r * 1.03, r * 1.16, 1)
    model.add(a)
  }
  // Articulated split foils and painted edge strips, with a shared pivot at the wing root.
  for (const m of [-1, 1]) {
    const blade = new Kit()
    const cut = [
      [0, 0],
      [0.54 * m, 0.13],
      [0.48 * m, 0.41],
      [0.04 * m, 0.35],
    ]
    blade.plate(mid, cut, 0, 0.042)
    blade.plate(
      accent,
      [
        [0.05 * m, 0.035],
        [0.49 * m, 0.15],
        [0.48 * m, 0.25],
        [0.05 * m, 0.18],
      ],
      0.046,
      0.01,
    )
    blade.plate(
      light,
      [
        [0.06 * m, 0.27],
        [0.49 * m, 0.318],
        [0.48 * m, 0.358],
        [0.04 * m, 0.298],
      ],
      0.046,
      0.009,
      true,
    )
    for (let j = 0; j < 4; j++) {
      blade.box(
        j < 3 ? 0x9cabbf : accent,
        m * (0.086 + 0.06 * j),
        0.069,
        0.18,
        0.034,
        0.019,
        0.09,
        0,
        false,
        m * 0.22,
      )
    }
    const panel = blade.done()
    panel.name = 'foil'
    panel.position.set(0.84 * m, 0.173, f === 1 ? 0.53 : 0.81)
    panel.rotation.x = 0.13
    model.add(panel)
  }
  return model
}
export function drone(n, design = 0) {
  const k = new Kit(),
    col = [0xff4631, 0xfa2489, 0xff9131, 0xff2535][n]
  k.chamfer = true
  k.pipe(dark, 0, 0, 0, 0.46, 0.23, 1.17, false, 12)
  k.hoop(steel, 0.395, 0.042, 0.46, false, 16)
  for (let j = 0; j < 8; j++) {
    const t = (j * tau) / 8,
      x = 0.373 * Math.cos(t),
      y = 0.373 * Math.sin(t)
    k.box(j % 2 ? mid : steel, x, y, 0.36, 0.16, 0.14, 0.62, t)
    k.box(j % 2 ? col : 0xffdca5, x, y, 0.68, 0.056, 0.054, 0.04, t, true)
  }
  k.pipe(col, 0, 0, 0.64, 0.18, 0.4, 0.2, true)
  for (let s of [-1, 1]) {
    k.box(mid, s * 0.58, 0, 0, 0.82, 0.23, 0.72, s * (n === 1 ? 0.6 : -0.22))
    k.pipe(n === 2 ? steel : 0xa63337, 0.95 * s, 0, 0.13, 0.1, 0.22, 1.52)
    k.box(col, 0.94 * s, 0, 0.32, 0.085, n === 2 ? 1.22 : 0.55, 0.18, -s * 0.49, true)
    k.pipe(col, 0.65 * s, 0, 0.51, 0.08, 0.11, 0.21, true)
  }
  for (let s of [-1, 1]) {
    const span = [1.42, 1.34, 1.63, 1.11][n] * s
    k.plate(
      n === 3 ? 0x743058 : 0x71373a,
      [
        [0.19 * s, 0.32],
        [span, n === 1 ? -1.19 : 0.13],
        [span * 1.05, -0.32],
        [0.44 * s, -0.91],
      ],
      -0.15,
      0.16,
    )
    if (n === 1 || n === 3)
      k.add(
        new T.OctahedronGeometry(1).scale(0.19, n === 3 ? 0.89 : 0.63, 1.05),
        steel,
        0.77 * s,
        0,
        -0.35,
        0.45,
        0,
        s * 0.69,
      )
    if (n === 2)
      for (let j = 0; j < 3; j++)
        k.pipe(mid, s * (0.65 + j * 0.19), 0.31, -0.11, 0.12, 0.21, 0.85, false, 6)
  }
  rig(k, design)
  if (n === 3) k.hoop(col, 0.72, 0.04, 0.02, true)
  if (n === 2) k.hoop(mid, 0.77, 0.15, 0)
  return k.done()
}
// The side assemblies share buffers. One baked pair of hull/light meshes per
// joint keeps the opening animation cheap even with two sentinels in view.
export function miniBoss(type) {
  const col = miniColour(type),
    k = new Kit(),
    arm = new Kit()
  const shard = (kit, tint, x, y, z, w, h, d, rz, lit = false) =>
    kit.add(new T.OctahedronGeometry(1).scale(w, h, d), tint, x, y, z, 0, 0, rz, lit)
  const pod = (x, y, r, z) => {
    arm.pipe(mid, x, y, z - 0.45, r, r * 0.78, 0.9, false, 8)
    arm.pipe(steel, x, y, z, r * 0.88, r, 0.1, false, 8)
    arm.pipe(dark, x, y, z + 0.07, r * 0.66, r * 0.75, 0.12, false, 8)
    arm.pipe(col, x, y, z + 0.14, r * 0.45, r * 0.55, 0.04, true, 8)
    arm.pipe(0xfff5dc, x, y, z + 0.16, r * 0.21, r * 0.24, 0.025, true, 8)
    for (const sign of [-1, 1])
      arm.box(hull, x + sign * r * 0.8, y, z + 0.04, r * 0.27, r * 0.45, 0.16)
  }
  const blade = (a, b, c, d, width, z, tint, light = false) => {
    const angle = Math.atan2(d - b, c - a)
    arm.box(
      tint,
      (a + c) / 2,
      (b + d) / 2,
      z,
      Math.hypot(c - a, d - b),
      width,
      light ? 0.05 : 0.19,
      angle,
      light,
    )
  }
  if (type === 9) {
    // Survey frame, six collimators on a pair of folding brackets.
    k.box(dark, 0, 0, 0, 1.5, 0.52, 1.18)
    k.box(steel, 0, 0, 0.56, 0.86, 0.68, 0.44, Math.PI / 4)
    arm.box(mid, 0.98, 0, 0, 0.32, 1.96, 0.69)
    for (const s of [-1, 1]) {
      arm.box(hull, 0.76, s * 0.87, 0.12, 0.86, 0.18, 0.7)
      arm.box(col, 0.74, s * 0.87, 0.5, 0.86, 0.046, 0.06, 0, true)
      blade(0.13, s * 0.12, 0.93, s * 0.61, 0.146, 0.04, steel)
      blade(0.23, s * 0.14, 0.84, s * 0.48, 0.046, 0.16, col, true)
      pod(0.96, s * 0.56, 0.22, 0.41)
    }
    pod(1.02, 0, 0.27, 0.75)
    arm.box(steel, 0.97, 0, 0.34, 0.17, 1.65, 0.14)
  } else if (type === 10) {
    // Broad, sloped gunship with a gimballed lance and stepped missile racks.
    k.shell(mid, [
      [-1, 0.32, 0, 0.2],
      [-0.24, 0.9, 0, 0.57],
      [0.44, 0.68, -0.04, 0.42],
      [0.63, 0.24, 0, 0.2],
    ])
    k.pipe(steel, 0, 0, 0.62, 0.32, 0.46, 1.04, false, 8)
    k.pipe(dark, 0, 0, 1.11, 0.26, 0.28, 0.26, false, 8)
    k.hoop(col, 0.23, 0.035, 1.23, true, 16)
    shard(arm, steel, 0.85, 0.27, 0, 0.26, 0.68, 0.51, -0.46)
    blade(0.82, 0.26, 1.08, 0.82, 0.04, 0.25, col, true)
    blade(0.25, -0.28, 1.51, 0.31, 0.48, -0.21, dark)
    blade(0.3, 0.05, 1.32, 0.6, 0.17, 0.28, hull)
    blade(0.45, -0.54, 1.49, -0.04, 0.05, 0.12, col, true)
    for (let i = 0; i < 3; i++) pod(0.59 + i * 0.38, -0.19 + i * 0.18, 0.24 - i * 0.03, 0.79 - i * 0.25)
  } else if (type === 11) {
    // Two offset scythes form the orbit of the expanding salvo.
    shard(k, steel, 0, 0, 0, 0.68, 0.5, 0.91, 0)
    k.hoop(dark, 0.49, 0.066, 0.1, false, 24)
    k.hoop(col, 0.49, 0.03, 0.16, true, 24)
    for (let j = 0; j < 9; j++) {
      const a = j * 0.31 - 0.94,
        r = 0.97 + 0.031 * j
      const x = Math.cos(a),
        y = Math.sin(a)
      shard(arm, j % 2 ? steel : hull, x * r, y * r, 0.31 * y, 0.38 - j * 0.027, 0.44, 0.31, a + 0.21)
      shard(arm, col, x * r, y * r, 0.31 * y + 0.28, 0.09 - j * 0.007, 0.26, 0.086, a, true)
    }
    blade(0, 0, 0.85, -0.53, 0.21, 0, mid)
    pod(0.79, -0.49, 0.18, 0.37)
  } else if (type === 12) {
    // Vertical bomb rack. Vertical spine remains fixed as the ports unfold.
    shard(k, hull, 0, 0, 0, 0.4, 1.56, 0.87, 0)
    shard(k, col, 0, 0, 0.34, 0.084, 1.27, 0.64, 0, true)
    for (let j = -1; j <= 1; j++) {
      const x = 0.59 - 0.13 * Math.abs(j),
        y = j * 0.64
      blade(0, y * 0.7, x, y, 0.25, -0.28, mid)
      pod(x, y, 0.32, 0.45)
      shard(arm, col, x + 0.32, y, 0.4, 0.046, 0.32, 0.14, -0.36, true)
      shard(arm, steel, x + 0.32, y, 0.08, 0.25, 0.48, 0.46, -0.36)
    }
  } else if (type === 13) {
    // Successively smaller crystal forks trace the twin spiral.
    shard(k, 0xbfacff, 0, 0, 0, 0.48, 0.58, 0.94, 0)
    for (let j = 0; j < 7; j++) {
      const a = j * 0.44 - 0.91,
        r = 1.26 - j * 0.115,
        f = 1 - j * 0.092
      const x = Math.cos(a) * r,
        y = Math.sin(a) * r
      shard(arm, dark, x * 0.82, y * 0.82, -0.07, 0.32 * f, 0.59 * f, 0.52 * f, a + 0.61)
      shard(arm, j % 2 ? steel : 0x9278ea, x, y, 0, 0.28 * f, 0.59 * f, 0.62 * f, a + 0.76)
      shard(arm, col, x, y, 0.28 * f, 0.124 * f, 0.43 * f, 0.45 * f, a + 0.76, true)
    }
  } else {
    // Mirrored cathedral planes, bright leading edges.
    shard(k, steel, 0, 0, 0, 0.38, 0.84, 0.86, 0)
    for (let j = 0; j < 3; j++) {
      const x = 0.47 + j * 0.32,
        y = 0.4 - j * 0.34,
        h = 1.06 - 0.22 * j
      shard(arm, j === 1 ? 0x516692 : hull, x, y, 0, 0.32, h, 0.37, -0.35)
      shard(arm, dark, x, y, 0.17, 0.15, h * 0.97, 0.25, -0.35)
      shard(arm, col, x, y, 0.27, 0.078, h * 0.91, 0.23, -0.35, true)
    }
    pod(0.54, -0.28, 0.19, 0.5)
  }
  const z = type === 10 ? 1.27 : 0.98
  k.pipe(dark, 0, 0, z - 0.24, 0.205, 0.32, 0.52, false, 8)
  k.pipe(col, 0, 0, z + 0.03, 0.165, 0.18, 0.08, true, 8)
  k.pipe(0xfff5dc, 0, 0, z + 0.08, 0.092, 0.12, 0.04, true, 8)
  const g = k.done(),
    port = arm.done(),
    starboard = port.clone()
  if (type === 11 || type === 13) starboard.rotation.z = Math.PI
  else starboard.scale.x = -1
  g.add(port, starboard)
  return g
}
export function flagship(n) {
  return capital(n, panels, wear)
}
export function core(n) {
  const c = [0xff2f37, 0xb75cff, 0xff7612, 0xffdc75, 0x55faff][n],
    k = new Kit()
  const num = [11, 7, 3, 16, 12][n]
  for (let j = 0; j < num; j++) {
    const a = (tau * j) / num,
      x = Math.cos(a),
      y = Math.sin(a)
    if (n === 0) {
      k.box(steel, x * 0.94, y * 0.94, 1.93, 0.82, 0.26, 0.17, a + 0.53)
      k.box(c, x * 0.86, y * 0.86, 2.05, 0.67, 0.057, 0.09, a + 0.53, true)
    } else if (n === 1) {
      k.add(new T.OctahedronGeometry(0.32).scale(0.96, 0.8, 3.4), 0x8754b2, x * 0.91, y * 0.91, 2, 0, 0, a)
      k.pipe(c, x * 0.82, y * 0.82, 2.73, 0.014, 0.14, 1, true)
    } else if (n === 2) {
      k.pipe(steel, x * 0.68, y * 0.68, 1.8, 0.49, 0.52, 0.61, false, 8)
      k.pipe(dark, x * 0.68, y * 0.68, 2.12, 0.36, 0.42, 0.08, false, 8)
      k.pipe(c, x * 0.68, y * 0.68, 2.22, 0.226, 0.24, 0.1, true, 8)
    } else if (n === 3) {
      k.add(
        new T.OctahedronGeometry(0.5).scale(1, 0.22, 0.58),
        j % 2 ? 0xffcc51 : hull,
        x * 0.84,
        y * 0.84,
        2.18,
        0,
        0,
        a,
        true,
      )
    } else {
      k.box(c, x * 1.05, y * 1.05, 2.5, 0.39, 0.04, 0.05, a, true)
      if (j === 0 || j === 4) k.box(0xffb850, x * 2.45, y * 2.45, 2.25, 2.68, 0.105, 0.12, a, true)
    }
  }
  const g = k.done()
  const iris = detail('iris', c, n)
  iris.scale.set([1, 0.91, 0.93, 1.03, 1.065][n], [1, 1.1, 0.93, 1.03, 1.065][n], 1)
  iris.position.z = [-0.08, -0.18, -0.025, -0.15, 0.015][n]
  g.add(iris)
  const surface = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, heat: { value: 0 }, hue: { value: new T.Color(c) }, index: { value: n } },
    vertexShader: `varying vec3 p;varying vec3 n;varying vec3 eye;
 void main(){p=position;n=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(p,1.);eye=-v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec3 p,n,eye;uniform float t,heat,index;uniform vec3 hue;
 void main(){
 vec3 q=normalize(p);
 float edge=1.-abs(dot(normalize(n),normalize(eye)));
 float a=atan(q.y,q.x)+t*.57;
 float flow=sin(a*7.+q.z*17.+sin(a*5.-t*3.)*1.7+t*2.);
 float z=length(q.xy);
 vec3 color=mix(hue,vec3(1.,.09,.005),heat*.74);
 float pulse=.5+.5*cos(5.*t);
 float rays=pow(.5+.5*cos(44.*a+flow*2.),6.);
 float glow=.056+pow(edge,2.)*2.+.39*pow(.5+.5*flow,3.)+.32*rays;
 glow+=.013/(.008+abs(z-.64))+.006/(.003+abs(z-.83));
 glow*=smoothstep(.19,.33,z);
 if(index>3.5)glow=pow(edge,1.1)*2.6+.68*(flow+.55)*smoothstep(.74,.99,z);
 if(index<.5)glow+=1.3*exp(-18.*abs(q.x));
 float field=.5+.5*sin(a*(12.+index*4.)+z*18.+sin(z*37.-t*2.3)+3.*flow);
 float laminate=.5+.5*cos(z*112.+sin(7.*a+t)*.91+t*3.);
 float circuit=pow(field,8.)*pow(laminate,3.)*smoothstep(.27,.35,z);
 float arc=exp(-94.*abs(z-.495-.026*sin(5.*a+t*2.)));
 float seam=pow(.5+.5*cos(84.*a),12.)*smoothstep(.6,.85,z);
 float seed=.003/(.0024+dot(q.xy,q.xy));
 if(index>3.5)seed=exp(-80.*abs(z-.279));
 vec3 hot=vec3(1.,.8,.59)*(.75*arc+seed+.23*seam+.35*circuit+.24*pow(edge,6.));
 gl_FragColor=vec4(vec3(.001,.002,.008)+color*(max(.0,glow)*(.54+.17*laminate+pulse*.25+heat*.3)+.89*circuit)+hot,1.);
 #include <colorspace_fragment>
 }`,
  })
  const orb = new T.Mesh(new T.SphereGeometry([0.78, 0.71, 0.62, 0.68, 0.93][n], 48, 28), surface)
  orb.position.z = 2.06
  orb.name = 'reactor'
  g.add(orb)
  if (n === 4) {
    for (let i of [-1, 1]) {
      const ring = new T.Mesh(
        new T.TorusGeometry(3.28, 0.049, 8, 90),
        new T.MeshBasicMaterial({ color: i < 0 ? 0x63fdff : 0xff9e56 }),
      )
      ring.rotation.set(i * 0.85, 0.34, 0)
      ring.position.z = 0.34
      g.add(ring)
    }
  }
  return g
}
export function arch(stage) {
  const k = new Kit(),
    light = [0x3eecff, 0xe25fff, 0xff942f, 0xffdb85, 0x7c80ff][stage],
    N = [32, 12, 16, 8, 24][stage]
  let radius = 16.5
  for (let i = 0; i < N; i++) {
    if ((stage === 2 || stage === 1) && i % 4 === 0) continue
    const a = (tau * i) / N,
      x = Math.cos(a),
      y = Math.sin(a),
      l = (radius * tau) / N
    function slab(col, r, z, w, h, d, em = false) {
      k.box(col, r * x, r * y, z, w, h, d, a, em)
    }
    slab(dark, 17.6, 0, 2.5, l * 1.03, 2.3)
    slab(stage === 3 ? hull : mid, 17, 0.84, 2.6, l * 0.93, 1.12)
    slab(steel, 18, 0.55, 0.43, l * 0.76, 2.08)
    slab(dark, 17.1, 1.44, 0.82, l * 0.82, 0.12)
    slab(steel, 17.2, 1.51, 0.37, l * 0.77, 0.07)
    slab(light, 17.1, 1.56, 0.05, l * 0.24, 0.06, true)
    slab(dark, 16.52, 1.43, 0.17, l * 0.54, 0.14)
    slab(light, 15.62, 0.72, 0.085, l * 0.93, 1.19, true)
    slab(light, 16.14, 1.456, 0.14, l * 0.66, 0.06, true)
    if (i % 4 === 0) {
      slab(dark, 20, 0, 8, 1.8, 4)
      slab(steel, 18, 1.95, 3.6, 1.34, 0.4)
      slab(light, 17, 2.19, 1.21, 0.19, 0.06, true)
    }
  }
  return k.done()
}

// Each chapter has its own modular, non-colliding landscape outside the combat corridor.
export function landscape(s) {
  const k = new Kit(),
    c = [0x61e8ff, 0xd268ff, 0xff6124, 0xffdc88, 0x7388ff][s]
  for (let side of [-1, 1]) {
    if (s === 0) {
      const x = side * 24
      k.box(dark, x, -8, 0, 6, 4, 61)
      for (let i = 0; i < 10; i++) {
        let z = i * 6 - 27
        k.box(mid, x, -6, z, 5.6, 1.2, 5.7)
        k.box(steel, x - side * 2.95, -8, z, 0.44, 3.1, 5.2)
        k.box(c, x - side * 3.21, -7.5, z, 0.09, 0.14, 4.9, 0, true)
        k.box(dark, x, -5.25, z, 4.84, 0.5, 5.43)
        k.box(mid, x + 0.8 * side, -4.93, z, 2, 0.29, 5.05)
        for (let n = 0; n < 5; n++) {
          k.box(steel, x - side * 2, -4.86, z + n - 2, 0.59, 0.4, 0.77)
          k.box(n === 0 ? 0xff8542 : c, x - side * 2, -4.6, z + n - 2, 0.12, 0.13, 0.4, 0, true)
          k.box(dark, x - side * 3.23, -8.52, z + n - 2, 0.36, 0.8, 0.63)
          k.box(n % 2 ? 0xffd07a : steel, x - side * 3.45, -8.54, z + n - 2, 0.1, 0.09, 0.42, 0, true)
        }
        if (i === 4) {
          k.box(dark, x + side * 9, -4, z, 13, 10, 26)
          for (let n = 0; n < 12; n++) {
            k.box(mid, x + side * 7, 1, z - 10 + n * 2, 5, 2 + (n % 4) * 1.2, 1.71)
            k.box(c, x + side * 4.42, 1, z - 10 + n * 2, 0.12, 0.14, 1.38, 0, true)
          }
        }
        if (i === 3 || i === 7) {
          k.box(dark, x, -2, z, 1, 9, 1)
          k.box(mid, x, -2.3, z, 1.64, 5, 1.7)
          k.box(c, x - side * 0.85, -2.3, z, 0.085, 4.56, 0.16, 0, true)
          k.box(c, x, 2.6, z, 0.55, 0.38, 0.55, 0, true)
        }
      }
    } else if (s === 1) {
      for (let j = 0; j < 14; j++) {
        const x = side * (19 + (j % 3) * 4),
          y = Math.sin(1.8 * j) * 17,
          z = -30 + j * 4
        const r = 1.7 + (j % 4) * 0.7
        k.add(
          new T.OctahedronGeometry(r).scale(1, 3.5, 1),
          j % 2 ? 0x693db0 : 0x644389,
          x,
          y,
          z,
          0.18,
          0,
          side * 0.48,
        )
        k.add(
          new T.OctahedronGeometry(0.32).scale(1, 14, 1),
          c,
          x - side * r * 0.92,
          y - r * 0.45,
          z,
          0,
          0,
          side * 0.48,
          true,
        )
      }
    } else if (s === 2) {
      for (let j = 0; j < 14; j++) {
        let z = -30 + j * 4.5,
          x = side * (19 + Math.sin(1.6 * j) * 3),
          h = 13 + Math.cos(j * 2.7) * 7
        for (let i = 0; i < 3; i++) {
          const b = new T.DodecahedronGeometry(1, 1),
            pos = b.attributes.position
          for (let j = 0; j < pos.count; j++) {
            const x = pos.getX(j),
              y = pos.getY(j),
              z = pos.getZ(j)
            const off = 0.23 * Math.cos(8 * y + 5 * x) * Math.cos(z * 6)
            pos.setXYZ(j, x * (1 + off), y + off * 0.3, z * (1 + off))
          }
          b.computeVertexNormals()
          const r = 2.1 + i * 0.68
          k.add(
            b.scale(r, h * (0.34 + i * 0.082), r),
            [0x69322c, 0x472d33, 0x2f2330][i],
            x + (i - 1) * side * 2.84,
            -13 + h * 0.32,
            z + Math.sin(j * 17 + i) * 1.3,
            0.08 + i * 0.16,
            i * 0.95,
            side * Math.cos(j) * 0.23,
          )
          k.add(
            new T.OctahedronGeometry(1).scale(0.11, 1.33 + i * 0.48, 0.14),
            c,
            x - side * 3.51,
            -10 + h * 0.41 - i * 1.6,
            z + 0.82,
            0.18,
            0,
            side * (i % 2 ? 0.41 : -0.46),
            true,
          )
        }
        k.box(c, side * (6 + (j % 4) * 0.91), -11, z, 0.18, 0.1, 4.68, 0, true)
      }
      k.box(0x40211c, side * 8, -11.7, 0, 18, 0.4, 60)
    } else if (s === 3) {
      for (let j = 0; j < 3; j++) {
        let x = side * (19 + 4 * j),
          z = -20 + 20 * j
        k.add(new T.CylinderGeometry(1.42, 2.85, 38, 8), 0x767d8c, x, -6, z)
        k.add(new T.ConeGeometry(3.94, 18, 6).rotateZ(Math.PI), 0x9d8b6a, x, -27, z)
        for (let i = 0; i < 8; i++) {
          let a = (i * tau) / 8
          const u = x + 2.16 * Math.cos(a),
            v = z + 2.16 * Math.sin(a)
          k.add(new T.OctahedronGeometry(1).scale(0.56, 10, 0.64), hull, u, 1, v, 0, a)
          k.add(
            new T.OctahedronGeometry(1).scale(0.17, 16, 0.18),
            0xffdb86,
            x + 2.73 * Math.cos(a),
            -3,
            z + 2.73 * Math.sin(a),
            0,
            a,
            0,
            true,
          )
          k.add(new T.CylinderGeometry(0.22, 0.42, 19, 6), 0xb8985a, u, -12, v)
        }
        for (let i = 0; i < 4; i++) {
          k.add(new T.TorusGeometry(3.55 - i * 0.24, 0.12, 8, 32), 0xc99544, x, -14 + i * 2, z, Math.PI / 2)
          k.add(
            new T.TorusGeometry(3.55 - i * 0.24, 0.04, 6, 32),
            c,
            x,
            -13.74 + i * 2,
            z,
            Math.PI / 2,
            0,
            0,
            true,
          )
        }
        if (j === 1) {
          k.box(mid, side * 14, -15, z, 27, 2, 3)
          k.box(c, side * 14, -13.89, z, 27, 0.11, 1, 0, true)
          for (let i = 0; i < 13; i++) k.box(steel, side * (1 + i * 2), -16, z, 0.22, 2.37, 3.12)
        }
        for (let y of [-8, -5, 5, 9, 12]) {
          k.box(0xb59663, x, y, z, 4.5, 0.78, 4.5)
          k.box(c, x, y + 0.55, z, 4.3, 0.1, 4.3, 0, true)
        }
        k.add(new T.ConeGeometry(2, 12, 4), hull, x, 18, z)
        k.box(c, x - 1.92 * side, 0, z, 0.18, 14, 0.28, 0, true)
      }
    } else {
      for (let j = 0; j < 25; j++) {
        let a = j * 0.127,
          x = side * Math.cos(a),
          y = side * Math.sin(a),
          r = 21 + Math.sin(a * 6) * 3
        let z = j * 2.4 - 30
        k.box(mid, x * r, y * r, z, 9, 0.36, 9, a)
        k.box(c, x * r, y * r, z + 4.6, 8, 0.13, 0.16, a, true)
        k.box(c, x * (r - 4.58), y * (r - 4.58), z, 0.2, 0.24, 8.9, a, true)
      }
    }
  }
  return k.done()
}

export function relay() {
  const k = new Kit()
  k.pipe(dark, 0, 0, -0.26, 0.81, 0.49, 0.7, false, 16)
  k.add(new T.IcosahedronGeometry(0.42, 1), 0xbeffff, 0, 0, 0.27, 0, 0, 0, true)
  for (let d = 0; d < 3; d++)
    k.hoop(d === 1 ? steel : 0x39faff, 0.55 + d * 0.092, 0.028, 0.46 - d * 0.09, d !== 1, 32)
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 + 0.13
    for (let j = 0; j < 4; j++) {
      const t = a + j * 0.31
      k.add(
        new T.TorusGeometry(0.92 - 0.045 * j, 0.154 - j * 0.014, 6, 6, 0.27),
        j % 2 ? mid : steel,
        0,
        0,
        0.03 + j * 0.046,
        0,
        0,
        t,
      )
      k.add(
        new T.TorusGeometry(0.92 - 0.045 * j, 0.029, 5, 6, 0.224),
        0x48ffee,
        0,
        0,
        0.2 + j * 0.036,
        0,
        0,
        t,
        true,
      )
    }
    k.add(
      new T.OctahedronGeometry(1).scale(0.41, 0.19, 0.25),
      steel,
      0.93 * Math.cos(a),
      0.93 * Math.sin(a),
      0.15,
      0,
      0,
      a,
    )
    k.pipe(0x7afbff, 0.93 * Math.cos(a), 0.93 * Math.sin(a), 0.39, 0.044, 0.115, 0.41, true)
  }
  return k.done()
}
export function lifeboat() {
  const k = new Kit()
  k.pipe(steel, 0, 0, 0, 0.34, 0.34, 1.15, false, 16)
  k.pipe(0x61ffb2, 0, 0, 0.58, 0.24, 0.32, 0.08, true)
  k.hoop(0x54ffac, 0.84, 0.03, 0, true)
  for (let i = 0; i < 4; i++) {
    const a = (tau * i) / 4
    k.box(hull, 0.34 * Math.cos(a), 0.34 * Math.sin(a), 0, 0.12, 0.32, 0.76, a)
    k.box(0x5affae, 0.438 * Math.cos(a), 0.438 * Math.sin(a), 0, 0.075, 0.075, 0.6, a, true)
  }
  return k.done()
}
export function freighter() {
  const k = new Kit()
  k.pipe(dark, 0, 0, 0, 0.74, 0.63, 4.6, false, 8)
  for (let j = 0; j < 5; j++) {
    const z = -1.65 + j * 0.72
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      k.box(j === 0 ? 0xffa82e : hull, 0.73 * Math.cos(a), 0.73 * Math.sin(a), z, 0.44, 0.78, 0.618, a)
      k.box(
        j === 0 ? 0xfcb867 : 0x5debbb,
        0.96 * Math.cos(a),
        0.96 * Math.sin(a),
        z,
        0.04,
        0.53,
        0.052,
        a,
        true,
      )
    }
  }
  for (let d of [-1, 1]) {
    k.box(mid, d * 1.24, 0, 0.3, 1.3, 0.22, 2.16)
    k.pipe(dark, d * 1.64, 0, 0, 0.36, 0.25, 3)
    k.pipe(0x66ffcf, d * 1.64, 0, 1.53, 0.28, 0.28, 0.1, true)
    k.box(hull, d * 1.65, 0.31, 0.43, 0.4, 0.055, 1.7)
  }
  k.pipe(0x65ffc1, 0, 0, 2.31, 0.51, 0.58, 0.12, true)
  k.pipe(dark, 0, 0, 2.42, 0.38, 0.31, 0.07)
  k.hoop(0xaaffcc, 0.17, 0.031, 2.5, true)
  return k.done()
}

export function carrier() {
  const k = new Kit()
  k.shell(0x344058, [
    [-52, 0.2, 0, 0.1],
    [-36, 6, 0.3, 3.4],
    [-8, 10, 0, 5.1],
    [25, 10, 0, 5.1],
    [38, 8, 0, 4.8],
    [39, 0.3, 0, 0.4],
  ])
  for (let side of [-1, 1]) {
    k.box(mid, 8 * side, 0.8, 6, 5, 2.8, 59)
    k.box(dark, 9 * side, 0.9, 6, 4, 1.9, 57)
    for (let j = 0; j < 19; j++) {
      const z = j * 3 - 21
      k.box(0x627086, 9.12 * side, 1.65, z, 3.81, 1.2, 2.7)
      k.box(0x36445c, 8.6 * side, -2.65, z, 2.9, 2.95, 2.69)
      k.box(0x52dbfa, 11.03 * side, 1.29, z, 0.14, 0.112, 1.94, 0, true)
      k.box(mid, 8.36 * side, 3.1, z, 3.2, 0.86, 2.55)
      for (let n = 0; n < 4; n++) {
        k.box(
          n === 0 && j % 3 === 1 ? 0xff9841 : 0xdbefff,
          11.054 * side,
          0.73,
          z + (n - 1.5) * 0.6,
          0.08,
          0.13,
          0.43,
          0,
          true,
        )
      }
      if (j % 4 === 1) {
        k.box(steel, 10.52 * side, -1, z, 1.35, 3.2, 0.28)
        k.pipe(dark, 10 * side, -2.84, z, 0.94, 1.2, 5)
        k.pipe(0x449dff, 10 * side, -2.84, z + 2.54, 0.66, 0.89, 0.1, true)
      }
    }
    for (let j = 0; j < 7; j++) {
      k.box(mid, 5.4 * side, 4.3, j * 7 - 15, 4.1, 1.96, 6.6)
      k.box(0x6bd6ef, 7.6 * side, 5.18, j * 7 - 15, 0.11, 0.21, 5.94, 0, true)
    }
    for (let i = 0; i < 3; i++) {
      let x = (i * 2.66 + 1.32) * side
      k.pipe(dark, x, 0, 37.7, 1.44, 1.62, 5)
      k.pipe(0x48ddff, x, 0, 40.27, 1.16, 1.22, 0.22, true)
    }
  }
  k.box(mid, 0, 7, 19, 6, 6, 14)
  k.box(dark, 0, 10, 19, 11, 1.6, 9)
  k.box(0x9ac9fd, 0, 10, 19, 11.1, 0.4, 9.1, 0, true)
  for (let j = 0; j < 6; j++) k.box(mid, 1.6 * (j - 3), 11, 21, 0.37, 3 + (j % 3) * 3, 0.36)
  return k.done()
}

// Landmarks are merged in local coordinates and reused along the far edges of the corridor.
export function landmark(stage) {
  const k = new Kit()
  if (stage === 0) {
    // Docking spindles, truss wheel, radial habitat pods with bands of running lights.
    k.hoop(dark, 10, 0.82, 0)
    k.hoop(steel, 9.4, 0.33, 0.59)
    k.hoop(0x77eaff, 9.68, 0.095, 0.97, true)
    k.hoop(mid, 8, 0.24, 0)
    k.hoop(0xffab54, 8, 0.06, 0.29, true)
    k.pipe(mid, 0, 0, 0, 1.7, 2, 6)
    k.pipe(0xffc471, 0, 0, 3, 0.87, 0.87, 0.22, true)
    for (let j = 0; j < 36; j++) {
      const a = (j * tau) / 36,
        x = Math.cos(a),
        y = Math.sin(a)
      if (j % 6 === 0) k.box(steel, 5 * x, 5 * y, 0, 9, 0.61, 1, a)
      k.box(j % 3 ? mid : hull, 10.8 * x, 10.8 * y, 0, 1.6, 1.49, 2, a)
      k.box(0x75cfff, 10.85 * x, 10.85 * y, 1.05, 0.17, 1.15, 0.12, a, true)
      if (j % 6 === 3) k.box(dark, 12 * x, 12 * y, 0, 2.6, 1.25, 2.2, a)
    }
  } else if (stage === 3) {
    // Floating botanical arcologies.
    k.add(new T.ConeGeometry(6, 18, 12), 0x3a4960, 0, -9, 0, 0, 0, Math.PI)
    for (let i = 0; i < 5; i++) {
      k.add(new T.TorusGeometry(6.6 - i * 0.53, 0.34, 6, 36), 0x947848, 0, -i * 1.54, 0, Math.PI / 2)
      k.add(
        new T.TorusGeometry(6.6 - i * 0.53, 0.09, 5, 36),
        0xffdd85,
        0,
        0.34 - i * 1.54,
        0,
        Math.PI / 2,
        0,
        0,
        true,
      )
    }
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i) * 0.93,
        x = r * Math.sin(a),
        z = r * Math.cos(a),
        h = 4 + (6 - r) * 3.2 + Math.sin(i) * 3
      k.box(i % 2 ? hull : mid, x, h * 0.5, z, 1.05, h, 1.2)
      k.box(0xffd78d, x, h * 0.48, z + 0.65, 0.16, h * 0.92, 0.1, 0, true)
      k.add(new T.ConeGeometry(0.75, 2.13, 4), 0xeac679, x, h + 1, z)
    }
  } else {
    for (const r of [8.6, 11.8, 13]) {
      k.hoop(0x554967, r, 0.19, 0)
      k.hoop(0xffce92, r, 0.05, 0.22, true)
    }
    for (let i = 0; i < 60; i++) {
      const a = (i * tau) / 60,
        c = Math.cos(a),
        s = Math.sin(a),
        large = i % 5 === 0
      k.box(
        large ? 0xffdd93 : 0x8cdafa,
        10.9 * c,
        10.9 * s,
        0.2,
        large ? 1.78 : 0.77,
        large ? 0.26 : 0.09,
        0.2,
        a,
        true,
      )
      if (large) k.box(0x86718a, 13.5 * c, 13.5 * s, 0, 1.38, 1.51, 0.8, a)
    }
    for (const a of [0.5, 2.51]) {
      k.box(0xefbc76, 4.45 * Math.cos(a), 4.45 * Math.sin(a), 0.3, 11.6, 0.29, 0.24, a, true)
    }
    k.hoop(0xcb8fff, 1.66, 0.12, 0.32, true)
  }
  return k.done()
}
