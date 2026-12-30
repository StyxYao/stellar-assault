import { bytes431 } from './bytes431.js'
import * as T from 'three'

// Left and right use a common sector mesh in linear metres / 5, with +Z aft.
// A single metal material and one light material per engine family. No GPU
// resources are attached to a particular selection of the hangar carousel.
const alloy = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.31,
  metalness: 0.77,
  envMapIntensity: 1.3,
})
const hot = [0x42eaff, 0xffbd4e, 0xe486ff].map(
  (rgb) =>
    new T.MeshBasicMaterial({
      color: new T.Color(rgb).multiplyScalar(2.7),
      vertexColors: true,
    }),
)
const liveries = [0x0966ec, 0xff7e19, 0xe03282, 0xffa321, 0x257d9e, 0xeae9e0, 0x8b43d1, 0xdf2045, 0xf440eb]
const paint = [0x162132, 0x90a0b7, 0xd8e7f5, 0x455975, 0x704836, 0xf09239, null, 0xe1fcff, 0x557b9e]
let levels

function decode(uri) {
  const bytes = bytes431(uri.split(',')[1])
  const v = new DataView(bytes.buffer)
  if (v.getUint32(0) !== 0x4e5a3236) throw Error('Unexpected nozzle format')
  let p = 4
  function part() {
    const n = v.getUint16(p, true),
      size = v.getUint16(p + 2, true)
    if (!n || n * 6 > 65535 || !size || size % 3) throw Error('Invalid nozzle section')
    p += 4
    const pos = new Float32Array(n * 18),
      nor = new Int8Array(n * 18),
      ink = new Uint8Array(n * 6),
      idx = new Uint16Array(size * 6)
    for (let sector = 0; sector < 6; sector++) {
      const a = (sector * Math.PI) / 3,
        c = Math.cos(a),
        s = Math.sin(a)
      for (let j = 0; j < n; j++) {
        const base = p + j * 10,
          id = sector * n + j,
          k = 3 * id
        const x = v.getInt16(base, true),
          y = v.getInt16(base + 2, true),
          nx = v.getInt8(base + 6),
          ny = v.getInt8(base + 7)
        pos[k] = (x * c - y * s) / 30000
        pos[k + 1] = (x * s + y * c) / 30000
        pos[k + 2] = v.getInt16(base + 4, true) / 30000
        nor[k] = T.MathUtils.clamp(Math.round(nx * c - ny * s), -127, 127)
        nor[k + 1] = T.MathUtils.clamp(Math.round(nx * s + ny * c), -127, 127)
        nor[k + 2] = v.getInt8(base + 8)
        ink[id] = v.getUint8(base + 9)
        if (ink[id] >= paint.length) throw Error('Invalid nozzle palette')
      }
      for (let j = 0; j < size; j++) {
        const element = v.getUint16(p + n * 10 + j * 2, true)
        if (element >= n) throw Error('Invalid nozzle index')
        idx[sector * size + j] = element + sector * n
      }
    }
    p += n * 10 + size * 2
    const position = new T.BufferAttribute(pos, 3),
      normal = new T.BufferAttribute(nor, 3, true),
      index = new T.BufferAttribute(idx, 1),
      skins = new Map()
    const hasPaint = ink.includes(6)
    return (code) => {
      const key = hasPaint ? code : 0
      if (skins.has(key)) return skins.get(key)
      const palette = paint.map((rgb) => new T.Color(rgb ?? liveries[key]))
      const colors = new Uint8Array(pos.length)
      for (let j = 0; j < ink.length; j++) {
        const c = palette[ink[j]]
        colors[j * 3] = Math.round(c.r * 255)
        colors[j * 3 + 1] = Math.round(c.g * 255)
        colors[j * 3 + 2] = Math.round(c.b * 255)
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', position)
      g.setAttribute('normal', normal)
      g.setAttribute('color', new T.BufferAttribute(colors, 3, true))
      g.setIndex(index)
      g.computeBoundingSphere()
      skins.set(key, g)
      return g
    }
  }
  const lod = Array.from({ length: 2 }, () => Array.from({ length: 3 }, part))
  if (p !== bytes.length) throw Error('Trailing nozzle data')
  return lod
}

export function fitNozzles26(hero, code) {
  const roots = hero.children.filter((o) => o.name === 'exhaust')
  if (roots.length !== 2 || typeof ASSETS === 'undefined' || !ASSETS.nozzle26) return () => {}
  const old = hero.getObjectByName('nozzles')
  const units = roots.map((root) => {
    const body = new T.Group()
    body.position.copy(root.position)
    body.name = 'engine26'
    body.visible = false
    hero.add(body)
    return { body, sign: Math.sign(root.position.x) }
  })
  let current = -1
  return (t, calm, quality) => {
    const q = quality >= 2 ? 2 : quality >= 1 ? 1 : 0
    if (q !== current) {
      current = q
      if (old) old.visible = !q
      if (q) levels ??= decode(ASSETS.nozzle26)
      for (const unit of units) {
        unit.body.visible = !!q
        if (!q) continue
        const tier = levels[q - 1]
        if (!unit.iris) {
          unit.jacket = new T.Mesh(tier[0](code), alloy)
          unit.iris = new T.Mesh(tier[1](code), alloy)
          unit.light = new T.Mesh(tier[2](code), hot[Math.floor(code / 3)])
          unit.body.add(unit.jacket, unit.iris, unit.light)
        } else {
          unit.jacket.geometry = tier[0](code)
          unit.iris.geometry = tier[1](code)
          unit.light.geometry = tier[2](code)
        }
      }
    }
    if (!q) return
    for (const { sign, iris, light } of units) {
      // Slow mechanical stops independent of the very fast plasma oscillator.
      // The hot engravings ride in the machined slots when the iris opens.
      const travel = calm ? 0 : Math.sin(t * (2.3 + 0.15 * (code % 3)) + 0.23 * sign)
      const aperture = 1 + 0.031 * travel
      iris.scale.set(aperture, aperture, 1)
      iris.position.z = 0.009 * travel
      iris.rotation.z = sign * 0.035 * travel
      light.scale.copy(iris.scale)
      light.position.z = iris.position.z
      light.rotation.z = iris.rotation.z
    }
  }
}
