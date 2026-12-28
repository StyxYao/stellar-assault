import * as T from 'three'

// One mesh per nozzle. Concentric streamlines contract and open at each shock cell.
// Local +Z points aft. The throat stays at the origin, including during a boost.
const plume = new T.CylinderGeometry(0.028, 0.162, 1, 16, 32, true)
plume.translate(0, 0.5, 0).rotateX(Math.PI / 2)
export function exhaust(color, side, vector) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      tint: { value: new T.Color(color) },
      drive: { value: 0.42 },
      flow26: { value: -1 },
      phase: { value: side * 3.1 },
      alpha: { value: 1 },
    },
    vertexShader: `
    uniform float phase,drive,flow26;
    varying vec2 coord;
    varying float edge;
    void main(){
      coord=uv;
      vec3 p=position;
      float z=uv.y;
      // Resolved shock front and high-frequency combustion travel separately.
      float nozzle=step(0.,flow26);
      float node=mix(sin(22.*z-.66*phase),.77*sin(22.*z-flow26)+.23*sin(29.*z-phase),nozzle);
      p.xy*=.85+.20*drive+.23*node*(1.-z);
      p.xy+=vec2(sin(phase*.58-13.*z),cos(phase*.41-17.*z))*.031*z*z;
      p.z*=drive;
      if(flow26>=0.){
        float lobe=sin(50.26548*uv.x+17.*z-2.*flow26);
        p.xy*=1.+z*(.16*lobe+.21*sin(z*32.-flow26));
        p.z+=.14*z*z*lobe;
      }
      vec4 mv=modelViewMatrix*vec4(p,1.);
      edge=clamp(dot(normalize(-mv.xyz),normalize(normalMatrix*normal)),0.,1.);
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader: `
    uniform vec3 tint;
    uniform float phase,drive,alpha,flow26;
    varying vec2 coord;
    varying float edge;
    void main(){
      float z=coord.y;
      float fine=sin(50.26548*coord.x+sin(24.*z-phase));
      float pulse=pow(max(0.,cos(22.*z-.66*phase+1.35)),6.);
      float fuel=pow(max(0.,1.-z),.87)*(.64+.52*pulse+.15*fine);
      vec3 gas=mix(tint*1.12,vec3(.89,.96,1.),clamp(.48*pulse+exp(-6.*z),0.,1.));
      if(flow26>=0.){
        float cell=22.*z-flow26+1.35;
        float crest=pow(max(0.,cos(cell)),4.);
        float seam=pow(.5+.5*sin(coord.x*75.398+z*18.-2.*flow26),5.);
        float filaments=.5+.5*cos(43.*z-2.*flow26+seam);
        fuel=pow(1.-z,.7)*(.49+.41*crest+.42*seam*filaments+.13*fine+.17*pulse);
        gas=mix(tint*1.41,vec3(.83,.96,1.),min(1.,exp(-6.*z)+.43*crest+.29*seam));
      }
      gl_FragColor=vec4(gas*(.95+drive*.43),alpha*fuel*(.42+.58*edge));
      #include <colorspace_fragment>
    }`,
  })
  const m = new T.Mesh(plume, mat)
  m.name = 'exhaust'
  m.position.set(side * 0.65, 0, vector ? 1.745 : 1.62)
  m.frustumCulled = false
  return m
}
export function burn(m, p, t, dt, calm) {
  const rush = p && p.dash > 0.84,
    od = p && p.odT > 0
  // Only advance the hangar plasma. Foils, combat thrust and reduced motion keep real time.
  const speed = !p && !calm ? 500 : 1
  const jetTime = t * speed
  const idle = calm
    ? 1.38
    : 1.46 + 0.34 * Math.sin(jetTime * 3.4) + 0.58 * Math.pow(0.5 + 0.5 * Math.sin(jetTime * 2.7), 7)
  const length = p ? (rush ? 2.7 : od ? 1.94 : p.roll ? 1.78 : 1.28) : idle
  for (const part of m.children) {
    if (part.name === 'nozzleLight') {
      const ripple = calm ? 0 : 0.11 * Math.sin(jetTime * 17 + part.position.x)
      part.scale.setScalar((p?.cloak > 0 ? 0.38 : 1) * (0.65 + length * 0.39 + ripple))
    }
    if (part.name === 'exhaust') {
      const u = part.material.uniforms
      const phase = jetTime * (calm ? 4 : 23) + part.position.x * 3.8
      u.phase.value = phase
      // Carrier runs at 500x. Keep the travelling bands legible at 30/60 Hz.
      u.flow26.value = !p && !calm ? (t * 32.6 + part.position.x * .37) % (2*Math.PI) + 2*Math.PI : -1
      u.drive.value = T.MathUtils.damp(
        u.drive.value,
        length * (1 + (calm ? 0.008 : 0.042) * Math.sin(phase)),
        21 * speed,
        dt,
      )
      u.alpha.value = p?.cloak > 0 ? 0.29 : 1
    }
    if (!p && part.name === 'foil' && m.name === 'Vector18')
      part.rotation.x = 0.075 * Math.sin(1.83 * t + part.position.x * 0.22)
  }
}
