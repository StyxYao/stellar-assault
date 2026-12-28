// One pooled draw. Project at the actual hit coordinate, including the banking
// trajectory. The opaque cockpit and distant armour have different depths,
// so the corona itself is a camera-facing overlay, gated by the combat state.
import * as T from 'three'
export function strikeBank(world) {
  const capacity = 10
  const geom = new T.PlaneGeometry(1, 1)
  const seeds = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
  geom.setAttribute('flareParams', seeds.setUsage(T.DynamicDrawUsage))
  const clock = { value: 0 }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: T.AdditiveBlending, premultipliedAlpha: true,
    uniforms: { clock },
    vertexShader: `
      uniform float clock;
      attribute vec4 flareParams;
      varying vec2 q;
      varying vec4 phase;
      void main(){
        q=uv*2.-1.;
        phase=vec4((clock-flareParams.x)/.245,flareParams.yzw);
        vec4 eye=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        eye.xy+=q*phase.y;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec2 q;
      varying vec4 phase;
      void main(){
        float t=phase.x,r=length(q);
        if(t<0.||t>=1.||r>1.)discard;
        float a=atan(q.y,q.x+.00001)+phase.w;
        float shock=.085+.76*(2.-t)*t;
        float glint=exp(-abs(q.y+.125*q.x)*76.-r*3.5);
        vec3 hue;
        float light;
        // This is a flare on armour. No solid silhouettes or closed
        // boundaries that could be read as a hostile mine or safe zone.
        if(phase.z<.5){
          // Rail penetrator: paired fissures and a long, narrow shear.
          hue=vec3(.56,1.,.14);
          float slash=abs(q.y+.15*q.x);
          float split=abs(slash-.09*(1.-r)*shock);
          light=exp(-split*66.-r*2.4)+glint;
        }else if(phase.z<1.5){
          // Shield: short fractured facets, no incandescent fracture.
          hue=vec3(.07,.83,1.);
          float sector=mod(a,1.047198)-.523599;
          float edge=abs(r*cos(sector)-shock*.8);
          light=exp(-edge*49.)*(1.-smoothstep(.1,.42,abs(sector)));
        }else if(phase.z<2.5){
          // The ion endpoint already has a continuous hotspot. Add only
          // three short corkscrew filaments during the sampled hit.
          hue=vec3(.67,.28,1.);
          float coil=.5+.5*cos(3.*a+6.*r-4.*t);
          light=pow(coil,7.)*exp(-abs(r-shock*.74)*6.);
        }else if(phase.z<3.5){
          // Missile: jagged pressure front trailed by heavy slag.
          hue=vec3(1.,.31,.034);
          float eddy=sin(7.*a+2.*t);
          float front=shock*(.81+.16*eddy);
          float foam=.5+.5*cos(17.*a+eddy);
          light=exp(-abs(front-r)*28.)*foam+pow(foam,9.)*exp(-abs(.79*front-r)*9.);
        }else{
          // Scatter: three pairs of divergent copper cuts.
          hue=vec3(1.,.17,.08);
          float fork=.5+.5*cos(6.*a);
          light=pow(fork,12.)*exp(-abs(r-shock*.65)*5.)+glint*.39;
        }
        vec3 col=hue*(light*1.47+exp(-r*5.)*.55)+vec3(1.,.92,.8)*exp(-r*14.)*2.7;
        // The sky is composited below the transparent scene. Keep additive RGB
        // energy, but never write an opaque disc with a faint or fading wave.
        vec3 energy=col*(1.-t)*(1.-t)*smoothstep(0.,.15,1.-r);
        float coverage=min(1.,max(energy.r,max(energy.g,energy.b))*.43);
        gl_FragColor=vec4(energy,coverage);
        #include <colorspace_fragment>
      }`,
  })
  const bank = new T.InstancedMesh(geom, mat, capacity)
  bank.count = 0
  bank.instanceMatrix.setUsage(T.DynamicDrawUsage)
  bank.frustumCulled = false
  bank.visible = false
  bank.renderOrder = 41
  const placement = new T.Matrix4()
  world.add(bank)
  let serial = 0,
    deadline = 0,
    ready = -1
  return {
    impact(o, f) {
      const t = clock.value
      if (t < ready) return
      ready = t + (o.ion ? 0.082 : 0.046)
      const slot = serial++ % capacity
      bank.count = Math.min(serial, capacity)
      bank.setMatrixAt(slot, placement.makeTranslation(o.x * f, o.y * f, -o.z))
      seeds.setXYZW(
        slot,
        t,
        f * (o.missile ? 2.14 : o.critical ? 1.78 : 1.32),
        o.guarded ? 1 : o.ion ? 2 : o.missile ? 3 : o.weapon30 === 1 ? 4 : 0,
        serial * 2.4,
      )
      bank.instanceMatrix.needsUpdate = seeds.needsUpdate = true
      deadline = t + 0.245
    },
    tick(dt, clear) {
      clock.value += dt
      bank.visible = clock.value < deadline
      if (clear || !bank.visible) {
        bank.count = serial = 0
        bank.visible = false
        deadline = 0
        ready = -1
      }
    },
  }
}
