import * as T from 'three'
import { SCREEN_BOMB_GRACE } from './arsenal.js'

// Wingtip lamps in airframe coordinates. Only the two pilot ships get this pass.
// Six flares and all the ions share one instanced quad and one draw per pilot.
const tips = [
  [1.86, 0.08, 1.24],
  [2.54, 0.05, 0.5],
  [2.14, 0.05, -0.55],
  [2.19, 0.05, 0.11],
  [1.89, 0.05, -0.71],
  [1.94, 0.05, 0.59],
  [2.42, 0.05, 2.27],
  [2.16, 0.05, 2.73],
  [2.44, 0.05, 2.03],
]
const quad = new T.PlaneGeometry(2, 2)
const batches = [0, 16, 36, 64].map((count) => {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', quad.attributes.position)
  g.setIndex(quad.index)
  g.instanceCount = 6 + count
  return g
})
const systems = new WeakMap()
const odTint = new T.Color(0xffb444)
const vertexShader = `
uniform float clock, power, family, intake, surge;
uniform vec3 tip;
varying vec2 local;
varying float energy, soft;
void main() {
  float i = float(gl_InstanceID);
  float side = mod(i,2.)*2.-1.;
  vec3 root = tip * vec3(side,1.,1.);
  local = position.xy;
  soft = float(i < 6.);
  vec2 axis = vec2(1.,0.);
  vec2 radius;
  vec3 pos;
  if(i < 6.) {
    // Wingtip, ram inlet and engine throat. Emission stays attached during a roll.
    pos = i < 2. ? root : i < 4. ? vec3(side*.86,.46,.73) : vec3(side*.65,0.,1.84);
    radius = i < 2. ? vec2(.85,.62) : i < 4. ? vec2(1.44,1.05) : vec2(1.36,.83);
    energy = power*(i < 2. ? 1.25 : .83);
  } else {
    // A stable distributed sequence avoids allocating or uploading particles each tick.
    vec3 n = fract(vec3(i)*vec3(.1031,.1030,.0973));
    n += dot(n,n.yzx + 33.33);
    n = fract((n.xxy+n.yzz)*n.zyx);
    float seed = n.x;
    float band = n.y;
    float a = fract(clock*(1.32+.68*n.z+.4*surge)+seed);
    float e = a*(.5+.5*a);
    float h = 6.283185*band;
    vec3 velocity;
    if(intake > .5) {
      // AEGIS folds the field into its forward capacitors while charging.
      vec3 outer = vec3(side*(2.5+seed),cos(h)*1.15+.4,1.+band);
      vec3 capacitor = vec3(side*.64,.39,-1.36);
      pos = mix(outer,capacitor,e);
      velocity = capacitor-outer;
    } else if(family > 1.5) {
      // PHANTOM sheds counter-rotating violet filaments from the wings.
      float angle = h+4.8*a;
      pos = root+vec3(side*(.7*sin(angle)+.4*a),.86*cos(angle),3.*a-.45);
      velocity = vec3(side*(3.36*cos(angle)+.4),-4.128*sin(angle),3.);
    } else {
      vec3 origin = band > .48 ? root : vec3(side*.65,.02,1.76);
      velocity = vec3(side*(.39+seed*.97),sin(h)*1.19,3.14+seed);
      pos = origin + velocity*e;
    }
    // Perspective derivative: sparks point along projected travel, even at screen edges.
    vec4 center = modelViewMatrix*vec4(pos,1.);
    vec3 direction = (modelViewMatrix*vec4(velocity,0.)).xyz;
    vec2 flow = direction.xy + center.xy*(direction.z/max(.01,-center.z));
    axis = normalize(flow + vec2(.0001,0.));
    radius = vec2(.11+.21*e+.16*n.z,.025+.026*seed);
    energy = power*smoothstep(0.,.19,a)*(1.-smoothstep(.52,1.,a))*(.62+.65*n.z);
  }
  vec4 mv = modelViewMatrix*vec4(pos,1.);
  mv.xy += mat2(axis,vec2(-axis.y,axis.x))*(local*radius)*length(modelViewMatrix[0].xyz);
  gl_Position = projectionMatrix*mv;
}`
const fragmentShader = `
uniform vec3 tint;
varying vec2 local;
varying float energy, soft;
void main(){
  float r = dot(local,local);
  float envelope = max(0.,1.-r);
  float hot = exp2(-r*15.);
  float falloff = mix(envelope*envelope, .38*exp2(-5.*r)*envelope,soft);
  vec3 c = mix(tint,vec3(1.),hot*.61);
  gl_FragColor = vec4(c*energy,falloff+hot*mix(.56,.18,soft));
  #include <colorspace_fragment>
}`

function setup(ship, p) {
  const tint = new T.Color([0x50dfff, 0x55ffcd, 0xc675ff][p.type])
  const uniforms = {
    clock: { value: 0 },
    power: { value: 0 },
    surge: { value: 0 },
    intake: { value: 0 },
    family: { value: p.type },
    tint: { value: tint.clone() },
    tip: { value: new T.Vector3(...tips[p.code]) },
  }
  const mesh = new T.Mesh(
    batches[0],
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  mesh.name = 'overcharge'
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  const lights = []
  // ghostShip owns these materials. Never mutate a shared menu or wingman paint.
  ship.traverse((o) => {
    if (o.material?.isMeshBasicMaterial && o.material.vertexColors)
      lights.push([o.material.color, o.material.color.clone()])
  })
  ship.add(mesh)
  const system = { mesh, uniforms, lights, tint, manual: 0, pulse: 0 }
  systems.set(ship, system)
  return system
}

export function energize(ship, p, t, dt, settings) {
  const sys = systems.get(ship) ?? setup(ship, p)
  const { mesh, uniforms: u } = sys
  const manual = p.manual || 0
  if (manual > sys.manual) sys.pulse = p.type === 0 ? SCREEN_BOMB_GRACE : 0.57
  if (manual < sys.manual) sys.pulse = 0
  sys.manual = manual
  const od = Math.min(1, (p.odT || 0) * 4)
  const charging = p.type === 1 && p.charging
  const skill = Math.max(
    charging ? 0.36 + 0.64 * p.charge : 0,
    p.type === 1 && p.lance19 ? 1 : 0,
    p.type === 1 && (p.force === 'detached' || p.force === 'returning') ? 0.62 : 0,
    Math.min(1, (p.cloak || 0) * 4),
    Math.min(1, 2.5 * sys.pulse),
  )
  sys.pulse = Math.max(0, sys.pulse - dt)
  const power = Math.max(od, skill)
  if (!power && !mesh.visible) return
  mesh.visible = power > 0
  const calm = settings.calm
  mesh.geometry = batches[calm ? 0 : settings.quality + 1]
  u.clock.value = t
  u.power.value = power * (calm ? 0.58 : 1.02 + 0.1 * Math.sin(t * 19))
  u.intake.value = charging ? 1 : 0
  u.surge.value = od
  u.tint.value.copy(sys.tint).lerp(odTint, od * 0.82)
  for (const [light, base] of sys.lights) light.copy(base).multiplyScalar(1 + 1.65 * u.power.value)
}
