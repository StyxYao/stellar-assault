export function molten() {
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, travel: { value: 0 } },
    vertexShader: `varying vec2 coord;void main(){vec4 pos=modelMatrix*vec4(position,1.);coord=pos.xz;gl_Position=projectionMatrix*viewMatrix*pos;}`,
    fragmentShader: `
 varying vec2 coord;uniform float time,travel;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float n(vec2 p){
 vec2 i=floor(p);vec2 u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 float fbm(vec2 p){
 mat2 r=mat2(1.6,1.2,-1.2,1.6);
 return .53*n(p)+.27*n(r*p)+.13*n(r*r*p)+.07*n(r*r*r*p);
 }
 void main(){
 vec2 uv=(coord-vec2(0.,travel))*.175;
 vec2 w=vec2(fbm(uv+vec2(.09*time,0.)),fbm(uv-vec2(0.,time*.11)));
 float f=abs(.5-fbm(uv*2.1+2.1*w));
 float lava=exp(-19.*f);
 vec3 rgb=mix(vec3(.024,.004,.007),vec3(.64,.039,.006),lava);
 rgb+=vec3(.74,.36,.019)*pow(lava,3.);
 gl_FragColor=vec4(mix(rgb,vec3(.067,.012,.019),smoothstep(12.,130.,-coord.y)),1.);
 #include <colorspace_fragment>
 }`,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(52, 180), material)
  plane.rotation.x = -Math.PI / 2
  plane.position.set(0, -11.32, -70)
  return plane
}

import * as T from 'three'
import { colours } from './sim.js'
const vert = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
// Filter in scene-linear space. The overlay and radio text live on a separate canvas.
const blur = `
varying vec2 v;
uniform sampler2D source;
uniform vec2 stepUV;
uniform bool extract;
vec3 tap(vec2 p){
 vec3 c=clamp(texture2D(source,p).rgb,0.,6.);
 if(!extract)return c;
 float l=dot(c,vec3(.21,.68,.11));
 float peak=max(max(c.r,c.g),c.b);
 float e=mix(l,peak,.72);
 float k=clamp(e-.43,0.,.5);
 return c*(max(k*k,e-.68)/max(e,.0001))/(1.+.14*e);
}
void main(){
 vec2 d=stepUV;
 vec3 c=4.*tap(v);
 c+=tap(v+d)+tap(v-d)+tap(v+vec2(d.x,-d.y))+tap(v+vec2(-d.x,d.y));
 c+=2.*(tap(v+vec2(0.,d.y))+tap(v-vec2(0.,d.y))+tap(v+vec2(d.x,0.))+tap(v-vec2(d.x,0.)));
 gl_FragColor=vec4(c/16.,1.);
}`
const flareFilter = `
varying vec2 v;
uniform sampler2D source;
uniform vec2 stepUV;
void main(){
 vec3 c=vec3(0.);
 for(int i=1;i<=8;i++){
   float r=float(i);
   vec2 d=stepUV*(r+.25*r*r);
   c+=(texture2D(source,v+d).rgb+texture2D(source,v-d).rgb)*exp(-.31*r);
 }
 gl_FragColor=vec4(c*.20,1.);
}`
// Scene-linear, half-resolution lighting. Use the less discontinuous depth
// derivative to keep silhouettes from casting black fringes on the sky.
const lightingPass = `
varying vec2 v;
uniform sampler2D sceneZ,src;
uniform mat4 invP,P,eye;
uniform vec2 px,key;
uniform float clock,phase;
uniform bool full;
uniform vec3 tint;
vec3 at(vec2 uv){
 vec4 p=invP*vec4(uv*2.-1.,texture2D(sceneZ,uv).x*2.-1.,1.);
 return p.xyz/p.w;
}
vec3 diff(vec3 p,vec2 d){
 vec3 a=at(v+d)-p,b=p-at(v-d);
 return abs(a.z)<abs(b.z)?a:b;
}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
void main(){
 vec3 p=at(v);
 float z=-p.z,noise=hash(gl_FragCoord.xy+phase);
 float occ=0.;
 vec3 bounce=vec3(0.);
 if(z>0. && z<138.){
   vec3 n=normalize(cross(diff(p,vec2(px.x,0.)),diff(p,vec2(0.,px.y)))+vec3(0.,0.,1e-9));
   float rad=clamp(z*.052,.37,2.65);
   float a=noise*6.283;
   vec2 unit=vec2(cos(a),sin(a));
   for(int j=0;j<9;j++){
     float reach=(float(j)+.72)/9.;
     vec2 uv=clamp(v+unit*vec2(P[0][0],P[1][1])*.5*rad*reach/z,.001,.999);
     vec3 d=at(uv)-p;
     occ+=max(0.,dot(n,d)/max(.001,length(d))-.114)*(1.-smoothstep(.01,rad,length(d)));
     unit=mat2(-.737,.676,-.676,-.737)*unit;
   }
   vec3 base=texture2D(src,v).rgb;
   vec3 world=(eye*vec4(p,1.)).xyz;
   bool deck=abs(world.y+10.2)<.12;
   float mask=deck?.67:.18*(1.-smoothstep(.14,.65,abs(base.r-base.b)));
   vec3 dir=reflect(normalize(p),n);
   if(full && mask>.02 && (deck || dir.z<.42)){
     float last=-1.;
     for(int j=1;j<=16;j++){
       float s=float(j)+noise*.5;
       vec3 q=p+n*.068+dir*(.065*s*s+.13*s);
       vec4 clip=P*vec4(q,1.);
       vec2 uv=.5+.5*clip.xy/clip.w;
       if(clip.w<=.01||any(greaterThan(abs(uv-.5),vec2(.498))))break;
       float delta=at(uv).z-q.z;
       if(last<0. && delta>0. && delta<.36+s*.105){
         float fade=1.-smoothstep(.34,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
         bounce=mask*fade*min(vec3(2.),texture2D(src,uv).rgb);
         break;
       }
       last=delta;
     }
   }
 }
 // Integrate a moving shaft of lit dust along the ray, stopping at the scene depth.
 vec3 ray=normalize(p);
 float run=min(length(p),108.),fog=0.,T=1.;
 for(int j=0;j<8;j++){
   float d=(float(j)+noise)*run*.125;
   vec3 q=(eye*vec4(ray*d,1.)).xyz;
   float cell=sin(dot(q,vec3(.12,.074,.054))+clock*.22)+.57*sin(q.z*.39+q.x*.29-clock*.32);
   float medium=.00057*run*.125*(.35+smoothstep(-.88,.9,cell));
   vec2 uv=mix(v,key,d/115.);
   float exposed=smoothstep(d-2.,d+2.,-at(uv).z);
   fog+=T*medium*(.22+exposed*(.5+2.9*exp(-6.*length(key-v))));
   T*=1.-medium;
 }
 gl_FragColor=vec4(bounce+tint*fog,clamp(occ*.19,0.,.48));
}`
// Camera reprojection plus depth rejection and neighbourhood clipping.
const temporalPass = `
varying vec2 v;
uniform sampler2D src,oldFrame,sceneZ,light;
uniform mat4 reproject,invP;
uniform bool valid;
uniform vec2 px;
void main(){
 float d=texture2D(sceneZ,v).x;
 vec4 clip=vec4(v*2.-1.,d*2.-1.,1.),prev=reproject*clip;
 vec2 oldUV=prev.xy/prev.w*.5+.5;
 vec4 fx=texture2D(light,v);
 vec3 x=texture2D(src,v).rgb;
 vec3 c=x*(1.-fx.a)+fx.rgb;
 vec4 eye=invP*clip;
 float depth=-eye.z/eye.w;
 if(valid && prev.w>0. && all(lessThan(abs(oldUV-.5),vec2(.499))) && d<.99999){
   vec4 hist=texture2D(oldFrame,oldUV);
   vec3 lo=x,hi=x;
   for(int i=0;i<4;i++){
     vec2 q=i==0?vec2(px.x,0.):i==1?vec2(-px.x,0.):i==2?vec2(0.,px.y):vec2(0.,-px.y);
     vec3 a=texture2D(src,v+q).rgb;
     lo=min(lo,a); hi=max(hi,a);
   }
   vec3 mid=(hi+lo)*.5*(1.-fx.a)+fx.rgb;
   vec3 r=(hi-lo)*.49+.016;
   float confidence=1.-smoothstep(.004,.045,abs(hist.a/prev.w-1.));
   float motion=length((v-oldUV)/px);
   confidence*=.74/(1.+.065*motion+.91*length(c-hist.rgb));
   c=mix(c,clamp(hist.rgb,mid-r,mid+r),confidence);
 }
 if(any(isnan(c))||any(isinf(c)))c=vec3(.036,.033,.037);
 gl_FragColor=vec4(clamp(c,0.,12.),depth);
}`
const composite = `
varying vec2 v;
#include <tonemapping_pars_fragment>
uniform float kick;
uniform vec2 epicentre;
uniform sampler2D sceneColor;
uniform sampler2D photo,nearLight,midLight,farLight,glint;
uniform vec2 pixel;
uniform float boost;
uniform bool movie,calm,fine;
float luma(vec4 c){return sqrt(max(0.,dot(c.rgb,vec3(.24,.64,.12))));}
vec4 antialias(vec4 p){
 float n=luma(texture2D(photo,v+vec2(0.,pixel.y))),s=luma(texture2D(photo,v-vec2(0.,pixel.y)));
 float e=luma(texture2D(photo,v+vec2(pixel.x,0.))),w=luma(texture2D(photo,v-vec2(pixel.x,0.)));
 float y=luma(p),lo=min(y,min(min(n,s),min(e,w))),hi=max(y,max(max(n,s),max(e,w)));
 if(hi-lo<max(.06,hi*.17))return p;
 vec2 t=vec2(n-s,w-e);
 t*=pixel/(max(abs(t.x),abs(t.y))+.001);
 vec4 a=(texture2D(photo,v+t*.56)+texture2D(photo,v-t*.56))*.5;
 return mix(p,a,fine?.43:.56);
}
void main(){
 vec4 raw=texture2D(photo,v);
 raw=antialias(raw);
 raw.a=texture2D(sceneColor,v).a;
 if(kick>.012){
   vec2 d=(v-epicentre)*.009*kick;
   vec3 b=vec3(0.);
   for(int k=1;k<=5;k++)b+=texture2D(photo,v-d*float(k)).rgb;
   raw.rgb=mix(raw.rgb,b*.2,min(.59,kick*.72));
 }
 vec2 axis=v-.5;
 float edge=smoothstep(.24,.73,length(axis));
 vec3 front=texture2D(nearLight,v).rgb;
 vec3 veil=texture2D(midLight,v).rgb;
 vec3 haze=texture2D(farLight,v).rgb;
 if(!calm && (movie||boost>.01)){
   vec2 d=edge*axis*(.006+.023*boost);
   front.r=texture2D(nearLight,v+d).r;
   front.b=texture2D(nearLight,v-d).b;
   haze+=boost*edge*(texture2D(midLight,v-axis*.06).rgb+texture2D(midLight,v-axis*.12).rgb);
 }
 float gain=calm?.48:(movie?1.24:1.);
 vec3 light=front*.26+veil*.22+haze*.19;
 light+=texture2D(glint,v).rgb*vec3(.135,.245,.43)*(movie?1.32:.56);
 vec3 c=max(vec3(0.),raw.rgb+gain*light);
 float Y=dot(c,vec3(.2126,.7152,.0722));
 float toe=1.-smoothstep(0.,.23,Y);
 c=mix(vec3(Y),c,1.055);
 c+=raw.a*toe*vec3(.0001,.0006,.0018);
 c*=mix(vec3(1.025,1.,.975),vec3(.94,1.,1.08),toe);
 c=max(c,vec3(0.))*(movie?1.18:1.1)*(1.-(movie?.35:.17)*edge);
 // Gradual shoulder preserves colour around intense engine and plasma highlights.
 c=ACESFilmicToneMapping(c);
 float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 c+=dither*(movie&&!calm?.017:.006)*sqrt(c);
 gl_FragColor=vec4(c,clamp(raw.a,0.,1.));
 #include <colorspace_fragment>
}`
export function optics(renderer) {
  const hdr =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  const make = (depthBuffer = false) =>
    new T.WebGLRenderTarget(8, 8, { depthBuffer, type: hdr ? T.HalfFloatType : T.UnsignedByteType })
  const target = make(true),
    chain = [make(), make(), make()],
    streak = make()
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2),
    scene = new T.Scene()
  const pass = (fragmentShader, values) =>
    new T.ShaderMaterial({
      fragmentShader,
      vertexShader: vert,
      depthTest: false,
      depthWrite: false,
      uniforms: Object.fromEntries(Object.entries(values).map(([k, value]) => [k, { value }])),
    })
  target.depthTexture = new T.DepthTexture(8, 8, T.UnsignedIntType)
  const lights = make(),
    history = [make(), make()]
  const previous = new T.Matrix4(),
    mat = new T.Matrix4(),
    current = new T.Matrix4()
  const shade = pass(lightingPass, {
    sceneZ: target.depthTexture,
    src: target.texture,
    invP: null,
    P: null,
    eye: null,
    px: new T.Vector2(),
    key: new T.Vector2(),
    tint: new T.Color(),
    phase: 0,
    clock: 0,
    full: false,
  })
  const taa = pass(temporalPass, {
    src: target.texture,
    sceneZ: target.depthTexture,
    light: lights.texture,
    oldFrame: null,
    reproject: mat,
    invP: null,
    px: new T.Vector2(),
    valid: false,
  })
  let last = '',
    index = 0
  const samples = [
    [0.5, 0.333],
    [0.25, 0.667],
    [0.75, 0.111],
    [0.125, 0.444],
    [0.625, 0.778],
    [0.375, 0.222],
    [0.875, 0.556],
    [0.0625, 0.889],
  ]
  const down = pass(blur, { source: null, stepUV: new T.Vector2(), extract: false })
  const lens = pass(flareFilter, { source: chain[1].texture, stepUV: new T.Vector2() })
  const finish = pass(composite, {
    sceneColor: target.texture,
    kick: 0,
    epicentre: new T.Vector2(),
    toneMappingExposure: 0.96,
    photo: target.texture,
    nearLight: chain[0].texture,
    midLight: chain[1].texture,
    farLight: chain[2].texture,
    glint: streak.texture,
    pixel: new T.Vector2(),
    boost: 0,
    movie: false,
    calm: false,
    fine: false,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), down)
  mesh.frustumCulled = false
  scene.add(mesh)
  let total = {}
  function run(mat, out) {
    mesh.material = mat
    renderer.setRenderTarget(out)
    renderer.render(scene, cam)
    total.calls++
    total.triangles += 2
  }
  return {
    draw(world, camera, quality, boost, movie = false, calm = false, options = {}) {
      if (!quality) {
        last = ''
        renderer.render(world, camera)
        total = { ...renderer.info.render, hdr: false }
        return
      }
      const { width: w, height: h } = renderer.domElement
      target.setSize(w, h)
      const temporal = quality === 2 && hdr && !calm
      const label = [w, h, quality, options.cut, movie, calm].join('-')
      const jitter = samples[index % 8]
      const P = camera.projectionMatrix,
        inv = camera.projectionMatrixInverse
      const x = P.elements[8],
        y = P.elements[9]
      if (temporal) {
        P.elements[8] += (2 * (jitter[0] - 0.5)) / w
        P.elements[9] += (2 * (jitter[1] - 0.5)) / h
        inv.copy(P).invert()
      }
      renderer.setRenderTarget(target)
      renderer.render(world, camera)
      total = { ...renderer.info.render, hdr, temporal, ssr: quality === 2 }
      const f = shade.uniforms
      lights.setSize(Math.ceil(w / 2), Math.ceil(h / 2))
      f.invP.value = inv
      f.P.value = P
      f.eye.value = camera.matrixWorld
      f.px.value.set(1 / w, 1 / h)
      f.key.value.set(options.side === -1 ? 0.18 : 0.82, 0.77)
      f.tint.value.set(options.tint ?? 0x91bfff)
      f.phase.value = temporal ? index % 8 : 0
      f.clock.value = options.time || 0
      f.full.value = quality === 2
      run(shade, lights)
      current.multiplyMatrices(P, camera.matrixWorldInverse)
      mat.copy(current).invert().premultiply(previous)
      const dest = history[index % 2],
        src = history[1 - (index % 2)]
      dest.setSize(w, h)
      const tp = taa.uniforms
      tp.invP.value = inv
      tp.oldFrame.value = src.texture
      tp.valid.value = temporal && last === label
      tp.px.value.set(1 / w, 1 / h)
      run(taa, dest)
      previous.copy(current)
      last = label
      index++
      P.elements[8] = x
      P.elements[9] = y
      inv.copy(P).invert()
      finish.uniforms.photo.value = dest.texture
      finish.uniforms.kick.value = calm ? 0 : options.kick || 0
      finish.uniforms.epicentre.value.set(options.x ?? 0.5, options.y ?? 0.5)
      let previousLevel = dest
      const start = quality === 2 ? 2 : 3
      for (let i = 0; i < 3; i++) {
        const out = chain[i],
          scale = start * (1 << i)
        out.setSize(Math.ceil(w / scale), Math.ceil(h / scale))
        down.uniforms.source.value = previousLevel.texture
        down.uniforms.extract.value = i === 0
        const radius = i === 0 ? start * 0.58 : 1.49
        down.uniforms.stepUV.value.set(radius / previousLevel.width, radius / previousLevel.height)
        run(down, out)
        previousLevel = out
      }
      streak.setSize(chain[1].width, chain[1].height)
      lens.uniforms.stepUV.value.set(1.25 / chain[1].width, 0)
      run(lens, streak)
      const u = finish.uniforms
      u.boost.value = calm ? 0 : boost
      u.calm.value = calm
      u.movie.value = movie
      u.fine.value = quality === 2
      u.pixel.value.set(1 / w, 1 / h)
      run(finish, null)
    },
    info() {
      return total
    },
  }
}
export function shieldMesh() {
  const m = new T.ShaderMaterial({
    vertexShader: `varying vec3 n,eye;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;eye=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n,eye;void main(){
 float r=1.-abs(dot(normalize(n),normalize(eye)));
 gl_FragColor=vec4(vec3(.09,.75,1.),pow(r,3.)*.69);
 #include <colorspace_fragment>
 }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  return new T.Mesh(new T.SphereGeometry(1.88, 32, 24), m)
}
// Sample in distance, not display frames. The same vapor wake holds its shape at 30 and 120 Hz.
export function wakes(world) {
  const trails = [],
    count = 25
  for (let i = 0; i < 4; i++) {
    const geometry = new T.BufferGeometry(),
      pos = new T.BufferAttribute(new Float32Array(count * 6), 3),
      uv = [],
      idx = []
    for (let j = 0; j < count; j++) {
      uv.push(0, j / (count - 1), 1, j / (count - 1))
      let n = j * 2
      if (j) idx.push(n - 2, n - 1, n, n, n - 1, n + 1)
    }
    geometry.setIndex(idx)
    geometry.setAttribute('position', pos)
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    const material = new T.ShaderMaterial({
      uniforms: { tint: { value: new T.Color() }, power: { value: 1 } },
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform vec3 tint;uniform float power;
 void main(){float f=pow(1.-abs(v.x*2.-1.),2.)*pow(1.-v.y,1.65);
 gl_FragColor=vec4(mix(tint,vec3(1.),f*f*.73),power*f);
 #include <colorspace_fragment>
 }`,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    })
    material.forceSinglePass = true
    const mesh = new T.Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.visible = false
    world.add(mesh)
    trails.push({ mesh, pos, history: [] })
  }
  const start = new T.Vector3(),
    eye = new T.Vector3(),
    axis = new T.Vector3(),
    dir = new T.Vector3(),
    prev = new T.Vector3()
  function follow(i, p, ship, g, camera, dt) {
    const { mesh, pos, history } = trails[i],
      f = p.dash > 0.85 ? 1 : p.roll ? 0.8 : 0.25
    mesh.visible = true
    mesh.material.uniforms.tint.value.set(p.riposte ? 0xffef91 : colours[p.type])
    mesh.material.uniforms.power.value = 0.56 + f * 0.65
    start.set(i % 2 ? 0.65 : -0.65, 0, 1.65).applyMatrix4(ship.matrix)
    if (history.length && (history[0].travel > g.travel || history[0].point.distanceTo(start) > 5))
      history.length = 0
    if (!history.length || g.travel - history[0].travel > 0.25) {
      history.unshift({ point: start.clone(), travel: g.travel })
      while (history.length > 2 && g.travel - history.at(-2).travel > 18) history.pop()
    }
    let at = 0
    for (let j = 0; j < count; j++) {
      const span = j * 0.65
      while (at + 1 < history.length && history[at + 1].travel >= g.travel - span) at++
      const a = history[at],
        b = history[at + 1] || a
      eye
        .copy(a.point)
        .lerp(b.point, T.MathUtils.clamp((a.travel - g.travel + span) / (a.travel - b.travel || 1), 0, 1))
      if (!j) eye.copy(start)
      eye.z += span * 0.66
      dir.copy(eye).sub(prev)
      dir.z = Math.max(0.15, dir.z)
      if (!j) dir.set(0, 0, 1)
      prev.copy(eye)
      axis
        .copy(camera.position)
        .sub(eye)
        .cross(dir)
        .normalize()
        .multiplyScalar((0.16 + 0.17 * f) * (1 + j * 0.04))
      pos.setXYZ(j * 2, eye.x - axis.x, eye.y - axis.y, eye.z - axis.z)
      pos.setXYZ(j * 2 + 1, eye.x + axis.x, eye.y + axis.y, eye.z + axis.z)
    }
    pos.needsUpdate = true
  }
  return {
    reset() {
      for (const v of trails) v.mesh.visible = false
    },
    follow,
  }
}
