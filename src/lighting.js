import { bytes431 } from './bytes431.js'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
export function lighting(renderer) {
  const buf = bytes431(ASSETS.orbitHDR.split(',')[1])
  const { data, width, height, type } = new HDRLoader().parse(buf.buffer)
  const sky = new T.DataTexture(data, width, height, T.RGBAFormat, type)
  sky.mapping = T.EquirectangularReflectionMapping
  sky.colorSpace = T.LinearSRGBColorSpace
  sky.minFilter = sky.magFilter = T.LinearFilter
  sky.flipY = true
  sky.needsUpdate = true
  const gen = new T.PMREMGenerator(renderer),
    env = gen.fromEquirectangular(sky)
  gen.dispose()
  sky.dispose()
  return env.texture
}
// Carbon19 master reduced to one 512² RGXY archive, decoded once for the fleet.
// Geometry tools may run in node with no texture archive.
function surface() {
  if (typeof ASSETS === 'undefined') return [null, null, null]
  const data = atob(ASSETS.armor18.split(',')[1])
  const n = 512
  if (data.length !== n * n * 4) throw Error('Bad armour data')
  const layers = Array.from({ length: 3 }, () => new Uint8Array(n * n * 4))
  const [base, wear, normal] = layers
  for (let p = 0; p < data.length; p += 4) {
    base[p] = base[p + 1] = base[p + 2] = data.charCodeAt(p)
    wear[p + 1] = data.charCodeAt(p + 1)
    const x = (normal[p] = data.charCodeAt(p + 2))
    const y = (normal[p + 1] = data.charCodeAt(p + 3))
    normal[p + 2] = Math.round(
      127.5 + Math.sqrt(Math.max(0, 127.5 ** 2 - (x - 127.5) ** 2 - (y - 127.5) ** 2)),
    )
    base[p + 3] = wear[p + 3] = normal[p + 3] = 255
  }
  return layers.map((pixels) => {
    const tex = new T.DataTexture(pixels, n, n)
    tex.flipY = true
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.generateMipmaps = true
    tex.minFilter = T.LinearMipMapLinearFilter
    tex.magFilter = T.LinearFilter
    tex.anisotropy = 4
    tex.needsUpdate = true
    return tex
  })
}
export const [panels, wear, normalMap] = surface()

// Project by face, never by individual vertex normals. At a bevel a single
// triangle can span three normal axes, which would shear the weave. The Kit
// and capital batches are non-indexed and already carry flat triangle splits.
export function carbonUV(g, density) {
  const xyz = g.attributes.position.array
  const uv = new Float32Array((xyz.length / 3) * 2)
  for (let i = 0, j = 0; i < xyz.length; i += 9) {
    const ax = xyz[i + 3] - xyz[i],
      ay = xyz[i + 4] - xyz[i + 1],
      az = xyz[i + 5] - xyz[i + 2]
    const bx = xyz[i + 6] - xyz[i],
      by = xyz[i + 7] - xyz[i + 1],
      bz = xyz[i + 8] - xyz[i + 2]
    const x = Math.abs(ay * bz - az * by)
    const y = Math.abs(az * bx - ax * bz)
    const z = Math.abs(ax * by - ay * bx)
    const u = x >= y && x >= z ? 2 : 0
    const v = u === 0 && y > z ? 2 : 1
    for (let k = i; k < i + 9; k += 3) {
      uv[j++] = xyz[k + u] * density
      uv[j++] = xyz[k + v] * density
    }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
}
