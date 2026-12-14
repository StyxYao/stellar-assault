import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
export function lighting(renderer) {
  const buf = Uint8Array.from(atob(ASSETS.orbitHDR.split(',')[1]), (x) => x.charCodeAt(0))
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
// Tangent-space normal texture, derivative of a tileable stamped metal height field.
const N = 512,
  bytes = new Uint8Array(N * N * 4)
function height(x, y) {
  x = (x + 512) % 512
  y = (y + 512) % 512
  const u = (x + Math.floor(y / 64) * 32) % 128,
    v = y % 64
  const border = Math.min(u, v, 128 - u, 64 - v)
  const bolt = Math.hypot(Math.min(u, 128 - u) - 8, Math.min(v, 64 - v) - 8)
  return (
    (border < 2 ? -0.95 : border < 4 ? 0.32 : 0) +
    (bolt < 2 ? -0.62 : bolt < 3 ? 0.4 : 0) +
    (u > 48 && u < 81 && v > 19 && v < 45 ? 0.29 * Math.cos(u * 1.18) : 0.04 * Math.sin(x * 16 + y * 6))
  )
}
for (let i = 0; i < N * N; i++) {
  const x = i % N,
    y = i >> 9,
    a = height(x - 1, y) - height(x + 1, y),
    b = height(x, y - 1) - height(x, y + 1),
    r = 127 / Math.hypot(a, b, 1)
  bytes.set([128 + a * r, 128 + b * r, 128 + r, 255], 4 * i)
}
export const normalMap = new T.DataTexture(bytes, N, N)
normalMap.wrapS = normalMap.wrapT = T.RepeatWrapping
normalMap.generateMipmaps = true
normalMap.minFilter = T.LinearMipMapLinearFilter
normalMap.magFilter = T.LinearFilter
normalMap.anisotropy = 4
normalMap.needsUpdate = true
