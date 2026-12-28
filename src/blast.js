// VECTOR. The simulation clears fire instantly. Only light and cinders travel after the hit.
import * as T from 'three'

const tau = Math.PI * 2
const additive = {
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
  blending: T.AdditiveBlending,
}

// Three nested pressure fronts, sharing one annular strip. Rotational coordinates keep
// the rolling turbulence continuous even where the ring meets itself.
function fronts() {
  const n = 192
  const geo = new T.InstancedBufferGeometry()
  const coords = new Float32Array((n + 1) * 2 * 3),
    indices = []
  for (let i = 0; i <= n; i++) {
    const a = (tau * i) / n
    for (let j = 0; j < 2; j++) coords.set([Math.cos(a), Math.sin(a), j], (2 * i + j) * 3)
    if (i < n) {
      const j = i * 2
      indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2)
    }
  }
  geo.setAttribute('position', new T.BufferAttribute(coords, 3))
  geo.setAttribute('layer', new T.InstancedBufferAttribute(new Float32Array([0, 1, 2]), 1))
  geo.setIndex(indices)
  return geo
}
const waveVertex = `
uniform float age,quiet,power;
attribute float layer;
varying vec2 ray;
varying vec3 params;
void main(){
 float t=max(0.,age-.043-layer*.074);
 float a=layer==0. ? -.27 : layer==1. ? .67 : -.87;
 float life=smoothstep(0.,.068,t)*(1.-smoothstep(.17,.82,t));
 float spread=1.-exp(-3.45*t);
 float z=t*(26.+layer*17.);
 float r=.86+(32.-layer*4.5)*spread;
 if(quiet>.5){
   r=2.8; z=1.; a=-.48; t=0.;
   life=smoothstep(0.,.12,age)*(1.-smoothstep(.24,.68,age));
 }
 vec2 d=position.xy;
 float s=sin(a),c=cos(a);
 float u=position.z;
 float rad=r*mix(.58,1.063,u);
 float bend=sin(d.y*7.4+d.x*9.+t*6.)+.48*sin(d.x*27.-d.y*19.);
 vec3 p=vec3(d.x,d.y*c,d.y*s+.027*bend)*rad;
 p.z-=z+1.1+1.5*(1.-u);
 p.x+=layer==1.?p.y*.18:0.;
 ray=d;
 params=vec3(u,layer,life*power*(1.-layer*.192));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const noise = `float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);
}
float cloud(vec2 p) {
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`
const waveFragment = `
uniform float age,quiet;
varying vec2 ray;
varying vec3 params;
${noise}
void main(){
 float layer=params.y, t=quiet>.5?0.:age;
 vec2 p=ray*(13.+layer*3.)+vec2(-ray.y,ray.x)*t*2.8;
 float f=cloud(p);
 float g=cloud(p*3.5+ray*(params.x*9.-6.*t)+f*2.);
 float w=cloud(p*11.+ray*params.x*17.+g);
 float h=f*.6+g*.29+w*.11;
 float x=.856-params.x+.103*(h-.5);
 float width=max(.007,fwidth(x)*.52);
 float hot=1.-smoothstep(0.,width*2.6,abs(x));
 float fringe=1.-smoothstep(0.,.017+width,abs(x+.059));
 float crest=exp(-abs(x)*17.);
 float foam=exp(-abs(x-.33*h)*8.)*smoothstep(.28,.82,h)*2.1;
 float filaments=exp(-abs(x-.51*h-.072*w)*44.);
 float tail=(foam+.31*filaments)*smoothstep(0.,.27,params.x);
 vec3 cold=vec3(.018,.45,1.);
 vec3 amber=vec3(1.,.31,.039);
 vec3 color=mix(cold,amber,step(.5,layer)*step(layer,1.5));
 vec3 rgb=color*(.64*crest+.35*tail+.26*fringe)+vec3(.84,1.,1.)*(hot*1.9+.14*filaments);
 float fringeFade=smoothstep(0.,.28,params.x)*(1.-smoothstep(.93,1.,params.x));
 float strength=fringeFade*min(1.,params.z*(.36+.8*h));
 float a=clamp(max(rgb.r,max(rgb.g,rgb.b)),.001,1.);
 gl_FragColor=vec4(rgb/a,a*strength);
 #include <colorspace_fragment>
}`

// The hot plasma kernel and its horizontal lens streak share one billboard.
const coreVertex = `
varying vec2 p;
uniform float age;
void main(){
 p=position.xy;
 vec4 center=modelViewMatrix*vec4(0.,0.,-1.3-age*24.,1.);
 center.xy+=p*vec2(25.,7.)*(.14+1.6*smoothstep(0.,.23,age));
 gl_Position=projectionMatrix*center;
}`
// Reuse the pressure field on a different scale to fracture the luminous corona.
const coreFragment = `
varying vec2 p;
uniform float age,power;
${noise}
void main(){
 float x=abs(p.x),y=abs(p.y),r=length(p*vec2(3.57,1.));
 float peak=smoothstep(0.,.075,age)*(1.-smoothstep(.075,.32,age));
 float wings=exp(-x*3.4)*(exp(-y*190.)+.14*exp(-y*34.));
 vec2 uv=p*vec2(3.57,1.);
 vec2 ray=uv/max(.001,r);
 float n=cloud(ray*4.8+uv*6.-age*5.);
 float m=cloud(ray*18.+uv*21.+n-11.*age);
 float spine=abs(r-(.095+.12*n+.047*m));
 float shell=exp(-spine*51.);
 float corona=exp(-r*8.)*(.4+4.2*m*n);
 float core=exp(-r*r*126.);
 vec3 rgb=vec3(.07,.62,1.)*(wings*1.25+corona*1.22)+vec3(1.,.8,.42)*core*4.7;
 rgb+=vec3(1.,.37,.048)*(shell*(.2+1.44*m)+corona*.39);
 float a=clamp(max(rgb.r,max(rgb.g,rgb.b)),.001,1.);
 gl_FragColor=vec4(rgb/a,a*peak*power);
 #include <colorspace_fragment>
}`

// Project hot fragments as short strips whose head and tail have different depths.
const shardVertex = `
attribute vec3 sourcePos;
attribute vec4 flight;
uniform float age, power;
varying vec2 v;
varying vec2 spec;
void main(){
 float t=max(age-flight.w,0.);
 float life=.47+.49*fract(abs(flight.x*7.6));
 float fade=smoothstep(0.,.041,t)*(1.-smoothstep(.065,life,t));
 float width=(.015+.075*fract(abs(flight.y*6.5)))*mix(1.,1.54,step(.09,flight.w));
 vec3 tip=sourcePos+flight.xyz*(1.-exp(-t*3.4));
 tip.y-=t*t*2.;
 vec3 end=tip-flight.xyz*exp(-t*3.7)*.23;
 vec4 a=modelViewMatrix*vec4(tip,1.),b=modelViewMatrix*vec4(end,1.);
 vec2 d=normalize(b.xy*a.z-a.xy*b.z+.00001);
 vec4 q=mix(a,b,uv.x);
 q.xy+=vec2(-d.y,d.x)*position.y*width*max(1.,-a.z*.041);
 gl_Position=projectionMatrix*q;
 v=vec2(uv.x,position.y);
 spec=vec2(fade*power,step(.09,flight.w));
}`
const shardFragment = `
varying vec2 v;
varying vec2 spec;
void main(){
 float beam=(1.-v.x)*(1.-v.x)*exp(-v.y*v.y*4.2);
 vec3 tint=mix(vec3(.18,.68,1.),vec3(1.,.53,.11),spec.y);
 gl_FragColor=vec4(tint+vec3(.83,.83,.73)*beam,spec.x*beam);
 #include <colorspace_fragment>
}`
const capacity = 448
function shards(quad) {
  const geo = new T.InstancedBufferGeometry()
  geo.setIndex(quad.index)
  geo.setAttribute('position', quad.attributes.position)
  geo.setAttribute('uv', quad.attributes.uv)
  for (const [name, size] of [
    ['sourcePos', 3],
    ['flight', 4],
  ])
    geo.setAttribute(
      name,
      new T.InstancedBufferAttribute(new Float32Array(capacity * size), size).setUsage(T.DynamicDrawUsage),
    )
  return geo
}

function scatter(geometry, source, stuff, q, strength, cleared) {
  const { sourcePos, flight } = geometry.attributes
  let seed = 55127 + (cleared || 0)
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  let total = 0
  const burst = (x, y, z, n, s, phase) => {
    for (let j = 0; j < n && total < capacity; j++) {
      const a = j * 2.4 + rand() * 0.52,
        r = s * (0.26 + rand() * 0.93)
      sourcePos.setXYZ(total, x, y, z)
      flight.setXYZW(
        total,
        Math.cos(a) * r,
        Math.sin(a) * r,
        -s * (0.1 + rand() * 1.45),
        phase + rand() * 0.062,
      )
      total++
    }
  }
  burst(0, 0, -1.4, [36, 102, 168][q], 24 * strength, 0.026)
  let count = 0
  for (const [key, mesh] of stuff) {
    if (!key?.hostile || count >= cleared) continue
    const p = mesh.position
    if (!Number.isFinite(p.x + p.y + p.z)) continue
    burst(
      (p.x - source.x) / strength,
      (p.y - source.y) / strength,
      (p.z - source.z) / strength,
      [2, 3, 5][q],
      3.4 + Math.max(0, -p.z) * 0.055,
      0.092,
    )
    count++
    if (total >= capacity) break
  }
  geometry.instanceCount = total
  sourcePos.needsUpdate = flight.needsUpdate = true
  return count
}

function pool(root) {
  const quad = new T.PlaneGeometry(2, 2)
  const group = new T.Group()
  root.add(group)
  const uniforms = { age: { value: 0 }, quiet: { value: 0 }, power: { value: 1 } }
  function mesh(geometry, vertexShader, fragmentShader) {
    const m = new T.Mesh(
      geometry,
      new T.ShaderMaterial({ ...additive, uniforms, vertexShader, fragmentShader }),
    )
    m.frustumCulled = false
    group.add(m)
    return m
  }
  const front = mesh(fronts(), waveVertex, waveFragment)
  const core = mesh(quad, coreVertex, coreFragment)
  const bits = mesh(shards(quad), shardVertex, shardFragment)
  group.visible = false
  let age = 2,
    count = 0,
    gain = 0,
    quiet = false
  return {
    reset() {
      age = 2
      group.visible = false
    },
    start(o, f, stuff, settings, full) {
      // Do not restart the exposure on a fast second tap. Gameplay still fires.
      if (age < 0.23) return
      const q = settings.quality
      age = 0
      gain = full ? 1 : 0.47
      quiet = settings.calm
      group.position.set(o.x * f, o.y * f, -(o.z || 0))
      group.scale.setScalar(f)
      count = quiet ? 0 : scatter(bits.geometry, group.position, stuff, q, f, o.cleared ?? Infinity)
    },
    tick(dt, settings) {
      if (age >= 1.2) return
      age += dt
      quiet = quiet || settings.calm
      group.visible = age < (quiet ? 0.68 : 1.2)
      uniforms.age.value = age
      uniforms.power.value = gain * (quiet ? 0.44 : 1)
      uniforms.quiet.value = quiet ? 1 : 0
      front.visible = age < (quiet ? 0.68 : 1.02)
      front.geometry.instanceCount = quiet ? 1 : 1 + settings.quality
      core.visible = !quiet && age < 0.32 && gain === 1
      bits.visible = !quiet && age < 1.12
    },
    illuminate(light) {
      if (!group.visible || quiet || gain < 1 || age > 0.39) return
      const f = group.scale.x
      const brightness = 72 * f * f * Math.min(1, age / 0.075) * Math.exp(-10 * Math.max(0, age - 0.075))
      if (brightness < light.intensity) return
      light.position.copy(group.position)
      light.position.y += 1.7 * f
      light.position.z -= (1.4 + age * 9) * f
      light.color.setHex(0x76dfff)
      light.intensity = brightness
    },
    info() {
      return group.visible
        ? {
            age,
            count,
            quiet,
            gain,
            fronts: front.geometry.instanceCount,
            shards: bits.visible ? bits.geometry.instanceCount : 0,
          }
        : null
    },
  }
}

export function vectorBlast(world) {
  const slots = [pool(world), pool(world)]
  let cooldown = 0
  return {
    reset() {
      cooldown = 0
      for (const slot of slots) slot.reset()
    },
    launch(o, f, stuff, settings) {
      const full = cooldown <= 0
      slots[o.slot === 1 ? 1 : 0].start(o, f, stuff, settings, full)
      cooldown = 0.47
      return full
    },
    tick(dt, settings, clear) {
      if (clear) return this.reset()
      cooldown -= dt
      for (const slot of slots) slot.tick(dt, settings)
    },
    illuminate(light) {
      for (const slot of slots) slot.illuminate(light)
    },
    info: () => slots.map((s) => s.info()).filter(Boolean),
  }
}
