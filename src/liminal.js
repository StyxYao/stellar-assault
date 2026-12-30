import { skyMap } from './backdrop42.js'
import * as T from 'three'
import { awaken, centreHeart } from './heart.js'
import { procession, spiral } from './prism.js'
let copies
const clamp = (x) => Math.max(0, Math.min(1, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  tau = 2 * Math.PI
const inks = [0xff514d, 0xe78cff, 0xff9240, 0xffdb72, 0x7effff]
// The rift's 3D collapse point and the background singularity share this anchor.
export function riftFocus(g) {
  const b = g.boss
  if (!b) return null
  const f = 1 + 0.023 * b.z
  if (g.phase === 'rift') {
    const u = smooth((g.warp - 1) / 2.1)
    return { x: (1 - u) * b.x * f, y: (1 - u) * b.y * f, z: -b.z }
  }
  return { x: b.x * f, y: b.y * f, z: -b.z }
}
function screenPoint(camera, p) {
  if (!p) return null
  const v = new T.Vector3(p.x, p.y, p.z)
  if (v.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.02) return null
  v.project(camera)
  return Number.isFinite(v.x) && Number.isFinite(v.y) ? { x: v.x, y: v.y } : null
}
// The point the 3D flight corridor converges on: camera-space direction of world -Z.
function vanishingPoint(camera) {
  const v = new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion.clone().invert())
  if (v.z > -0.001) return null
  const t = Math.tan((camera.fov * Math.PI) / 360)
  return { x: v.x / -v.z / (t * camera.aspect), y: v.y / -v.z / t }
}
// A folded log-polar chart with six moving layers and spectral caustics.
// All animation uses simulation time so the collapse holds still on pause.
export function horizon(backdrop) {
  const texture = skyMap(backdrop)
  texture.colorSpace = T.SRGBColorSpace
  texture.wrapS = texture.wrapT = T.MirroredRepeatWrapping
  const u = {
    cosmos: { value: texture },
    clock: { value: 0 },
    pull: { value: 0 },
    fade: { value: 0 },
    aspect: { value: 1 },
    center: { value: new T.Vector2(0, 0) },
    hot: { value: 0 },
    flight37: { value: new T.Vector3() },
    low: { value: false },
    liberation: { value: new T.Vector4() },
    colours: { value: new T.Color() },
  }
  const m = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      depthTest: true,
      transparent: true,
      vertexShader: 'varying vec2 uv0;void main(){uv0=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `
  uniform float clock,pull,fade,aspect,hot;
  uniform vec4 liberation;
  uniform vec3 colours,flight37;
  uniform bool low;
  float seed37(float i){
    return fract(31.673*fract(i*.6180339)*fract(i*.7548776));
  }
  // Three swarms move along the projected ray of the singularity. Tail
  // length changes as a pulse passes, without restarting any particle.
  vec3 wake37(float a,float radius,float depth){
    float power=flight37.x, burst=flight37.y;
    vec3 light=vec3(0.);
    float outer=smoothstep(.47,1.29,radius);
    for(int i=0;i<3;i++){
      if(low && i>0) break;
      float f=float(i);
      float bins=192.+f*116.;
      float index=(a/6.2831853+.5)*bins;
      float id=floor(index)+31.*f;
      float seed=seed37(id+7.),shift=seed37(id+139.);
      float width=(fract(index)-.5)*(8.+seed*9.);
      float along=fract(depth*.46+shift-clock*(.36+.65*seed+.09*f))-.5;
      float tail=(.034+.064*shift+.069*burst)*(along>0.?.22:1.);
      float beam=1./((1.+width*width)*(1.+along*along/(tail*tail)));
      vec3 hue=mix(vec3(.19,.32,1.),vec3(.55,.94,1.),shift);
      hue=mix(hue,vec3(1.,.32,.15),flight37.z*(.27+.51*shift));
      light+=hue*(.16+.85*seed*seed)*beam;
    }
    return light*power*outer*(.49+.39*burst);
  }

  uniform vec2 center;
  uniform sampler2D cosmos;
  varying vec2 uv0;
  mat2 R(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
  void main(){
   vec2 p=(uv0-center)*vec2(aspect,1.);
   float r=max(.0001,length(p)),a=atan(p.y,p.x),t=clock*.23;
   float z=log(r)-t*.43;
   float f1=abs(mod(a+sin(t*.55)*.13+.065*log(r),1.047198)-.523599);
   vec2 galaxy=vec2(cos(f1),sin(f1))*vec2(.87,1.78)*exp(.62*cos(z*2.4)-.25);
   vec3 gas=texture2D(cosmos,galaxy+vec2(-.11,.21+t*.014)).rgb;
   float haze=dot(gas,vec3(.34,.53,.13));
   vec3 col=vec3(.003,.003,.014)+gas.bgr*.12+haze*vec3(.32,.19,.46);
   for(int i=0;i<6;i++){
    if(low&&i>2)break;
    float f=float(i),side=mod(f,2.)*2.-1.;
    float sector=3.141593/(5.+f);
    float theta=abs(mod(a+side*(.21*t+.16*log(r))+sector,sector*2.)-sector);
    vec2 b=vec2(cos(theta),sin(theta))*exp(mod(z+.29*f,1.55)-.86);
    b.x-=.65+.041*sin(22.*theta+6.*z)+.019*haze;b*=R(.33*f+sin(.6*t)*.41);
    b=abs(b)*1.7-vec2(.37,.13);
    b=abs(R(.87)*b)-vec2(.15,.08);
    float d=abs(max(abs(b.x)*.87+b.y*.5,-b.y)-.084);
    float y=abs(b.x+.32*b.y);
    float glow=.0017/(.003+d)+.00093/(.002+y);
    vec3 hue=mix(vec3(.06,.58,1.),vec3(.66,.14,.97),.5+.5*sin(1.7*f+z*3.+t));
    if(i==1||i==4)hue=vec3(1.,.49,.124);
    hue=mix(hue,vec3(1.,.15,.022),hot*.53);
    float facet=step(d,.045)*(.19+min(.8,y*4.));
    col+=hue*(glow*glow*1.3+glow*.09+facet*.048)*(.84-.119*f)*(.31+2.3*haze);
   }
   col*=mix(.007,.62,smoothstep(.46,1.53,r))*(1.+pull*.86);
   vec2 seed=abs(R(.21*sin(t))*p);
   float shaft=exp(-seed.y*125.-seed.x*4.)+exp(-seed.x*82.-seed.y*6.);
   col+=pull*(vec3(.25,.57,1.)*.011/(.026+r)+vec3(.53,.76,1.)*(shaft*.49+1.56*exp(-25.*(seed.x+.76*seed.y))));
   col+=vec3(.018,.002,.024)*smoothstep(.52,1.6,r);
   // Nested vaulted mirrors with a wave travelling out from the axis
   // on release. Their phases are analytic so rewinding needs no GPU history.
   float age=liberation.x, open=liberation.y, shock=liberation.z;
   float l=log(r), vault=l*.91-t*.34-.18*open;
   float rib=a*1.909859+sin(vault+t*.22)*.29;
   vec2 cell=vec2(rib,vault*2.65);
   float idx=floor(cell.y);
   float asym=mod(idx,2.)-.5;
   cell.x+=asym*(.43+.106*t);
   vec2 v=abs(fract(cell)-.5);
   float edge=abs(v.x+.38*v.y-.469);
   float groove=abs(v.y-.445);
   float inside=1.-smoothstep(.44,.48,v.x+v.y*.38);
   float crest=.0018/(edge+.003)+.001/(groove+.004);
   float shade=.5+.5*cos(5.*a-2.*l+t*1.76);
   vec3 glass=mix(vec3(.04,.25,.59),vec3(.29,.055,.41),shade);
   glass=mix(glass,vec3(.014,.47,.65),.58*open);
   float lit=pow(max(0.,cos(v.x*4.9+v.y*6.-.43*t+idx)),8.);
   float window=smoothstep(.34,.85,r)*(1.-smoothstep(1.45,2.55,r));
   col+=window*(glass*(crest*.29+inside*(.013+lit*.06))+
     vec3(.46,.24,.13)*inside*pow(1.-smoothstep(0.,.046,groove),3.)*.119);
   float lens=abs(r-(.38+age*1.58)-.047*cos(a*10.+age*4.));
   float flare=.017/(.019+lens)+.21*exp(-8.*lens);
   col+=colours*shock*flare*(.093+.095*shade+crest*.26);
   col*=1.-.48*smoothstep(1.24,2.1,r);
   if(flight37.x>0.) col+=wake37(a,r,l);
   gl_FragColor=vec4(col,fade);
   #include <colorspace_fragment>
  }`,
    }),
  )
  m.frustumCulled = false
  m.renderOrder = -999
  return {
    mesh: m,
    tick(g, cam, q) {
      m.visible = !!g && (g.phase === 'rift' || g.beyond)
      let focus = null
      if (g) {
        if (m.visible) focus = screenPoint(cam, riftFocus(g))
        else if (g.stage === 4) focus = g.entry ? screenPoint(cam, riftFocus(g)) : vanishingPoint(cam)
      }
      if (!m.visible) return focus
      u.low.value = !q
      u.aspect.value = cam.aspect
      u.center.value.set(focus?.x ?? 0, focus?.y ?? 0)
      const w = g.warp
      u.fade.value = g.merging ? 1 : smooth((w - 0.7) / 1.48)
      u.clock.value =
        (g.opts.calm ? 0.25 : 1) *
        (w + 6 * smooth((w - 1.1) / 4.3) + (g.beyond ? g.timer - g.anchorTime : 0))
      u.pull.value = smooth((w - 0.72) / 1.74) * (1 - smooth((w - 6.9) / 3.1))
      u.hot.value = g.boss?.rage && g.beyond ? 1 : 0
      const b = g.boss
      const flight = g.beyond && b?.fractal && g.phase === 'run' && !g.opts.calm
      const impulse = b?.crystal ? b.windows?.[0]?.eta : b?.beam
      const push = Number.isFinite(impulse) ? 1-smooth(Math.abs(impulse)/.72) : 0
      u.flight37.value.set(flight ? smooth((g.timer-g.anchorTime)/1.2) : 0,push,b?.crystal ? 0 : 1)
      const live = g.beyond && b?.fractal && !b.crystal && g.phase !== 'rift'
      const freed = live ? 5-b.guard : 0
      const last = freed ? Math.max(...b.released) : -1
      const age = freed ? Math.max(0,g.timer-last) : 2
      const cut = freed < 5 && freed && b.cutAt28 === last
      u.colours.value.set(cut ? 0xffcc54 : freed===5 ? 0xbdfdff : 0x3ae4fc)
      u.liberation.value.set(age,freed/5, (g.opts.calm ? 0 : (1-smooth((age-.23)/.84))*(freed===5 ? 1.3 : .73)),0)
      return focus
    },
  }
}
export function echo(i, old) {
  const root = new T.Group()
  old.scale.setScalar(0.157)
  root.add(old)
  const shard = new T.Mesh(
    new T.OctahedronGeometry(0.75, 1),
    new T.MeshPhysicalMaterial({
      color: inks[i],
      metalness: 0.58,
      roughness: 0.16,
      emissive: inks[i],
      emissiveIntensity: 0.29,
      flatShading: true,
    }),
  )
  shard.position.z = 0.42
  shard.scale.set(0.64, 1.03, 0.75)
  root.add(shard)
  return root
}
export function riftShot(g, camera, entity, old, body, flare, settings) {
  const t = g.warp,
    u = smooth((t - 1) / 2.1),
    merge = smooth((t - 5.35) / 2.4)
  const ratio = Math.min(1, camera.aspect / 1.47)
  const b = g.boss,
    f = 1 + 0.023 * b.z
  const end = t > 6.9 ? smooth((t - 6.9) / 3.1) : 0
  camera.position.set(
    4.9 * (1 - u) + end * 4.95,
    5.3 * (1 - u) + end * 6.45,
    (11 - 5 * u + 4.55 * end) / ratio,
  )
  camera.fov = (g.merging&&!settings.calm ? 56-14*Math.sin(Math.PI*smooth((t-1.8)/3.35))+7*Math.exp(-(((t-6.54)/.48)**2)) : 56) + 21 * Math.sin(u * Math.PI) - 13 * merge + 12 * end
  camera.lookAt((1 - u) * b.x * f, (1 - u) * b.y * f, -b.z * (1 - u) - 41 * u)
  if (!g.opts.calm) camera.rotateZ(0.55 * Math.sin(u * Math.PI) + 0.14 * Math.sin(t * 2) * u * (1 - merge))
  if (end)
    camera.quaternion.slerp(
      new T.Quaternion().setFromEuler(new T.Euler(-0.286, 0.187, 0, 'YXZ')),
      smooth((t - 8.7) / 1.3),
    )
  const hole = entity('collapse', () => flare(0x97bfff, 1)),
    anchor = riftFocus(g)
  hole.position.set(anchor.x, anchor.y, anchor.z)
  hole.scale.setScalar(0.01 + (g.merging?17:65) * smooth(t / 2.05) * (1 - smooth((t - 2.06) / 1.25)))
  if (g.merging && t > 0.34 && t < 8.38) {
    const m = entity('stream', () => (copies ??= procession(old)))
    m.position.set(0, 0, -36)
    m.scale.setScalar(1.8)
    centreHeart(m, camera)
    spiral(m, t, settings.quality, settings.calm)
  }
  if (g.merging || t > 2.03) {
    const m = entity('axisMundi', body)
    const bloom = g.merging ? 1 : smooth((t - 2.03) / 1.6)
    m.position.set(0, 0, -36)
    m.rotation.set(0.21 * (1 - end), 0.25 * (1 - end), 0)
    m.scale.setScalar((g.merging ? 1.8 + 0.17 * end : 2.38 - 0.41 * end) * bloom)
    centreHeart(m, camera, 1.5 + (g.merging ? .2 * smooth((t - 2) / 5) : 0))
    awaken(m, g, b, t, settings, !!g.merging)
  }
}
