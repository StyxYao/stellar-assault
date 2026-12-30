import { bytes431 } from './bytes431.js'
import * as T from 'three'

// One bevelled blade, exported by forge/corona29.py via Bob and Blender. Coordinates are already in
// heart space. All three nested gears share one draw and one sweep of light.
export function iris27() {
  const raw = new Int16Array(
    bytes431(ASSETS.corona29.split(',')[1]).buffer,
  )
  const p = [],
    slots = []
  for (let i = 0; i < raw.length; i += 4) {
    p.push(raw[i] / 3200, raw[i + 1] / 3200, raw[i + 2] / 3200)
    slots.push(raw[i + 3])
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('alloy', new T.Float32BufferAttribute(slots, 1))
  const u = {
    fold30: { value: 0 },
    time: { value: 0 },
    burn: { value: 0 },
    drive: { value: 0 },
    twist: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: u,
    vertexShader: `attribute float alloy;uniform float twist,fold30;
    varying vec3 P,V;varying float slot;
    void main(){
      vec4 blade=instanceMatrix*vec4(position,1.);
      float arc=twist*smoothstep(2.,12.,length(blade.xy));
      blade.xy=mat2(cos(arc),sin(arc),-sin(arc),cos(arc))*blade.xy;
      // The outer teeth come over the edge of the petals, but stay
      // behind the five seals. Keep the centre of the disc unobstructed.
      float crest30=smoothstep(3.7,6.9,length(blade.xy));
      float raised30=gl_InstanceID>=18 ? (gl_InstanceID%2==0 ? 3.74 : 2.25) : (gl_InstanceID>=6 ? 1.65 : .47);
      blade.z+=fold30*crest30*raised30;
      V=(modelViewMatrix*blade).xyz;
      P=position;slot=alloy;gl_Position=projectionMatrix*vec4(V,1.);
    }`,
    fragmentShader: `varying vec3 P,V;varying float slot;
    uniform float time,burn,drive;
    void main(){
      vec3 n=normalize(cross(dFdx(V),dFdy(V))), eye=normalize(V);
      vec3 ray=reflect(eye,n);
      float r=P.x, phase=fract(r*.13-time*.58);
      float band=dot(ray,normalize(vec3(.37,.9,.25)))+.08*sin(time+r);
      float hot=pow(abs(sin(6.1*band+.26*time)),22.);
      float strip=.014/(.011+abs(band+.39));
      vec3 blue=mix(vec3(.018,.31,1.3),vec3(1.35,.09,.021),burn);
      float iridescence=smoothstep(3.8,7.,r)*burn;
      blue=mix(blue,vec3(.13,.65,1.38),iridescence*.87);
      vec3 key=vec3(1.5,.74,.23);
      vec3 ice=vec3(.48,.78,1.12);
      vec3 alloy=slot<.5?ice:slot<1.5?blue*.73:slot<2.5?key:ice*.27;
      float edge=pow(1.-abs(dot(n,eye)),2.);
      vec3 c=alloy*(.006+.069*band*band+.3*hot+strip+edge*.59);
      c+=mix(blue,key,smoothstep(.3,.9,ray.x))*(.11+.72*drive)*pow(1.-phase,5.);
      if(slot>3.5)c=(slot>4.5?key:blue)*(.24+drive+1.42*pow(1.-phase,4.));
      c+=ice*pow(max(0.,dot(ray,normalize(vec3(-.6,.8,.12)))),64.)*2.;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  })
  const mesh = new T.InstancedMesh(geo, mat, 42),
    pose = new T.Object3D()
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.userData.update = (t, dark, heat, pulse, opts, exposed, warp, age = 0) => {
    const shock = Math.min(1, Math.max(0, (age - 0.34) * 1.92))
    const impact = opts.calm ? 0 : Math.exp(-(((warp - 6.48) / 0.28) ** 2))
    u.fold30.value=dark*(1-exposed)*(1-shock)
    u.time.value = t
    u.twist.value = dark * (1.22 + 0.16 * Math.sin(t * 1.33) - exposed * 1.52 - 0.48 * heat)
    u.burn.value = 0.84 * dark + 0.16 * heat
    u.drive.value = shock * (1 - shock) * 3.5 + 0.36 * pulse + heat + impact
    let n = 0
    for (let layer = 0; layer < 3; layer++) {
      if (layer === 2 && !opts.quality) continue
      const blades = 6 << layer,
        hand = layer === 1 ? -1 : 1
      const spin = hand * (t * [0.32, 0.157, 0.085][layer] + dark * (layer + 1) * 1.57) + layer * 0.34
      const breath = Math.sin(t * 1.76 - layer * 1.3)
      const length =
        [0.65, 0.97, 1.15][layer] * (1 + 0.036 * breath + 0.045 * pulse + 0.18 * impact - 0.14 * heat)
      // Six front claws clasp the stone even as the outer petals spread.
      const radius = layer === 0 ? dark * .19 + exposed * .07 : dark * (1.1 - layer * 0.52) + exposed * (layer - 0.6) * 1.42
      const lean =
        0.07 * breath - 0.065 * heat + dark * (0.19 - 0.14 * layer) + exposed * (layer - 1) * 0.38
      for (let k = 0; k < blades; k++) {
        const f = 1 << layer
        const delta = ((k % f) - (f - 1) / 2) / f
        const a = spin + (k * Math.PI * 2) / blades - dark * delta * 0.78
        const tooth =
          layer === 0 ? 1 : layer === 1 ? 0.84 + 0.22 * (k % 2) : 0.68 + 0.37 * Number(k % 4 === 0)
        const width = 1 - dark * 0.38
        const start = 0.24 + layer * 0.08 + (k % 3) * 0.058
        const fly = Math.max(0, age - start) * (opts.calm ? 0.51 : 1)
        const reach = radius + fly * fly * (6.5 + 4.4 * Math.sin(k * 4.82))
        const fade = 1 - T.MathUtils.smoothstep(age, opts.calm ? 0.48 : 0.87, 1.9)
        pose.rotation.set(
          hand * (0.33 + 0.25 * breath + dark * 0.48 + exposed * 0.55),
          lean + fly * Math.cos(k * 4.6) * 1.67,
          a + fly * hand * 0.68,
          'ZYX',
        )
        pose.position.set(
          reach * Math.cos(a),
          reach * Math.sin(a),
          fly * Math.cos(k * 2.71) * 7 + 1.17 - layer * 1.57 + 0.15 * breath + (layer === 0 ? .75 * dark : 0),
        )
        pose.scale.set(length * tooth, (1.15 - layer * 0.26) * width, length)
        pose.scale.multiplyScalar(Math.max(0.0001, fade))
        pose.updateMatrix()
        mesh.setMatrixAt(n++, pose.matrix)
      }
    }
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
  }
  return mesh
}

// One translucent plane on the same optical axis. Its expanding caustic
// marks the merger and the collapse, never a live damage window.
export function eventHorizon() {
  const u = { age: { value: 0 }, hueMix: { value: 0 } }
  const draw = new T.Mesh(
    new T.PlaneGeometry(48, 48),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.AdditiveBlending,
      uniforms: u,
      vertexShader: `varying vec2 p;
    void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float age,hueMix;varying vec2 p;
    void main(){
      float t=age,r=length(p),a=atan(p.y,p.x);
      float k=1.-(1.-t)*(1.-t);
      float radius=.023+.96*k;
      float d=r-radius*(1.+.012*cos(24.*a+t*7.));
      float arc=.003/(abs(d)+.002);
      float film=pow(max(0.,cos(a*18.+sin(7.*a)*2.+r*6.)),5.);
      float spray=pow(max(0.,cos(a*134.+7.*sin(a*43.))),18.);
      vec3 hot=vec3(1.25,.39,.07),cold=vec3(.048,.53,1.36);
      vec3 tint=mix(hot,cold,hueMix);
      vec3 light=arc*tint*(.38+film)+mix(cold,hot,hueMix)*exp(-165.*abs(d+.024))*.36;
      light+=tint*(.6*film+.9*spray)*exp(-14.*abs(d))*(1.-k);
      light+=vec3(.83,.91,1.)*exp(-r*11.-t*6.)*2.;
      light+=tint*exp(-abs(p.y)*245.-abs(p.x)*2.6-t*4.);
      // The merger shock front passes around the shadow, never over it.
      light *= mix(smoothstep(.031,.05,r),1.,hueMix);
      gl_FragColor=vec4(light,(1.-smoothstep(.22,1.,t))*smoothstep(0.,.025,t)*(1.-smoothstep(.89,1.,r)));
      #include <colorspace_fragment>
    }`,
    }),
  )
  draw.frustumCulled = false
  draw.renderOrder = 35
  draw.userData.update = (t, death, calm) => {
    draw.visible = !calm && t > 0 && t < 1
    u.age.value = t
    u.hueMix.value = death ? 1 : 0
  }
  return draw
}
