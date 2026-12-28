import { bend33 } from './corridor33.js'
// One instanced draw. The foreground disc is centred on the simulation hitbox.
// Its second quad follows the previous 115 ms of travel, including curved salvos.
import * as T from 'three'
import { scaleAt } from './sim.js'
const transformed = new T.Vector3()
const palette = [0xff3237, 0xff8e22, 0xff349f, 0xff4420, 0xff981f, 0xff2784, 0xff413d, 0xffba38].map(
  (x) => new T.Color(x),
)
const vertexShader = `
attribute vec4 head,trail,dye;
varying vec2 p;
varying vec3 tint;
varying float kind,seed,ribbon;
void main(){
  vec3 a=(modelViewMatrix*vec4(head.xyz,1.)).xyz;
  vec3 b=(modelViewMatrix*vec4(trail.xyz,1.)).xyz;
  kind=trail.w; seed=dye.w; tint=dye.rgb;
  ribbon=position.z;
  p=position.xy;
  if(position.z>.5){
    vec2 d=b.xy*a.z-a.xy*b.z;
    vec2 across=vec2(-d.y,d.x)/max(length(d),.0001);
    a=mix(a,b,p.y);
    a.xy+=across*p.x*head.w*(.64-.29*p.y);
  }else{
    p*=2.4;
    a.xy+=p*head.w;
  }
  gl_Position=projectionMatrix*vec4(a,1.);
}`
const fragmentShader = `
varying vec2 p;
varying vec3 tint;
varying float kind,seed,ribbon;
uniform float detail;
void main(){
  vec3 rgb;
  float alpha;
  if(ribbon>.5){
    float l=abs(p.x),t=1.-p.y;
    float ripple=sin(17.*p.y+seed);
    float sparks=exp(-23.*abs(l-.55-.12*ripple))*smoothstep(.25,.97,cos(28.*p.y+seed));
    alpha=(.48*exp(-3.*l*l)+.36*exp(-21.*l*l)+.41*detail*sparks)*t*t;
    alpha*=1.-smoothstep(.64,1.,l);
    rgb=tint*1.35+vec3(.15,.045,.01)*t;
  }else{
    float r=length(p);
    if(r>2.39)discard;
    float a=atan(p.y,p.x+.00001);
    float n=kind<1.5?6.:kind<2.5?4.:kind<3.5?12.:kind<4.5?3.:kind<5.5?4.:kind<6.5?5.:6.;
    float arc=a+seed*.11;
    float edge=cos((mod(arc+3.141593/n,6.283185/n)-3.141593/n));
    float shell=kind<.5 || abs(kind-3.)<.1?r:r*edge;
    float aa=clamp(.67*fwidth(shell),.029,.27);
    float disc=1.-smoothstep(.87-aa,.87+aa,shell);
    float ring=1.-smoothstep(.087,.087+aa,abs(shell-.82));
    float heat=1.-smoothstep(.22-aa,.57+aa,shell);
    if(kind>2.5 && (kind<3.5 || abs(kind-5.)<.1 || kind>6.5)){
      float hole=smoothstep(.16,.4+aa,shell);
      heat=(1.-smoothstep(.34,.68+aa,shell))*hole;
      disc*=.34+.66*hole;
    }
    // Hot gas, a forward scattering cap and a lit crescent. Keep the shadow
    // under the cap, not a closed ink contour centred on the hit radius.
    float z=sqrt(max(0.,1.-shell*shell));
    float light=clamp(dot(vec3(p,z),vec3(-.43,.62,.62)),0.,1.);
    float glint=exp(-17.*dot(p-vec2(-.29,.37),p-vec2(-.29,.37)));
    float plume=exp(-.95*r*r);
    float flow=.5+.5*sin(arc*n-2.*shell+seed*.43);
    float filament=detail*flow*flow*exp(-9.*abs(shell-1.08-.12*flow));
    float shade=smoothstep(.54,.99+aa,shell)*(1.-smoothstep(.94,1.57+aa,shell));
    float edgeLight=.22+.78*light;
    vec3 gas=tint*(.43+.67*light+.56*plume+ring*edgeLight);
    gas+=vec3(2.,1.57,.71)*heat+vec3(1.24,.92,.62)*glint;
    vec3 ember=mix(vec3(.058,.003,.012),.36*tint,light);
    rgb=mix(gas,ember,shade*(1.-.39*light))+tint*filament*1.37;
    alpha=clamp(max(disc,ring)+.68*plume+.46*filament+.68*shade,0.,1.);
  }
  gl_FragColor=vec4(rgb,alpha);
  #include <colorspace_fragment>
}`
export function incoming(parent) {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-1, 0, 1, 1, 0, 1, 1, 1, 1, -1, 1, 1, -1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
      3,
    ),
  )
  geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
  // 74 simultaneous threats at max difficulty, with room for scripted salvos.
  const attr = (name) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(128 * 4), 4)
    geo.setAttribute(name, a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const head = attr('head'),
    trail = attr('trail'),
    dye = attr('dye')
  const material = new T.ShaderMaterial({
    uniforms: { detail: { value: 1 } },
    vertexShader,
    fragmentShader,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
  })
  const mesh = new T.Mesh(geo, material)
  mesh.visible = false
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  geo.instanceCount = 0
  parent.add(mesh)
  return {
    draw(shots, time, quality, calm) {
      let count = 0
      material.uniforms.detail.value = calm || quality === 0 ? 0 : quality === 1 ? 0.52 : 1
      for (const o of shots) {
        if (!o.hostile || o.dead || count === head.count) continue
        const f = scaleAt(o.z),
          k = o.kind | 0,
          colour = palette[k] || palette[0]
        const travel = Math.max(0, Math.min((o.startZ ?? o.z + 6) - o.z, -o.vz * (calm ? 0.047 : 0.115)))
        const z = o.z + travel,
          back = scaleAt(z),
          age = travel / Math.max(0.001, -o.vz)
        let x = o.x - o.vx * age,
          y = o.y - o.vy * age
        if (o.bend && o.startZ > 0) {
          const u = Math.min(1, Math.max(0, 1 - z / o.startZ)) * Math.PI
          const r = Math.sin(u) * o.bend
          x += r * Math.cos(u * 2) - (o.bx || 0)
          y += r * Math.sin(u * 2) - (o.by || 0)
        }
        bend33(transformed.set(o.x*f, o.y*f, -o.z))
        head.setXYZW(count, transformed.x, transformed.y, -o.z, (o.r || 0.32) * f)
        bend33(transformed.set(x*back, y*back, -z))
        trail.setXYZW(count, transformed.x, transformed.y, -z, k)
        dye.setXYZW(count, colour.r, colour.g, colour.b, (o.id % 37 || 0) + (calm ? 0 : time * 9))
        count++
      }
      geo.instanceCount = count
      mesh.visible = count > 0
      if (count) head.needsUpdate = trail.needsUpdate = dye.needsUpdate = true
    },
    count: () => geo.instanceCount,
    firstHead: () => geo.instanceCount ? Array.from(head.array.subarray(0, 3)) : null,
  }
}
