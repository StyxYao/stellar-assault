import { bytes431 } from './bytes431.js'
// Indexed, milliscale hull from forge/station17.py. Bake into the two
// existing capital batches to share their fracture and echo transforms.
let hull
function decode(uri) {
  const bytes = bytes431(uri.split(',')[1])
  const view = new DataView(bytes.buffer)
  const u16 = (pos) => view.getUint16(pos, true)
  const coordinate = (pos) => view.getInt16(pos, true) / 1000
  const count = u16(4),
    faces = u16(6)
  if (view.getUint32(0) !== 0x53544131 || bytes.length !== 8 + count * 6 + faces * 7)
    throw new Error('Invalid station17 mesh')
  const vertices = []
  let pos = 8
  for (let i = 0; i < count; i++, pos += 6)
    vertices.push([coordinate(pos), coordinate(pos + 2), coordinate(pos + 4)])
  const palette = [0xd6e5e8, 0x516579, 0x151e2e, 0x879bb3, 0xc34a27, 0x842436, 0xff2a12, 0xffab46, 0x9cdeff]
  const result = []
  for (; pos < bytes.length; pos += 7) {
    const m = bytes[pos + 6]
    result.push([
      vertices[u16(pos)],
      vertices[u16(pos + 2)],
      vertices[u16(pos + 4)],
      palette[m],
      m >= 6,
      1.24,
    ])
  }
  return result
}

export function station17(tri) {
  if (typeof ASSETS === 'undefined' || !ASSETS.station17) return
  hull ??= decode(ASSETS.station17)
  for (const face of hull) tri(...face)
}
