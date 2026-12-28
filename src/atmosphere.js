import * as T from 'three'
import { landmark } from './models.js'
const { sin, cos } = Math
// Depth-tested, gently folded light curtains: auroras, thermal plumes and scattered sunlight.
function createVeil() {
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    uniforms: { transmission: {value:1}, clock: { value: 0 }, stage: { value: 0 }, offset: { value: 0 } },
    vertexShader: `varying vec2 v; uniform float clock,stage,offset;
 void main(){v=uv;vec3 p=position;float w=p.x-offset;
 p.z+=2.4*sin(w*.23+clock*.84)+1.4*sin(w*.36-clock*.6);
 p.y+=1.83*sin(w*.22+clock*.57);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 v;uniform float stage,clock,offset,transmission;
 float hash(float a){return fract(sin(a*116.9)*43751.3);}
 float n(float x){return mix(hash(floor(x)),hash(floor(x)+1.),smoothstep(0.,1.,fract(x)));}
 void main(){
 float h=v.y;
 float x=v.x*18.-offset*.1;
 float f=.6*n(x*3.+.2*clock)+.28*n(x*11.+clock*.42)+.12*n(x*88.-clock);
 // Layer two slanting curtains with a fine ionised fringe at the fold.
 float y=h-.29-.105*sin(x*1.6+clock*.39)-.061*sin(3.*x-clock);
 vec3 rgb;float a;
 if(stage<1.5){
 rgb=mix(vec3(.04,.68,.85),vec3(.5,.04,1.),smoothstep(-.1,.4,y));
 a=smoothstep(-.04,.04,y)*exp(-max(y,0.)*4.5)*(.07+f*f*.85)+.12*exp(-abs(y)*103.);
 float fold=y+.058*sin(x*2.4-h*5.+clock*.31)+.095;
 float strands=n(x*33.+sin(h*6.+x)*1.4-clock*.58);
 float fringe=exp(-abs(fold)*26.)*strands*strands;
 a+=.33*fringe;
 rgb+=vec3(.04,.65,.38)*min(fringe*3.,1.);
 }else if(stage<2.5){
 float j=x*1.9+.26*sin(h*14.-clock*2.+x);
 float hot=pow(n(j)+.05,4.)*n(h*8.-clock*2.4+x);
 a=exp(-h*4.9)*(.115+hot*1.65)*smoothstep(0.,.18,h);
 float ash=n(j*6.+n(h*3.-clock)*2.);
 a*=.84+ash*.34;
 rgb=mix(vec3(1.,.37,.013),vec3(.8,.023,.001),min(h*2.,1.));
 rgb+=vec3(.28,.15,.043)*hot;
 }else{
 float beam=n(x-h*1.6)*.45+.55*n(x*6.-h*9.6);
 float shaft=pow(n(x*10.-h*16.+clock*.13),6.);
 a=(.34*pow(beam,3.)+.14*shaft)*sin(h*3.14159);
 rgb=mix(vec3(1.,.68,.31),vec3(1.,.93,.76),beam);
 }
 gl_FragColor=vec4(rgb,transmission*a*smoothstep(0.,.09,v.x)*(1.-smoothstep(.84,1.,v.x))*(1.-smoothstep(.74,1.,h)));
 #include <colorspace_fragment>
 }`,
  })
  return new T.Mesh(new T.PlaneGeometry(176, 36, 108, 4), m)
}
export function atmosphere(scene) {
  const cache = new Map(),
    root = new T.Group()
  scene.add(root)
  const veil = createVeil(),
    other = veil.clone()
  root.add(veil, other)
  const count = 660,
    pts = new Float32Array(count * 3),
    vert = new T.BufferAttribute(pts, 3).setUsage(T.DynamicDrawUsage)
  const dots = new T.BufferGeometry()
  dots.setAttribute('position', vert)
  const mat = new T.PointsMaterial({
    size: 0.145,
    transparent: true,
    opacity: 0.74,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const drift = new T.Points(dots, mat)
  drift.frustumCulled = false
  root.add(drift)
  let last = -1,
    objects = []
  return function tick(g, opt, t) {
    root.visible = !!g && !g.orbit && !g.entry && !g.beyond && g.phase !== 'rift' && !opt.calm
    // Fly-through curtains can cross the lens during a reverse angle.
    // Fade before the camera leaves the corridor and re-enter on the return.
    const reveal=g?.shift25 ? T.MathUtils.smoothstep(Math.min(g.shift25,2.8-g.shift25),.035,.31) : 0
    if(reveal>=1)root.visible=false
    if (!root.visible) return
    const k = g.stage,
      d = g.travel
    if (last !== k) {
      for (const m of objects) root.remove(m)
      objects = []
      last = k
      if ([0, 3, 4].includes(k)) {
        if (!cache.has(k)) cache.set(k, landmark(k))
        for (let i = 0; i < 4; i++) {
          const m = cache.get(k).clone()
          root.add(m)
          objects.push(m)
        }
      }
      mat.color.set([0x89dfff, 0xc098ff, 0xff8b32, 0xffdb83, 0x809dff][k])
    }
    for (let i = 0; i < objects.length; i++) {
      const m = objects[i],
        s = i % 2 ? 1 : -1
      m.visible = i < 2 || opt.quality > 0
      m.position.set(
        s * (k === 3 ? 37 : 34) + (i < 2 ? 0 : s * 10),
        (k === 3 ? -9 : 6) + 6 * sin(i * 5.1 + t * 0.21),
        18 - ((i * 58 + 147 - ((d * 0.38) % 232) + 232) % 232),
      )
      m.rotation.set(
        k === 3 ? 0 : 0.24 * sin(i + t * 0.28),
        k === 3 ? t * 0.09 : s * -0.48,
        k === 3 ? 0 : t * s * (k === 4 ? 0.24 : 0.091) + i,
      )
      m.scale.setScalar(k === 3 ? 1.2 : k === 4 ? 1.19 : 1)
    }
    veil.visible = other.visible = k >= 1 && k <= 3 && opt.quality > 0
    if (veil.visible) {
      const u = veil.material.uniforms
      u.transmission.value=1-reveal
      u.clock.value = opt.calm ? 0 : t
      u.stage.value = k
      u.offset.value = d * 0.58
      for (const [i, m] of [veil, other].entries()) {
        const s = i ? 1 : -1
        m.position.set(s * (k === 2 ? 13 : 18), k === 2 ? 5 : 2, -75)
        m.rotation.set(0, Math.PI / 2, s * 0.07, 'YXZ')
      }
    }
    const n = opt.quality === 0 ? 100 : k === 2 ? count : 360
    dots.setDrawRange(0, n)
    for (let j = 0; j < n; j++) {
      const a = 41.07 * j,
        z = 10 - ((j * 70.141 - (d % 96) + 96) % 96),
        r = 7 + ((j * 7.115) % 19)
      const x = k === 2 ? (j % 2 ? 1 : -1) * (7 + 5 * sin(a + t * 0.5)) : cos(a + t * 0.051) * r
      const y = k === 2 ? -11 + ((j * 6.3 + t * (2.2 + (j % 5))) % 14) : sin(a + t * 0.051) * r
      vert.setXYZ(j, x, y, z)
    }
    vert.needsUpdate = true
    return k === 4 ? objects : null
  }
}
