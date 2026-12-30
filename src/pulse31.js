import { bytes431 } from './bytes431.js'
// Dorsal gyroscope. Fixed case, eight rotor blades and field emitters use
// the same indexed material palette as the Meridian and Strata assets.
import * as T from 'three'
import { unpack } from './meridian22.js'

const systems = new WeakMap()
const white = new T.Color(0xf5faff)
let shared
export function gyroGeometry31(bytes) {
  const [geometry] = unpack(bytes, true)
  const slot = geometry.getAttribute('slot30')
  const colors = geometry.getAttribute('color')
  for (let i = 0; i < slot.count; i++) {
    if ([4, 5].includes(slot.getX(i))) colors.setXYZ(i, 0.048, 0.094, 0.14)
  }
  geometry.computeBoundingSphere()
  return geometry
}
function install(ship, code) {
  if (!shared)
    shared = gyroGeometry31(bytes431(ASSETS.pulse31.split(',')[1]))
  const surface = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.76,
    roughness: 0.26,
    envMapIntensity: 1.48,
  })
  const angle = { value: 0 },
    charge = { value: new T.Color() }
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.spin31 = angle
    shader.uniforms.cell31 = charge
    shader.vertexShader =
      'attribute float slot30; uniform float spin31; varying float arc31;\n' +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        bool moves31 = slot30==1. || slot30==5.;
        float a31=moves31 ? spin31 : 0.;
        mat2 turn31=mat2(cos(a31),sin(a31),-sin(a31),cos(a31));
        objectNormal.xz=turn31*objectNormal.xz;`,
        )
        .replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        transformed.xz=turn31*transformed.xz;
        arc31=slot30==4. ? (length(position.xz)<1.?1.6:.45) : slot30==5. ? .85 : 0.;`,
        )
    shader.fragmentShader =
      'uniform vec3 cell31; varying float arc31;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=cell31*arc31;`,
      )
  }
  surface.customProgramCacheKey = () => 'Pulse31'
  const body = new T.Mesh(shared, surface)
  body.name = 'gyro31'
  body.position.set(0, code === 0 ? 0.304 : 0.346, 0.82)
  body.rotation.x = code === 0 ? 0.218 : 0.04
  body.scale.setScalar(0.078)
  const tint = new T.Color([0x21daff, 0xffb331, 0xcc67ff][Math.floor(code / 3)])
  ship.add(body)
  const sys = { body, charge, angle, tint }
  systems.set(ship, sys)
  return sys
}
export function pulse31(ship, code, p, t, settings, cue) {
  let sys = systems.get(ship)
  if (!settings.quality || typeof ASSETS === 'undefined' || !ASSETS.pulse31) {
    if (sys) sys.body.visible = false
    return
  }
  sys ??= install(ship, code)
  const { body, charge, angle, tint } = sys
  body.visible = true
  const calm = settings.calm,
    boost = Math.min(1, (p?.riposte || 0) * 4)
  const tail = Math.min(1, (p?.perfect || 0) / 0.52)
  // Two complete turns, so the last promoted frame rejoins the original phase.
  angle.value = calm ? 0 : t * (0.42 + 0.09 * (code % 3)) - 4 * Math.PI * tail * tail
  charge.value.copy(tint)
  if (cue) charge.value.lerp(white, cue.now ? 0.94 : 0.71)
  if (tail > 0) charge.value.lerp(white, tail * (2 - tail))
  const energy = cue ? 3.2 : boost ? 0.85 + boost * 1.6 + tail * 1.3 : 0.85 + 0.2 * (calm ? 0 : Math.sin(t * 3))
  charge.value.multiplyScalar(energy * (calm ? 0.6 : 1))
}
export function emitter31(ship, point) {
  const mesh = systems.get(ship)?.body
  if (!mesh?.visible) return false
  point.set(0, 0.71, 0).applyMatrix4(mesh.matrixWorld)
  return true
}
