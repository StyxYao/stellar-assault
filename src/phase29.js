import { bend33 } from './corridor33.js'
// Optical effects share a single batch. Contact anchors use the exact ion
// endpoint (including the final encounter's projected seal offset), never a
// target centre or a forward Z offset that would drift under camera banking.
import * as T from 'three'
import { scaleAt } from './sim.js'
import { adjust } from './rosette.js'

export function phaseBank(root) {
  const capacity = 128,
    plane = new T.PlaneGeometry(2, 2)
  const info = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4)
  plane.setAttribute('phaseData', info.setUsage(T.DynamicDrawUsage))
  const time = { value: 0 },
    motion = { value: 1 }
  const material = new T.ShaderMaterial({
    uniforms: { time, motion },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 phaseData;
      uniform float time;
      varying vec4 effect;
      varying vec2 q;
      void main(){
        q=position.xy;
        effect=phaseData;
        vec4 pos=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        if(phaseData.y<-.5){
          // A negative ID follows an existing impact. Offset in eye space
          // from the same bent, projected anchor, even while banking.
          float i=-phaseData.y;
          float tick=i*.618+time*(2.8+.18*i)+phaseData.z;
          float age=fract(tick);
          float theta=i*2.4+floor(tick)*1.9;
          vec2 dir=vec2(cos(theta),sin(theta));
          float travel=(.72+.28*sin(i*4.))*age;
          vec2 offset=dir*(travel+q.x*(.16-.09*age))+vec2(-dir.y,dir.x)*q.y*.049;
          offset.y-=.16*age*age;
          pos.xy+=offset*phaseData.x;
          effect.w*=(1.-age*age);
        }else pos.xy+=q*phaseData.x;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader: `
      varying vec2 q;
      varying vec4 effect;
      uniform float time,motion;
      float bell(float x){return exp(-x*x);}
      void main(){
        float r=length(q);
        if(r>1.) discard;
        float angle=atan(q.y,q.x+.00001);
        vec3 rgb;
        if(effect.y<-.5){
          float tip=bell((q.x-.42)*3.3);
          float streak=bell(q.y*2.4)*smoothstep(-1.,.4,q.x);
          vec3 heat=mod(-effect.y,3.)<.5?vec3(1.,.39,.065):
            effect.z<.7?vec3(.09,.78,1.):vec3(.95,.29,.73);
          rgb=(heat+vec3(.72,.83,1.)*tip)*streak;
        }else if(effect.y<.5){
          // Expanding contact ring and independently timed hot slag.
          float clock=time+effect.z;
          float phase=fract(clock*3.7);
          float edge=.14+.52*(1.-(1.-phase)*(1.-phase));
          float arc=.5+.5*cos(angle*3.+clock*10.+.72*sin(7.*angle));
          float width=max(.026,fwidth(r)*.66);
          float wave=bell((r-edge+.012*arc)/width)*(1.-phase)*(.31+arc);
          float arcGlow=bell((r-edge)*10.)*arc*arc*(1.-phase);
          float sector=angle*2.864789+.5;
          float seed=fract(sin(floor(sector)*37.2+effect.z)*563.);
          float life=fract(clock*(2.+seed*2.)+seed*7.);
          float stroke=bell((fract(sector)-.5)*17.)*bell((r-(.12+.83*life))*(7.+seed*9.));
          float fire=stroke*(1.-life*life)*motion;
          float slit=exp(-abs(q.y+.11*q.x)*65.-r*3.);
          vec3 tint=effect.z<.7?vec3(.09,.78,1.):vec3(1.,.23,.56);
          vec3 heat=mix(vec3(1.,.92,.61),vec3(1.,.25,.04),life);
          rgb=tint*(wave+.54*arcGlow+slit*1.2+exp(-6.*r)*.69)+heat*fire*2.4+
            vec3(.9,.98,1.)*(2.25*bell(r*10.)+.58*bell(r*4.));
        }else if(effect.y>4.5){
          // Match the three current interruptions and the 163 ms latch.
          float age=effect.z;
          float t=clamp(age/.163,0.,1.);
          float outTime=max(0.,age-.163);
          float u=outTime/.547;
          float flicker=bell((age-.046)*180.)+bell((age-.094)*180.)+bell((age-.126)*180.);
          float segments=smoothstep(.04,.32,abs(sin(angle*4.+t*1.8)));
          float jag=.013*motion*(sin(angle*13.+t*8.)+.53*sin(angle*39.-t*17.));
          float hoop=bell((r+jag-(.62-.49*t*t))*45.)*segments*(1.-.85*flicker*motion);
          float lock=exp(-outTime*11.)*step(.163,age);
          float arc=bell((r-.14-.69*(1.-pow(1.-u,3.)))*48.)*step(.163,age);
          float streak=exp(-abs(q.y)*80.-abs(q.x)*2.6);
          float dust=pow(.5+.5*cos(27.*angle+3.*sin(angle*3.)),32.)
                    *bell((r-.1-.65*sqrt(u))*10.)*motion;
          rgb=vec3(.035,.83,1.)*(hoop*1.6+arc*(.65+segments)+dust*1.7)
            +vec3(.6,1.,.92)*(lock*(exp(-r*7.)*4.+streak*2.)+.22*bell((r-.16)*8.));
          rgb*=1.-smoothstep(.22,1.,u);
        }else{
          // A violet slit opens into two off-axis arcs. On removal the
          // arcs fold inward, leaving a thin horizontal afterimage.
          bool leaving=effect.y>2.5;
          float u=effect.z;
          float radius=leaving?.76*(1.-u*u):.12+.73*(1.-pow(1.-u,3.));
          float s=leaving?-1.:1.;
          vec2 point=q;
          point.x+=.16*point.y;
          float d=length(point*vec2(1.28,1.));
          float a=atan(point.y,point.x+.00001);
          float arcs=pow(.5+.5*cos(3.*a+s*u*8.),2.);
          float outer=bell((d-radius)*42.);
          float inner=bell((d-.83*radius)*64.);
          float rim=outer*(.28+arcs)+inner*(1.-arcs);
          float envelope=leaving?sin(u*3.141593):1.-u;
          float flare=exp(-abs(leaving?q.y:point.x)*54.-r*3.);
          float streak=bell((r-.67*radius)*5.)*pow(.5+.5*cos(a*23.+sin(a*5.)*3.),26.);
          vec3 hue=mod(effect.y,2.)>.5?vec3(.63,.13,1.):vec3(.04,.84,1.);
          rgb=hue*(rim*1.4+outer*.39+bell((d-radius)*9.)*.34+streak*motion)*envelope+
            vec3(.9,.88,1.)*(flare*2.+exp(-8.*r))*envelope;
          if(leaving){
            float shock=1.-pow(1.-u,3.);
            float front=bell((d-.12-.71*shock)*33.);
            float burst=bell((u-.11)*10.);
            float rays=pow(.5+.5*sin(21.*a+4.*cos(3.*a)),18.)*bell((d-.68*shock)*7.);
            rgb+=(hue*(front+1.4*rays)*motion*(1.-u)
                + vec3(.86,.93,1.)*burst*(flare*1.4+bell(d*5.)*2.));
          }
        }
        float brightness=max(max(rgb.r,rgb.g),rgb.b);
        gl_FragColor=vec4(rgb/max(.001,brightness),min(1.,brightness*effect.w)*(1.-smoothstep(.82,1.,r)));
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.InstancedMesh(plane, material, capacity)
  mesh.name = 'phase29'
  mesh.frustumCulled = mesh.visible = false
  mesh.renderOrder = 39
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(mesh)
  const matrix = new T.Matrix4(),
    pos = new T.Vector3(),
    copies = new Map()
  let count = 0,
    frame = 0
  function add(x, y, z, echo, size, kind, u, gain) {
    if (count >= capacity || gain < 0.01) return
    const f = scaleAt(z)
    bend33(adjust(pos.set(x * f, y * f, -z), echo))
    mesh.setMatrixAt(count, matrix.makeTranslation(pos.x, pos.y, pos.z))
    info.setXYZW(count++, size * f, kind, u, gain)
  }
  return {
    induction(x,y,z,age,gain) {
      add(x,y,z,undefined,2.38,5,age,gain)
    },
    contact(x, y, z, echo, radius, color, gain) {
      add(x, y, z, echo, 1.28 + 0.56 * Math.min(1.65, radius), 0, 0.13 * color, gain)
    },
    clone(c, amp) {
      let e = copies.get(c.id)
      if (!e) {
        e = { exit: 0, od: c.od }
        copies.set(c.id, e)
      }
      e.frame = frame
      e.exit = 0
      e.x = c.x
      e.y = c.y
      e.z = c.z
      if (c.age < 0.48) add(c.x, c.y, c.z, undefined, 2.38, c.od ? 2 : 1, c.age / 0.48, amp)
    },
    finish(t, dt, amp, calm, clear = false, sparks = false) {
      if (clear) copies.clear()
      // Derive departures locally so a co-op peer also sees simultaneous
      // expiry, destruction and manual phase cancellation on the right hull.
      for (const [id, e] of copies)
        if (e.frame !== frame) {
          e.exit += dt
          if (e.exit >= 0.34) copies.delete(id)
          else add(e.x, e.y, e.z, undefined, 2.12, e.od ? 4 : 3, e.exit / 0.34, amp)
        }
      // Fill only spare instances after contacts, clone exits and charge
      // pulses. No extra draw call and no loss of critical feedback at cap.
      if (sparks && !calm && !clear) {
        const sources = count
        for (let i = 0; i < sources && count < capacity; i++) {
          if (info.getY(i) !== 0 || info.getW(i) < .6 * amp) continue
          mesh.getMatrixAt(i, matrix)
          for (let j = 1; j <= 12 && count < capacity; j++) {
            mesh.setMatrixAt(count, matrix)
            info.setXYZW(count++, info.getX(i), -j, info.getZ(i), info.getW(i))
          }
        }
      }
      frame++
      motion.value = calm ? 0 : 1
      time.value = calm ? 0.08 : t
      mesh.count = count
      mesh.visible = count > 0
      if (count) {
        for (const a of [info, mesh.instanceMatrix]) {
          a.clearUpdateRanges()
          a.addUpdateRange(0, count * a.itemSize)
          a.needsUpdate = true
        }
      }
      count = 0
    },
  }
}
