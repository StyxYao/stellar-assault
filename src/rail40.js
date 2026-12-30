// World-aligned shock fronts share one instanced draw. The broad front ends
// at the physical radius. Hot fragments briefly outrun it, with no damage.
import * as T from 'three'
import { bend33 } from './corridor33.js'
const limit = 48
export function railBursts40(world) {
  const geometry = new T.PlaneGeometry(2, 2)
  const data = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('state40', data)
  const layer = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      // Keep RGB additive, but let only the luminous parts cover the HTML sky.
      premultipliedAlpha: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
      attribute vec4 state40;
      varying vec2 p;
      varying vec4 state;
      void main(){
        p=position.xy*1.23;
        state=state40;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      varying vec4 state;
      void main(){
        float t=state.x;
        float amp=state.y;
        float r=length(p);
        if(r>1.22) discard;
        float a=atan(p.y,p.x+.00001);
        float k=state.z;
        float progress=1.-pow(1.-t,3.);
        float front=.11+.89*progress;
        float theta=a*6.+state.w;
        float lobes=.67+.33*cos(theta+t*3.);
        float d=abs(r-front);
        float shell=exp(-d*90.)+.33*exp(-d*19.);
        float inner=exp(-abs(r-front*.69)*57.)*.28;
        float heat=exp(-r*r*12.)*exp(-t*10.);
        float beam=exp(-abs(p.y)*48.-abs(p.x)*2.2-t*12.);
        float sector=floor((a+3.141593)*7.);
        float rnd=fract(sin(sector*41.11+state.w)*928.92);
        float needle=pow(max(0.,cos(44.*a+state.w)),14.);
        float ember=needle*exp(-abs(r-progress*(.45+rnd*.74))*19.)*rnd;
        vec3 rim=mix(vec3(.41,1.,.08),vec3(.97,.87,.16),k);
        vec3 value=(shell*lobes+inner)*rim+ember*vec3(1.7,1.4,.43);
        value+=(heat*1.56+beam)*vec3(1.,1.,.64);
        float fade=amp*(1.-smoothstep(.22,1.,t));
        float coverage=clamp(max(value.r,max(value.g,value.b)),0.,1.);
        gl_FragColor=vec4(value*fade,coverage*fade);
      }`,
    }),
    limit,
  )
  layer.instanceMatrix.setUsage(T.DynamicDrawUsage)
  layer.count = 0
  layer.visible = layer.frustumCulled = false
  layer.renderOrder = 3
  world.add(layer)
  const pool = Array.from({ length: limit }, () => ({ age: 1, life: 0, point: new T.Vector3() }))
  const dummy = new T.Object3D()
  let cursor = 0
  function reset() {
    for (const p of pool) p.life = 0
    cursor = layer.count = 0
    layer.visible = false
  }
  function add(o, settings, scale) {
    if (!(o.radius > 0) || !Number.isFinite(o.x + o.y + o.z + o.radius)) return
    const quiet = settings.calm || !settings.quality
    // Suppress only redundant simultaneous optics, never simulation events.
    for (const p of pool)
      if (
        p.life > 0 &&
        p.age < 0.042 &&
        Math.abs(p.point.z + o.z) < 0.8 &&
        Math.hypot(p.point.x - o.x * scale, p.point.y - o.y * scale) < 0.56 * scale
      ) {
        p.gain = Math.min(p.quiet || quiet ? 0.21 : 0.89, p.gain + 0.065)
        return
      }
    const slot = cursor++ % limit,
      p = pool[slot]
    p.point.set(o.x * scale, o.y * scale, -o.z)
    p.age = 0
    p.life = quiet ? 0.145 : o.wing ? 0.195 : 0.275
    p.radius = scale * o.radius
    p.gain = (quiet ? 0.2 : settings.quality === 2 ? 0.59 : 0.44) * (o.wing ? 0.52 : 1)
    p.tone = o.od ? 1 : Math.min(0.75, ((o.level || 1) - 1) * 0.095)
    p.phase = slot * 2.399
    p.quiet = quiet
  }
  function tick(dt, clear) {
    if (clear) {
      reset()
      return
    }
    let n = 0
    for (const p of pool) {
      if (!p.life) continue
      if (p.age >= p.life) {
        p.life = 0
        continue
      }
      dummy.position.copy(p.point)
      dummy.position.z += 0.3
      bend33(dummy.position)
      dummy.scale.setScalar(1.23 * p.radius)
      dummy.updateMatrix()
      layer.setMatrixAt(n, dummy.matrix)
      data.setXYZW(n++, p.quiet ? 0.61 + (0.38 * p.age) / p.life : p.age / p.life, p.gain, p.tone, p.phase)
      p.age += Math.max(0, dt)
    }
    layer.count = n
    layer.visible = !!n
    if (n) {
      data.needsUpdate = true
      layer.instanceMatrix.needsUpdate = true
    }
  }
  return { reset, add, tick }
}
