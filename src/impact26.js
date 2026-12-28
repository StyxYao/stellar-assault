// One point batch, with no geometry expansion or additional render targets.
// life.w = 0 embers, 1 vapor, 2 liquid metal, 3 tumbling flakes, 4 ion corona.
export const sparkVertex = `
attribute vec3 velocity,ink;
attribute vec4 life;
uniform float time,size;
varying vec4 col;
varying float age,mode,travel;
varying vec2 tangent;
void main(){
  float t=time-life.x;
  age=t/max(life.y,.001);
  mode=life.w;
  if(t<0.||age>=1.||life.y==0.){
    gl_Position=vec4(2.,2.,2.,1.);
    gl_PointSize=0.;
    return;
  }
  bool smoke=mode>.5 && mode<1.5;
  float drag=exp(-t*2.3);
  vec3 x=position+velocity*(1.-drag)*.435;
  float spin=t*(3.+fract(life.x*83.)*4.);
  vec2 wind=vec2(sin(spin+position.x),cos(spin+position.y));
  vec3 pull=vec3(smoke?vec2(.7,1.8)+wind*1.24:wind*.83+vec2(0.,-3.2),2.6);
  if(mode<3.5)x+=t*t*pull;
  vec4 mv=modelViewMatrix*vec4(x,1.);
  gl_Position=projectionMatrix*mv;
  float diameter=smoke?.23+1.2*age:1.-.8*age;
  tangent=vec2(1.,0.);
  travel=0.;
  if(mode>3.5){
    diameter=1.;
  }else if(mode>2.5){
    float a=velocity.z*.75+spin*4.;
    tangent=vec2(cos(a),sin(a));
    // Spin around a second axis so the metallic face only catches light
    // during part of each tumble, independent of its projected heading.
    travel=sin(spin*2.71+velocity.x*.37);
    diameter=1.-age*.27;
  }else if(mode>1.5){
    // Project velocity (including motion towards the camera) in view space.
    vec3 v=mat3(modelViewMatrix)*(velocity*drag+2.*t*pull);
    vec2 d=v.xy+mv.xy*v.z/max(1.,-mv.z);
    float speed=length(d);
    if(speed>.00001)tangent=d/speed;
    travel=smoothstep(.3,16.,speed);
    diameter=(.43+1.02*travel)*(1.-age*.5);
  }
  gl_PointSize=clamp(size*life.z*diameter/max(1.,-mv.z),1.,214.);
  col=vec4(mix(ink,vec3(1.,.94,.68),pow(1.-age,5.)*.85),1.-age);
  if(mode>1.5 && mode<3.5){
    // Compute cooling per particle, keeping shield and ion ejecta in
    // their own spectrum. The final colour sits below the bloom threshold.
    bool cold=ink.b>ink.r;
    vec3 oxide=cold?vec3(.042,.088,.19):vec3(.47,.041,.006);
    vec3 steel=vec3(.032,.039,.061);
    col.rgb=mix(col.rgb,oxide,smoothstep(.18,.69,age));
    col.rgb=mix(col.rgb,steel,smoothstep(.55,.95,age));
  }
}`

export const sparkFragment = `
varying vec4 col;
varying float mode,age,travel;
varying vec2 tangent;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  q.y=-q.y;
  float r=dot(q,q);
  if(r>1.)discard;
  if(mode>3.5){
    float a=atan(q.y,q.x+.00001);
    float f=.12+.78*sqrt(age);
    float n=sin(7.*a-6.*age)+.45*sin(17.*a+9.*age);
    float rim=abs(sqrt(r)-f-n*.017);
    float mask=.23+.77*smoothstep(-.4,.48,cos(3.*a+8.*age+n*.6));
    float arc=exp(-rim*31.)*mask;
    float halo=.2*exp(-rim*8.)+.24*exp(-r*11.);
    gl_FragColor=vec4(col.rgb*(1.2+.8*arc),min(.88,arc+halo)*col.a);
  }else if(mode>1.5){
    vec2 p=vec2(dot(q,tangent),dot(q,vec2(-tangent.y,tangent.x)));
    if(mode>2.5){
      // A three-facet flake with a glowing fracture and a cold back face.
      float width=.12+.38*abs(travel);
      float fold=p.y+.13*p.x;
      float d=abs(fold)/width+max(.83*p.x,-.37*p.x);
      d=max(d,max(-p.x-.18*fold,p.x+.42*fold)*1.27);
      float a=1.-smoothstep(.76,1.,d);
      float side=step(0.,travel*fold);
      float vein=1.-smoothstep(.02,.12,abs(fold-.07*abs(p.x+.23)));
      float gleam=smoothstep(.84,1.,travel)*side;
      vec3 alloy=col.rgb*(.29+.58*side+.9*vein*col.a);
      alloy+=vec3(.45,.68,.94)*gleam*col.a;
      gl_FragColor=vec4(alloy,a*min(1.,2.*col.a));
    }else{
      // The rounded tip leads the projected velocity. The tail cools first.
      float nose=.49*travel;
      vec2 tip=(p-vec2(nose,0.))*(3.1+travel*3.3);
      float head=exp(-dot(tip,tip));
      float behind=clamp((nose-p.x)/(.37+travel),0.,1.);
      float ribbon=p.y*(3.8+2.6*travel+7.*behind);
      float tail=exp(-ribbon*ribbon)*smoothstep(.0,.13,behind)*(1.-behind);
      float glow=exp(-r*4.)*.16;
      vec3 metal=col.rgb*(1.25-.86*behind);
      vec3 white=vec3(.94,.92,.84)*head*col.a*col.a;
      gl_FragColor=vec4(metal+white,min(1.,head+.92*tail+glow)*col.a);
    }
  }else if(mode>.5){
    float w=.68+.23*sin(q.x*17.+sin(-q.y*8.+age*6.)*2.)+.09*cos(q.y*23.);
    vec3 c=mix(col.rgb,vec3(.023,.013,.027),smoothstep(.06,.51,age));
    gl_FragColor=vec4(c,col.a*(1.-smoothstep(.0,.92,r))*w*.63);
  }else gl_FragColor=vec4(col.rgb,.96*sqrt(1.-r)*col.a);
  #include <colorspace_fragment>
}`

// The simulation can report a continuous laser, plus reflections, every tick.
// Sample a small set of hot spots in level coordinates instead of flashing on
// every contact. The quota is global to the scene, including LAN wingmen.
export function ionGate() {
  const slots = Array.from({ length: 16 }, () => ({ until: -1 }))
  let cursor = 0
  return (t, o, q) => {
    if (!q) return false
    let active = 0
    for (const p of slots) {
      if (p.until <= t) continue
      if (Math.abs(p.z - o.z) < 3 && Math.hypot(p.x - o.x, p.y - o.y) < 1.15) return false
      if (++active >= (q === 2 ? 6 : 3)) return false
    }
    const spot = slots[cursor++ % slots.length]
    spot.x = o.x
    spot.y = o.y
    spot.z = o.z
    spot.until = t + (q === 2 ? 0.104 : 0.146)
    return true
  }
}
