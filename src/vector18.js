import { bytes431 } from './bytes431.js'
import * as T from 'three'

// The same Z-up, five metres per flight unit convention is used by our FBX export.
// The baker changes basis once and splits emissive, glazed and painted sections.
export function buildVector(uri, metal, emission, canopy) {
  const bytes = bytes431(uri.split(',')[1])
  const view = new DataView(bytes.buffer)
  if (view.getUint32(0) !== 0x56453138) throw Error('Unexpected VECTOR mesh')
  let p = 8
  const tint = Array.from({ length: bytes[4] }, () => {
    const t = new T.Color(view.getUint32(p, true))
    p += 4
    return t
  })
  const root = new T.Group()
  root.name = 'Vector18'
  const joints = [root]
  for (let side of [1, -1]) {
    const joint = new T.Group()
    joint.name = 'foil'
    joint.position.set(1.24 * side, 0, 0.89)
    joints.push(joint)
  }
  for (let part = 0; part < bytes[5]; part++) {
    const parent = joints[bytes[p]],
      mat = [metal, emission, canopy][bytes[p + 1]]
    const count = view.getUint16(p + 2, true),
      elements = view.getUint32(p + 4, true)
    if (!mat || !parent || elements % 3 || !count) throw Error('Invalid VECTOR section')
    p += 8
    const pos = new Float32Array(3 * count),
      uv = new Float32Array(2 * count)
    const norm = new Int8Array(3 * count),
      colors = new Float32Array(3 * count)
    for (let i = 0; i < count; i++, p += 14) {
      for (let q = 0; q < 3; q++) {
        pos[i * 3 + q] = view.getInt16(p + q * 2, true) / 5000 - parent.position.getComponent(q)
        norm[i * 3 + q] = view.getInt8(p + 6 + q)
      }
      tint[bytes[p + 9]].toArray(colors, i * 3)
      uv[2 * i] = view.getInt16(p + 10, true) / 4096
      uv[2 * i + 1] = view.getInt16(p + 12, true) / 4096
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.setAttribute('normal', new T.BufferAttribute(norm, 3, true))
    const index = new Uint16Array(elements)
    for (let i = 0; i < elements; i++, p += 2) {
      index[i] = view.getUint16(p, true)
      if (index[i] >= count) throw Error('Invalid VECTOR vertex')
    }
    g.setIndex(new T.BufferAttribute(index, 1))
    g.computeBoundingSphere()
    parent.add(new T.Mesh(g, mat))
  }
  if (p !== bytes.length) throw Error('Unexpected VECTOR trailer')
  root.add(...joints.slice(1))
  return root
}
