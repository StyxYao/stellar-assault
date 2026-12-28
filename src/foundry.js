import { Plating } from './coating23.js'
import * as T from 'three'
import { panels, wear, normalMap } from './lighting.js'

// Shared render buffers for Blender's evaluated meshes. Keep the flat material
// boundary splits and weighted bevel normals, even where positions coincide.
const archive = new Map(),
  lights = new Map()
const steel = new Plating({
  map: panels,
  roughnessMap: wear,
  normalMap,
  normalScale: new T.Vector2(0.54, 0.54),
  vertexColors: true,
  roughness: 0.435,
  metalness: 0.68,
})
const crystalGlass = new T.MeshPhysicalMaterial({
  metalness: 0.51,
  clearcoat: 1,
  roughness: 0.143,
  color: 0x4c2789,
  emissive: 0x440685,
})
crystalGlass.onBeforeCompile = (prog) => {
  prog.vertexShader =
    'varying vec3 localPoint;\n' +
    prog.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalPoint=position;')
  prog.fragmentShader =
    'varying vec3 localPoint;\n' +
    prog.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float stripe=exp(-39.*abs(localPoint.x));
    float frame=1.-smoothstep(.0,.054,abs(fract(localPoint.y*2.33+.23*abs(localPoint.x))-.5));
    outgoingLight=mix(outgoingLight+vec3(.67,.27,1.43)*stripe,vec3(.03,.018,.058),frame);
    #include <opaque_fragment>
  `,
    )
}
function open() {
  const data = atob(ASSETS.foundry.split(',')[1])
  const bytes = new Uint8Array(data.length)
  for (let k = 0; k < data.length; k++) bytes[k] = data.charCodeAt(k)
  const file = new DataView(bytes.buffer)
  const palette = [0x243345, 0x61768a, 0xc5d3da, 0xad7742, 0x41546b, 0xffffff, 0xffffff].map((h) =>
    new T.Color(h).toArray(),
  )
  let offset = 0
  for (const name of ['iris', 'engine', 'pauldron', 'mantle', 'helm', 'canopy', 'maw', 'diadem']) {
    const count = file.getUint32(offset, true),
      indices = file.getUint32(offset + 4, true)
    offset += 8
    const pos = new Float32Array(3 * count),
      normal = new Int8Array(3 * count),
      color = new Uint8Array(3 * count)
    const material = new Uint8Array(count)
    for (let k = 0; k < count; k++, offset += 10) {
      const m = (material[k] = file.getUint8(offset + 9))
      for (let j = 0; j < 3; j++) {
        pos[3 * k + j] = file.getInt16(offset + j * 2, true) / 12000
        normal[3 * k + j] = file.getInt8(offset + 6 + j)
        color[3 * k + j] = Math.round(palette[m][j] * 255)
      }
    }
    const groups = [[], []]
    for (let k = 0; k < indices; k++, offset += 2) {
      const i = file.getUint16(offset, true)
      groups[+(material[i] >= 5)].push(i)
    }
    const uv = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      uv[i * 2] = (pos[3 * i] + 0.37 * pos[3 * i + 2]) * 0.57
      uv[i * 2 + 1] = (pos[3 * i + 1] + 0.25 * pos[3 * i + 2]) * 0.57
    }
    const attrs = {
      uv: new T.BufferAttribute(uv, 2),
      position: new T.BufferAttribute(pos, 3),
      normal: new T.BufferAttribute(normal, 3, true),
      color: new T.BufferAttribute(color, 3, true),
    }
    archive.set(
      name,
      groups.map((index) => {
        const geo = new T.BufferGeometry()
        for (const [key, a] of Object.entries(attrs)) geo.setAttribute(key, a)
        geo.setIndex(index)
        return geo
      }),
    )
  }
  if (offset !== bytes.length) throw Error('Invalid foundry payload')
}
// Every station uses the same outer bevel. Only instance transforms belong
// to the current encounter and are released when the hull leaves play.
let farBevel
function sharedBevel() {
  if (farBevel) return farBevel
  const geometry = new T.TorusGeometry(1.48, 0.226, 5, 5, 0.334)
  geometry.translate(0, 0, 1.8)
  const bevel = new T.Color(0x6b7d95)
  const colors = new Float32Array(3 * geometry.attributes.position.count)
  for (let i = 0; i < colors.length; i += 3) bevel.toArray(colors, i)
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  farBevel = geometry
  return geometry
}

export function detail(name, tint, stage = 0) {
  if (!archive.size) open()
  if (!lights.has(tint))
    lights.set(tint, new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(1.5) }))
  const part = new T.Group()
  part.name = 'forge-' + name
  archive.get(name).forEach((geo, j) => {
    const mat = j ? (name === 'canopy' ? crystalGlass : lights.get(tint)) : steel
    const o = name === 'iris' ? new T.InstancedMesh(geo, mat, 16) : new T.Mesh(geo, mat)
    if (o.isInstancedMesh) {
      const transform = new T.Matrix4()
      let n = 0
      for (let k = 0; k < 16; k++) {
        if ((stage === 1 && k % 2 === 1) || (stage === 3 && k % 4 === 0)) continue
        transform.makeRotationZ((k * Math.PI) / 8)
        if (stage === 2) transform.setPosition(0, 0, k % 2 ? -0.21 : 0)
        o.setMatrixAt(n++, transform)
      }
      o.count = n
      o.computeBoundingSphere()
    }
    o.layers.set(1)
    part.add(o)
  })
  if (name === 'iris' || name === 'pauldron') {
    // These detail meshes sit above an existing functional eye and guns. Keep
    // the same rim at long range using a single instanced bevel profile.
    const lod = new T.LOD(),
      far = new T.Group()
    if (name === 'iris') {
      const geometry = sharedBevel()
      const ring = new T.InstancedMesh(geometry, steel, 16)
      const transform = new T.Matrix4()
      for (let i = 0; i < 16; i++) ring.setMatrixAt(i, transform.makeRotationZ((i * Math.PI) / 8))
      ring.layers.set(1)
      far.add(ring)
    }
    far.visible = false
    return lod.addLevel(part, 0).addLevel(far, 44, 0.09)
  }
  return part
}
export function articulate(hull, stage) {
  if (stage === 0) {
    const ring = detail('iris', 0xff3d18, 0)
    ring.position.set(0, -0.13, 1.71)
    ring.scale.set(0.49, 0.91, 0.36)
    hull.add(ring)
  } else if (stage < 4) {
    const part = detail(
      ['helm', 'canopy', 'maw', 'diadem'][stage],
      [0xff183e, 0xae39ff, 0xff5c09, 0xffd258][stage],
    )
    part.position.set(0, [2.16, -0.73, -0.37, 1.17][stage], [1.73, 2.79, 2.75, 1.33][stage])
    part.scale.setScalar([1.14, 1.31, 1.43, 0.67][stage])
    if (stage === 1) part.rotation.x = -0.69
    for (const m of part.children) m.layers.enable(0)
    hull.add(part)
  }
  const anchor = stage === 0 ? [3.28, 1.06, 1.32, 0.4, 0xff3f18] : null
  if (!anchor) return
  const [x, y, z, r, tint] = anchor
  for (let i = 0; i < 2; i++) {
    const mount = hull.children.find((o) => o.userData.joint === i + (stage === 3 ? 3 : 1))
    const plate = detail('pauldron', tint)
    plate.position.set(i ? -x : x, y + (i ? 0.46 : -0.46), z)
    plate.scale.setScalar(r)
    mount.add(plate)
  }
}
