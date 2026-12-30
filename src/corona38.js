// Emissive shells sit on the actual flight plane. Only four small quads are
// ever needed, including the previous pair while the next wave is winding up.
import * as T from 'three'
import { gap, tell, aperture } from './encounters.js'
import { bend33 } from './corridor33.js'

const fragment = /* glsl */ `
varying vec2 pos;
uniform float side, clock38, reveal, hold, live, pulse, consumed, departure, calm, lite;
uniform vec2 incoming;
float rnd(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise38(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),u.x),
             mix(rnd(i+vec2(0.,1.)),rnd(i+1.),u.x),u.y);
}
vec2 turn(vec2 p,float a){
  vec2 q=vec2(cos(a),sin(a));
  return mat2(q.x,q.y,-q.y,q.x)*p;
}
float bell(float x){ return exp2(-1.443*x*x); }
float line38(float d,float w){ return 1./(1.+d*d/(w*w)); }
void main(){
  float r=length(pos);
  float aa=max(.007,fwidth(r)*.6);
  if(r<.39||r>2.12) discard;
  vec2 axis=pos/max(.001,r);
  // Sample on the unit circle, never across an atan seam. Forward and
  // returning currents advect at different speeds and shear at the edge.
  float hot=step(0.,side);
  float t=clock38*(1.-calm);
  float beat=.5+.5*sin(t*mix(5.6,3.8,hot)+side);
  float intake=hold*(1.-calm);
  float radius=1.+departure*.43*(1.-calm);
  float d=r-radius;
  float speed=side*mix(1.72,1.03,hot);
  vec2 a=turn(axis,t*speed-.94*d*side);
  vec2 b=turn(axis,-t*speed*.61+1.27*d*side);
  float lead=pow(max(0.,dot(a,incoming)),12.);
  float follow=pow(max(0.,dot(b,-incoming)),7.);
  float swell=.28+.68*lead+.38*follow+.25*beat;
  vec2 uv=a*(3.8+3.2*d)+b*.85;
  float n=noise38(uv+t*.36);
  float m=noise38(b*(7.+d*9.)+n*1.6-vec2(t*.27,0.));
  float l=lite>.5?.5:noise38(uv*5.6+m*2.3);
  float fil=(n-.5)*.14+(m-.5)*.09+(l-.5)*.037;
  float veil=bell((d-fil*1.8)/(.19+.108*swell))*(.22+.66*m+.32*n);
  float wind=sin(23.*d+9.*n+6.*m+3.*l+side*t*2.);
  float gauze=veil*(.38+.62*wind*wind);
  float thread=line38(d-fil,.013+aa);
  float thread2=line38(d+fil*.68-.055*sin(5.*a.x+t),.009+aa);
  float edge=line38(d,.022+aa);
  float fire=live*(.65+.35*beat);
  float plume=bell((d-fil*3.-.09)/(.29+.18*swell))*m*m;
  float jet=lead+.66*follow;
  float flame=thread*(.17+.82*n)+thread2*(.12+.71*m);
  float field=veil*.55+gauze*(.63+swell)+plume*1.6;
  float beam=dot(axis,incoming);
  float hit=pow(max(0.,beam),21.)*bell(d/.18);
  float spec=(.5+fire+intake)*hit+jet*bell(d/.093)*1.82;
  float flash=pulse*(1.-calm);
  float heart=(edge*(.14+fire*.22)+flame*.7)*(.8+jet+intake*.7)+spec;
  float outflow=bell((d-.26*(1.-flash))/.15)*flash;
  vec3 base=mix(vec3(.012,.17,.94),vec3(.96,.087,.014),hot);
  vec3 amber=mix(vec3(.012,.92,1.22),vec3(1.5,.71,.055),hot);
  vec3 white=mix(vec3(.62,1.43,1.77),vec3(1.98,1.34,.61),hot);
  vec3 col=base*(plume*.9+field*.22)+amber*(field*.65+flame*.64+outflow*1.7)
    +white*(heart+flash*.76*veil);
  col+=vec3(1.6)*bell(d/.046)*(jet*jet+intake*.25+flash);
  float fade=smoothstep(.42,.83,r)*(1.-smoothstep(1.76,2.1,r));
  float power=reveal*fade*(1.-departure)*(1.-consumed*.79);
  col*=power*(.57+.21*beat+.23*live+.45*hold);
  // In a bright fight a cool, translucent falloff gives the corona contrast.
  // Only emitted light blooms, there is no solid plate behind the ship.
  float alpha=power*min(.8,.47*bell(d/.34)+.38*edge);
  if(lite>.5) col=1.-exp(-col*1.65);
  gl_FragColor=vec4(col,alpha);
}`

export function haloPair38(world) {
  const geo = new T.PlaneGeometry(1, 1)
  const slots = Array.from({ length: 4 }, (_, i) => {
    const uniforms = {}
    for (const name of [
      'side',
      'clock38',
      'reveal',
      'hold',
      'live',
      'pulse',
      'consumed',
      'departure',
      'calm',
      'lite',
    ])
      uniforms[name] = { value: 0 }
    uniforms.incoming = { value: new T.Vector2() }
    uniforms.side.value = i % 2 ? 1 : -1
    const mat = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `varying vec2 pos;
      void main(){
        pos=position.xy*4.24;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: fragment,
    })
    const mesh = new T.Mesh(geo, mat)
    mesh.name = 'Crystal spill ' + i
    mesh.renderOrder = 38
    mesh.scale.setScalar(4.24 * 1.12)
    mesh.visible = false
    world.add(mesh)
    return mesh
  })
  let prior, after, owner
  const sat = (x) => Math.min(1, Math.max(0, x))
  function draw(g, pair, offset, settings) {
    const w = pair.w,
      age = g.timer - pair.start
    const previous = offset > 0
    const gone = previous ? sat((g.timer - pair.end) / 0.39) : 0
    const used = pair.used
    const pulse = pair.spark
    const t = g.timer
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1,
        q = gap(pair.angle, side)
      const mesh = slots[offset + i],
        u = mesh.material.uniforms
      mesh.visible = true
      bend33(mesh.position.set(q.x, q.y, 0))
      u.incoming.value.set(-q.x, -q.y).normalize()
      u.clock38.value = t
      u.reveal.value = 0.58 + 0.42 * sat(age / 0.24)
      u.live.value = w ? 1 - sat(w.eta / 2.05) : 0
      u.calm.value = settings.calm ? 1 : 0
      u.lite.value = settings.quality === 0 ? 1 : 0
      u.departure.value = gone
      u.hold.value = 0
      u.pulse.value = sat(1 - (t - (pulse[i] ?? -100)) / 0.44)
      u.consumed.value = used ? sat((t - pair.claimAt) / 0.43) : 0
      if (!previous && w)
        for (const p of g.team) {
          if (p.hp <= 0 || p.z >= 1.5 || w.taken37?.[p.slot] || w.side37?.[p.slot] !== side) continue
          u.hold.value = Math.max(u.hold.value, sat((w.hold37?.[p.slot] || 0) / 0.38))
        }
    }
  }
  return (g, settings) => {
    for (const m of slots) m.visible = false
    const b = g?.boss
    if (!b?.crystal || g.phase !== 'run' || b.hp <= 0) {
      prior = after = owner = undefined
      return
    }
    // LAN snapshots replace the boss object. Use the numeric ID and game
    // clock so interpolation, pause and rejoining do not restart the effect.
    const t = g.timer
    if (owner !== b.id || t < (prior?.start ?? 0) || t < (after?.end ?? 0)) prior = after = undefined
    owner = b.id
    const w = b.windows?.[0]
    const angle = w?.angle ?? (tell(b) > 0 ? aperture(b) : undefined)
    if (prior?.angle !== angle) {
      if (prior) {
        after = prior
        after.end = t
      }
      prior = angle == null ? null : { angle, start: t, spark: [] }
    }
    if (after && t - after.end < 0.39) draw(g, after, 2, settings)
    else after = null
    if (prior) {
      prior.w = w
      if (w) {
        for (const p of g.team) {
          const side = w.taken37?.[p.slot]
          if (side && p.resonance37?.side === side) prior.spark[side < 0 ? 0 : 1] = p.resonance37.at
        }
        if (!prior.used && g.team.every((p) => p.hp <= 0 || w.taken37?.[p.slot])) {
          prior.used = true
          prior.claimAt = t
        }
      }
      draw(g, prior, 0, settings)
    }
  }
}
