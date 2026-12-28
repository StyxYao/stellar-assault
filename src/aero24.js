import * as T from 'three'
import { carbonUV } from './lighting.js'

// Baked VECTOR has indexed, packed normals. Other variants are triangle soups.
// Append to the two body buffers without changing the archive's normals, the
// aft foil pivots or the material slots used by time echoes.
function append(mesh, positions, colors) {
  const base = mesh.geometry
  const count = base.attributes.position.count
  const patch = new T.BufferGeometry()
  patch.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  patch.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  patch.computeVertexNormals()
  if (base.attributes.uv) carbonUV(patch, 0.925)
  for (const [key, attr] of Object.entries(base.attributes)) {
    const src = patch.attributes[key].array
    const data = new attr.array.constructor(attr.array.length + src.length)
    data.set(attr.array)
    if (attr.normalized) {
      // Only the VE18 normal stream is normalized signed byte data.
      for (let i = 0; i < src.length; i++) data[attr.array.length + i] = Math.round(127 * src[i])
    } else data.set(src, attr.array.length)
    base.setAttribute(key, new T.BufferAttribute(data, attr.itemSize, attr.normalized))
  }
  if (base.index) {
    const data = new Uint16Array(base.index.count + positions.length / 3)
    data.set(base.index.array)
    for (let i = base.index.count; i < data.length; i++) data[i] = count + i - base.index.count
    base.setIndex(new T.BufferAttribute(data, 1))
  }
  base.boundingSphere = null
  base.boundingBox = null
  base.userData.intakeTriangles = positions.length / 9
}

// Each intake has a raised channel, a replaceable ceramic outer cheek, a
// contrasting lip and numbered slats. Its cross section changes along Z.
export function intakes(model, code, body, accent, light) {
  const f = Math.floor(code / 3),
    variant = code % 3
  const ceramic = 0xe3edf6,
    graphite = 0x111925,
    steel = 0x7389a2,
    copper = 0xef843b
  const pos = [[], []],
    color = [[], []]
  const c = new T.Color()
  function quad(a, b, d, e, paint, lit = false) {
    const n = +lit
    c.set(paint)
    if (lit) c.multiplyScalar(1.6)
    pos[n].push(...a, ...b, ...d, ...a, ...d, ...e)
    for (let j = 0; j < 6; j++) color[n].push(c.r, c.g, c.b)
  }
  for (const side of [-1, 1]) {
    // z, centre, shoulder height, half-width
    const profile = [
      [
        [-1.44, 0.244, 0.209, 0.018],
        [-0.86, 0.366, 0.32, 0.113],
        [-0.34, 0.445, 0.392, 0.145],
        [0.16, 0.47, 0.377, 0.119],
        [0.89, 0.388, 0.279, 0.022],
      ],
      [
        [-1.66, 0.318, 0.197, 0.047],
        [-1.23, 0.407, 0.34, 0.14],
        [-0.77, 0.461, 0.405, 0.18],
        [0.04, 0.487, 0.411, 0.161],
        [0.73, 0.4, 0.281, 0.069],
      ],
      [
        [-1.49, 0.285, 0.25, 0.014],
        [-0.76, 0.36, 0.371, 0.082],
        [-0.15, 0.41, 0.443, 0.11],
        [0.22, 0.415, 0.464, 0.1],
        [1.26, 0.371, 0.536, 0.009],
      ],
    ][f]
    const points = [
      [-1, -0.118],
      [-0.98, -0.031],
      [-0.79, 0.013],
      [-0.5, 0.021],
      [-0.32, -0.02],
      [0.49, -0.02],
      [0.6, 0.008],
      [0.82, 0.01],
      [1, -0.04],
      [0.84, -0.125],
    ]
    const axis = ([z, x, y, w], u, v) => [side * (x + u * w), y + v, z]
    const sections = profile.map((s) => points.map(([u, v]) => axis(s, u, v)))
    const paint = [graphite, steel, ceramic, graphite, graphite, steel, accent, body, steel, graphite]
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1],
        b = sections[i]
      for (let j = 0; j < a.length; j++) {
        const k = (j + 1) % a.length
        quad(a[j], a[k], b[k], b[j], paint[j])
      }
    }
    for (const i of [0, 4]) {
      const p = sections[i]
      // Respect the recessed slot at the centre of this concave section.
      const contour = points.map(([u, v]) => new T.Vector2(u, v))
      for (const [a, b, d] of T.ShapeUtils.triangulateShape(contour, [])) {
        pos[0].push(...p[a], ...p[b], ...p[d])
        c.set(graphite)
        for (let k = 0; k < 3; k++) color[0].push(c.r, c.g, c.b)
      }
    }
    for (let i = 1; i < 3; i++) {
      const begin = profile[i],
        end = profile[i + 1]
      const p = (t, u, v) =>
        axis(
          begin.map((x, j) => x + t * (end[j] - x)),
          u,
          v,
        )
      quad(
        p(0.01, -0.26, -0.015),
        p(0.01, 0.45, -0.015),
        p(0.99, 0.45, -0.015),
        p(0.99, -0.26, -0.015),
        light,
        true,
      )
      const n = i === 1 ? 3 : 6
      for (let j = 0; j < n; j++) {
        const t = (j + 0.08) / n,
          b = (j + 0.86) / n
        const slat = (u, v, h) => p(u + 0.04 * v, v, h)
        quad(
          slat(t, -0.37, 0.001),
          slat(t, 0.52, 0.001),
          slat(b, 0.52, 0.015),
          slat(b, -0.37, 0.015),
          j === 0 ? copper : steel,
        )
        quad(
          slat(b, -0.37, 0.015),
          slat(b, 0.52, 0.015),
          slat(b, 0.52, -0.019),
          slat(b, -0.37, -0.019),
          graphite,
        )
      }
      if (i === 2)
        for (let j = 0; j <= variant; j++) {
          const t = 0.16 + j * 0.143
          quad(
            p(t, -0.8, 0.018),
            p(t + 0.08, -0.8, 0.018),
            p(t + 0.16, -0.52, 0.026),
            p(t + 0.08, -0.52, 0.026),
            accent,
          )
        }
    }
    if (f === 2) {
      // The Phantom's trailing edges taper to a single illuminated quill.
      const p = (k, u, v) => axis(profile[k], u, v)
      quad(p(3, -0.38, 0.008), p(3, 0.52, 0.008), p(4, 0.51, 0.008), p(4, -0.34, 0.008), light, true)
    }
  }
  for (let i = 0; i < 2; i++) append(model.children[i], pos[i], color[i])
  return model
}
