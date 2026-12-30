import { solar34 } from './shadow34.js'
import { distance33, bendUniform33 } from './corridor33.js'
import { keyDirection } from './sun30.js'
export function molten() {
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, travel: { value: 0 }, full: {value:false} },
    vertexShader: `varying vec2 coord;void main(){vec4 pos=modelMatrix*vec4(position,1.);coord=pos.xz;gl_Position=projectionMatrix*viewMatrix*pos;}`,
    fragmentShader: `
 varying vec2 coord;uniform float time,travel; uniform bool full;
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
 float lava=exp(-26.*f);
 vec3 rgb=mix(vec3(.024,.004,.007),vec3(.64,.039,.006),lava);
 rgb+=vec3(.74,.36,.019)*pow(lava,3.);
 if(full){
   // Plates move with the ground. Cool folds are lit at grazing angles
   // by the hotter flow. Fade fine cracks before they fall below a pixel.
   vec2 q=uv*3.2+w*1.4;
   float grain=fbm(q*4.);
   float wrinkle=abs(.49-fbm(q*.94+vec2(.8*grain,.04*time)));
   float hair=(1.-smoothstep(.0,.071,wrinkle))*(1.-smoothstep(.018,.132,fwidth(wrinkle)));
   float plate=smoothstep(.04,.21,f+.041*grain);
   float h=plate+.18*grain-.072*hair;
   vec3 slope=normalize(vec3(-dFdx(h),-dFdy(h),max(.012,length(fwidth(q))*.41)));
   float glancing=max(0.,dot(slope,normalize(vec3(-.61,.78,.23))));
   vec3 basalt=vec3(.026,.018,.022)*(.33+grain)+vec3(.132,.073,.041)*glancing*glancing;
   float coal=smoothstep(.27,.78,grain);
   float ember=hair*(.09+.7*coal)*(.24+.76*exp(-3.*f));
   rgb=mix(rgb,basalt,plate*.91)+vec3(1.36,.177,.012)*ember;
   rgb+=vec3(.54,.17,.014)*lava*lava*(.21+coal);
 }
 // Narrow hot flow between rafts of black glass. Keep the floor below
 // the brightness of orange hostile rounds, even at grazing incidence.
 float dist=smoothstep(6.,104.,-coord.y);
 rgb*=vec3(.59,.39,.46)*(.55+.45*smoothstep(.16,.87,w.x));
 rgb+=vec3(.19,.076,.024)*pow(lava,7.)*(1.-dist);
 gl_FragColor=vec4(mix(rgb,vec3(.039,.013,.025),dist*.96),1.);
 #include <colorspace_fragment>
 }`,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(52, 180), material)
  plane.rotation.x = -Math.PI / 2
  plane.position.set(0, -11.32, -70)
  return plane
}

import {plane30} from './lens30.js'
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
uniform vec3 keyView;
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
   // Short view-space contact rays. Reject distant foreground blockers,
   // backfaces and off-screen projections instead of drawing black seams.
   float facing=dot(n,keyView);
   if(facing>.035 && z<(full?87.:48.)){
     float range=clamp(.061*z,.32,3.2);
     float blocked=0.;
     for(int j=0;j<7;j++){
       if(!full && j>=4)break;
       float u=(float(j)+.58+.39*noise)/(full?7.:4.);
       vec3 q=p+n*(.002*z+.009)+keyView*(range*u*(.28+.72*u));
       vec4 clip=P*vec4(q,1.);
       vec2 uv=.5+.5*clip.xy/clip.w;
       if(any(greaterThan(abs(uv-.5),vec2(.497))))break;
       float hit=at(uv).z-q.z;
       float thickness=range*(.15+.22*u);
       float cover=smoothstep(.001*z,.004*z+.004,hit)*(1.-smoothstep(thickness*.45,thickness,hit));
       blocked=max(blocked,cover*(1.-u*u));
     }
     float opaque=1.-smoothstep(.85,2.1,max(base.r,max(base.g,base.b)));
     occ+=blocked*smoothstep(.035,.37,facing)*opaque*1.42;
   }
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
         // Refine the coarse depth crossing in screen space. Reject an
         // apparent hit that only crossed a foreground silhouette.
         float lo=max(0.,s-1.),hi=s;
         for(int k=0;k<3;k++){
           float m=.5*(lo+hi);
           vec3 test=p+n*.068+dir*(.065*m*m+.13*m);
           vec4 probe=P*vec4(test,1.);
           vec2 hit=.5+.5*probe.xy/probe.w;
           float gap=at(hit).z-test.z;
           if(gap>0.){hi=m;uv=hit;delta=gap;}else lo=m;
         }
         float fade=(1.-smoothstep(.34,.5,max(abs(uv.x-.5),abs(uv.y-.5))))*
           (1.-smoothstep(.16+.016*s,.38+.053*s,delta));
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
 gl_FragColor=vec4(bounce+tint*fog,clamp(occ*.31,0.,.63));
}`
// Camera reprojection plus depth rejection and neighbourhood clipping.
const temporalPass = `
varying vec2 v;
uniform sampler2D src,oldFrame,sceneZ,light;
uniform mat4 reproject,invP;
uniform bool valid,refine;
vec4 lightAtDepth(float depth) {
  vec4 coarse=texture2D(light,v);
  if(!refine)return coarse;
  // Half-resolution AO and reflections are unsafe to bilinearly interpolate
  // across a wing or a muzzle. Reconstruct from the four matching depths.
  vec2 size=vec2(textureSize(light,0)), pos=v*size-.5, f=fract(pos);
  vec4 sum=vec4(0.);
  float weight=0.;
  for(int i=0;i<4;i++){
    vec2 corner=vec2(float(i%2),float(i/2));
    vec2 uv=(floor(pos)+corner+.5)/size;
    vec2 bilinear=mix(1.-f,f,corner);
    vec4 eye=invP*vec4(0.,0.,texture2D(sceneZ,uv).r*2.-1.,1.);
    float gap=abs(depth+eye.z/eye.w);
    float w=bilinear.x*bilinear.y*(1.-smoothstep(.05+.009*depth,.12+.055*depth,gap));
    sum+=texture2D(light,uv)*w;
    weight+=w;
  }
  return sum/max(weight,.085);
}
uniform vec2 px;
void main(){
 float d=texture2D(sceneZ,v).x;
 vec4 clip=vec4(v*2.-1.,d*2.-1.,1.),prev=reproject*clip;
 vec2 oldUV=prev.xy/prev.w*.5+.5;
 vec4 eye=invP*clip;
 float depth=-eye.z/eye.w;
 vec4 fx=lightAtDepth(depth);
 vec3 x=texture2D(src,v).rgb;
 // Hot exhaust, gunfire and the specular core retain radiance across
 // a dark contact seam. Use the same attenuation for history clamping.
 float peak34=max(x.r,max(x.g,x.b));
 fx.a*=1.-.96*smoothstep(.45,1.8,peak34);
 vec3 c=x*(1.-fx.a)+fx.rgb;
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
   // A homogeneous reprojection of normalized clip coordinates returns the
   // ratio of previous to current view depth. Alpha stores metres, not a ratio.
   float expectedDepth=max(.001,prev.w*depth);
   float confidence=1.-smoothstep(.004,.045,abs(hist.a/expectedDepth-1.));
   // Bright moving tracers need a shorter history than the hull below.
   float hot=max(max(hi.r,hi.g),hi.b);
   confidence*=1.-.61*smoothstep(.85,3.8,hot)*smoothstep(.09,1.,length(c-hist.rgb));
   float motion=length((v-oldUV)/px);
   confidence*=.74/(1.+.065*motion+.91*length(c-hist.rgb));
   // Clip along the line to the neighbourhood centre to preserve hue.
   vec3 delta=hist.rgb-mid;
   vec3 ext=abs(delta)/r;
   vec3 clipped=mid+delta/max(1.,max(ext.x,max(ext.y,ext.z)));
   c=mix(c,clipped,confidence);
 }
 if(any(isnan(c))||any(isinf(c)))c=vec3(.036,.033,.037);
 gl_FragColor=vec4(clamp(c,0.,12.),depth);
}`
const composite = `
varying vec2 v;
#include <tonemapping_pars_fragment>
uniform float kick,eclipse,focus30,rack30,planeZ30;
uniform vec2 epicentre,splice43;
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
 // Recover subtle panel detail after temporal accumulation. Reuse our
 // four taps and limit the correction in luma, avoiding coloured halos.
 float span=hi-lo;
 if(span<max(.06,hi*.17)){
   if(fine && y>.046 && y<1. && !calm){
     float curve=y-.25*(n+s+e+w);
     float relief=clamp(.58*curve/(y+.045),-.055,.094);
     p.rgb*=1.+relief*smoothstep(.003,.038,span);
   }
   return p;
 }
 vec2 t=vec2(n-s,w-e);
 t*=pixel/(max(abs(t.x),abs(t.y))+.001);
 vec4 a=(texture2D(photo,v+t*.56)+texture2D(photo,v-t*.56))*.5;
 return mix(p,a,fine?.43:.56);
}
void main(){
 vec4 raw=texture2D(photo,v);
 raw=antialias(raw);
 if(splice43.x>0.001){
   float step43=floor(splice43.y*19.);
   float row=floor(v.y*48.);
   float rn=fract(sin(dot(vec2(row,step43),vec2(12.9898,78.233)))*43758.5453);
   float seam=1.-smoothstep(.001,.022,abs(v.y-fract(.76-splice43.y*.68)));
   float tear=splice43.x*max(seam,smoothstep(.87,.99,rn));
   vec2 slip=vec2((rn-.44)*.068*tear,0.);
   vec4 trace=texture2D(photo,v+slip);
   trace.r=texture2D(photo,v+slip*1.44).r;
   trace.b=texture2D(photo,v+slip*.68).b;
   raw=mix(raw,trace,.8*tear);
   raw.rgb+=vec3(.09,.23,.32)*seam*tear*(.5+.5*sin(gl_FragCoord.y*2.));
 }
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
 // Reduce wide bloom around luminous backdrops but retain point glints.
 float spill=dot(veil+haze,vec3(.2,.67,.13));
 vec3 light=front*.25+(veil*.215+haze*.18)/(1.+.89*spill);
 light+=texture2D(glint,v).rgb*vec3(.135,.245,.43)*(movie?1.32:.56);
 // A cool diffraction halo on passing under the aperture. The HUD is composited later.
 light += eclipse*(front*.16+veil*.26+haze*.4)*vec3(.54,.83,1.);
 // Compress scenery behind the action. Reconstructed depth is only
 // available from floating point history. The LDR path gracefully skips it.
 float z30=texture2D(photo,v).a;
 // Depth-gated hexagonal aperture during the non-interactive reveal only.
 // Scene alpha belongs to the HTML sky. Never spread depth across its edge.
 if(rack30>.005 && raw.a>.97 && z30>1.){
   float coc30=smoothstep(.135,.54,abs(planeZ30/z30-1.))*rack30;
   if(coc30>.03){
     vec3 sum30=raw.rgb;
     float w30=1.;
     vec2 tap30=vec2(1.,0.);
     for(int i=0;i<6;i++){
       vec4 px30=texture2D(photo,v+tap30*pixel*(2.55*coc30));
       float same30=1.-smoothstep(.018,.17,abs(px30.a/z30-1.));
       sum30+=px30.rgb*same30;
       w30+=same30;
       tap30=mat2(.5,.8660254,-.8660254,.5)*tap30;
     }
     raw.rgb=mix(raw.rgb,sum30/w30,.83*coc30);
   }
 }
 float far30=focus30*smoothstep(51.,105.,z30);
 float rim30=focus30*smoothstep(.29,.61,abs(axis.x));
 float low30=1.-smoothstep(.54,1.85,max(max(raw.r,raw.g),raw.b));
 raw.rgb*=1.-low30*(far30*.26+rim30*.24);
 // Restore the shoulder of illuminated hull panels. Leave shadows and
 // HDR blooms alone so distant gunfire stays readable in the smoke.
 float panel34=dot(raw.rgb,vec3(.2126,.7152,.0722));
 raw.rgb*=1.+.21*smoothstep(.038,.28,panel34)*(1.-smoothstep(.65,1.95,panel34));
 vec3 c=max(vec3(0.),raw.rgb+gain*light);
 float Y=dot(c,vec3(.2126,.7152,.0722));
 float toe=1.-smoothstep(0.,.23,Y);
 c=mix(vec3(Y),c,1.055);
 c+=raw.a*toe*vec3(.0001,.0006,.0018);
 c*=mix(vec3(1.025,1.,.975),vec3(.94,1.,1.08),toe);
 c=max(c,vec3(0.))*(movie?1.18:1.1)*(1.-(movie?.35:.17)*edge);
 // Gradual shoulder preserves colour around intense engine and plasma highlights.
 // A luma-preserving shoulder keeps hot tracers distinct from explosions.
 vec3 sceneHue=c/max(max(max(c.r,c.g),c.b),.0001);
 float chroma30=smoothstep(.9,3.4,max(max(c.r,c.g),c.b));
 c=ACESFilmicToneMapping(c);
 c=mix(c,sqrt(sceneHue)*max(max(c.r,c.g),c.b),.17*chroma30);
 float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 c+=dither*(movie&&!calm?.017:.006)*sqrt(c);
 gl_FragColor=vec4(c,clamp(raw.a,0.,1.));
 #include <colorspace_fragment>
}`
export function optics(renderer) {
  const renderLit = solar34(renderer)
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
    keyView: new T.Vector3(),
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
    refine: false,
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
    splice43:new T.Vector2(),
    sceneColor: target.texture,
    kick: 0,
    eclipse: 0,
    focus30: 0,
    rack30:0,planeZ30:0,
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
    // Compile with the same output encoding as the HDR pass. The default
    // canvas and the linear render target use different shader keys.
    prepare42(group,camera,world,q=2) {
      const saved=renderer.shadowMap.enabled
      const previous = renderer.getRenderTarget()
      try {
        renderer.shadowMap.enabled=!!q
        renderer.setRenderTarget(q?target:null)
        return renderer.compileAsync(group,camera,world)
      } finally {
        renderer.shadowMap.enabled=saved
        renderer.setRenderTarget(previous)
      }
    },
    draw(world, camera, quality, boost, movie = false, calm = false, options = {}) {
      if (!quality) {
        last = ''
        const shadows = renderLit(world,camera,quality,options)
        total = { ...renderer.info.render, shadows, hdr: false }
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
      const shadows = renderLit(world,camera,quality,options)
      total = { ...renderer.info.render, shadows, hdr, temporal, ssr: quality === 2 }
      const f = shade.uniforms
      lights.setSize(Math.ceil(w / 2), Math.ceil(h / 2))
      f.invP.value = inv
      f.P.value = P
      f.eye.value = camera.matrixWorld
      f.px.value.set(1 / w, 1 / h)
      f.key.value.set(options.side === -1 ? 0.18 : 0.82, 0.77)
      if(options.sun) {
        const dir=keyDirection(options.sun,camera,f.keyView.value)
        f.key.value.set(.5+.39*dir.x,.5+.44*dir.y)
      } else f.keyView.value.set(0,0,0)
      f.tint.value.set(options.tint ?? 0x91bfff)
      f.phase.value = temporal ? index % 8 : 0
      f.clock.value = options.time || 0
      finish.uniforms.splice43.value.set(calm?0:options.tracking||0,f.clock.value)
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
      tp.refine.value = quality===2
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
      u.rack30.value=temporal && movie ? options.rack||0 : 0
      u.planeZ30.value=u.rack30.value?plane30(camera,options.focusGame,calm):0
      u.focus30.value = options.bay ? 0 : options.capital ? 1 : .52
      u.eclipse.value = calm ? 0 : options.eclipse || 0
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
      const wakeLength = span*.66
      const offset = distance33(-eye.z-wakeLength) - distance33(-eye.z)
      eye.x += bendUniform33.x*offset
      eye.y += bendUniform33.y*offset
      eye.z += wakeLength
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
