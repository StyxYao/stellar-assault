import { bytes431 } from './bytes431.js'
import * as T from 'three'
import { voices } from './chorus29.js'
import { tell } from './encounters.js'
import { adjust, releaseOrigin } from './rosette.js'

const inks = [0xff4632, 0xcd65ff, 0xff8e21, 0xffdf66, 0x46eaff].map((c) => new T.Color(c))
const freed = new T.Color(0x5efff3)
const pose = new T.Object3D(),
  origin = new T.Vector3(),
  offset = new T.Vector3()
const color = new T.Color()
const tau = Math.PI * 2
let batch

function assemble() {
  const raw = new Int16Array(
    bytes431(ASSETS.lock28.split(',')[1]).buffer,
  )
  const xyz = [],
    slots = []
  for (let j = 0; j < raw.length; j += 4) {
    xyz.push(raw[j] / 8192, raw[j + 1] / 8192, raw[j + 2] / 8192)
    slots.push(raw[j + 3])
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('alloy', new T.Float32BufferAttribute(slots, 1))
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `attribute float alloy;
      varying vec3 v,ink; varying float layer;
      void main(){
        layer=alloy;ink=instanceColor;
        v=(modelViewMatrix*instanceMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*vec4(v,1.);
      }`,
    fragmentShader: `varying vec3 v,ink; varying float layer;
      void main(){
        vec3 n=normalize(cross(dFdx(v),dFdy(v)));
        vec3 e=normalize(v), r=reflect(e,n);
        float stripe=dot(r,vec3(-.33,.78,.524));
        float shine=.029/(.018+abs(stripe-.49))+.24*pow(abs(sin(10.*stripe)),9.);
        vec3 base=layer<.5?vec3(.022,.035,.061):layer<1.5?vec3(.39,.54,.69):vec3(.82,.41,.11);
        vec3 c=base*(.22+shine)+ink*(.055+.53*pow(max(0.,1.-abs(dot(n,e))),2.));
        if(layer>2.5)c=ink*1.78+.116;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.InstancedMesh(geo, mat, 30)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  return mesh
}

// Use the same camera-facing plane for the six sectors, the crystal and its
// ejected pilot. There is only one draw even if all five seals break together.
export function seals(game, camera, entity, calm) {
  const b = game.boss
  if (!b?.fractal || b.crystal || game.phase !== 'run') return
  if (!b.guard && !game.allies.some((a) => a.age < 0.84 && a.origin28)) return
  const mesh = entity('escapement', () => (batch ??= assemble()))
  const next = voices(game,b),
    charge = tell(b)
  let n = 0
  function place(a, broken) {
    const i = a.echo,
      age = broken ? a.age : 0
    const f = 1 + 0.023 * (broken ? a.fromZ : a.z)
    const wind = !broken && next.includes(i) ? charge : 0
    const distress = broken ? 1 : 1 - a.hp / a.max
    const kick = calm ? 0 : broken ? age : 0
    const time = broken ? a.origin28.t : a.t
    const spin = time * (i % 2 ? -0.43 : 0.36) * (calm ? 0.12 : 1)
    if (broken) releaseOrigin(origin, a, camera)
    else adjust(origin.set(a.x * f, a.y * f, -a.z), i)
    for (let j = 0; j < 6; j++) {
      const hand = j % 2 ? 1 : -1
      const theta = (tau * j) / 6 + spin
      const open =
        0.094 * distress + wind * (0.13 + 0.09 * hand) + kick * (0.86 + 0.35 * Math.sin(j * 15 + i))
      offset.set(
        open * Math.cos(theta),
        open * Math.sin(theta),
        0.16 + 0.22 * hand * wind + kick * Math.cos(j * 4) * 1.3,
      )
      pose.position.copy(origin).add(offset.multiplyScalar(f).applyQuaternion(camera.quaternion))
      pose.rotation.set(
        kick * hand * 3.5,
        hand * (0.06 + 0.23 * wind) + kick * 2.2,
        theta + hand * kick * 0.8,
        'ZYX',
      )
      pose.quaternion.premultiply(camera.quaternion)
      pose.scale.setScalar(f * 0.95 * (1 - T.MathUtils.smoothstep(age, 0.16, 0.84)))
      pose.updateMatrix()
      mesh.setMatrixAt(n, pose.matrix)
      color.copy(broken ? freed : inks[i])
      if (!broken && !calm && a.flash > 0.02) color.lerp(freed, 0.6)
      color.multiplyScalar(0.57 + wind * 1.21 + (j === Math.floor(time * (calm ? 1 : 6)) % 6 ? 0.68 : 0))
      mesh.setColorAt(n++, color)
    }
  }
  for (const a of game.actors) if (a.echo !== undefined && a.hp > 0) place(a, false)
  for (const a of game.allies) if (a.age < 0.84 && a.origin28) place(a, true)
  mesh.count = n
  mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
}
