import * as T from 'three'

// The world caches a blueprint per obstacle type. Copies share geometry and
// materials but must not inherit another discharge's clock or warning radius.
class StormMesh extends T.Mesh {
  onBeforeRender(renderer, scene, camera, geometry, material) {
    material.uniforms.state.value.copy(this.parent.discharge)
    material.uniformsNeedUpdate = true
  }
}
function part(root, name, geometry, vertexShader, fragmentShader, transparent = false) {
  const mesh = new StormMesh(
    geometry,
    new T.ShaderMaterial({
      transparent,
      depthWrite: !transparent,
      uniforms: { state: { value: new T.Vector4() } },
      vertexShader: 'uniform vec4 state;\n' + vertexShader,
      fragmentShader: 'uniform vec4 state;\n' + fragmentShader,
    }),
  )
  mesh.name = name
  root.add(mesh)
  return mesh
}

// One draw for the opposed electrodes, each built from a terminated quartz
// column and six satellite shards. Barycentrics pick out polished facet edges.
function electrodes() {
  const pos = [],
    edge = []
  const tri = (a, b, c) => {
    pos.push(...a, ...b, ...c)
    edge.push(1, 0, 0, 0, 1, 0, 0, 0, 1)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const az = (j * Math.PI) / 3,
        r = j ? 0.22 : 0.62
      const point = (i, h, w) => {
        const a = az * 0.25 + (i * Math.PI) / 3
        const spread = j ? 0.37 + 0.17 * h : 0
        return [
          Math.cos(az) * spread + w * r * Math.cos(a),
          s * (4.17 + h + (j ? 0.54 + 0.17 * Math.cos(j * 4) : 0)),
          Math.sin(az) * spread + w * r * Math.sin(a),
        ]
      }
      const tip = point(0, 0, 0),
        cap = point(0, j ? 2.9 : 4.4, 0)
      const ring = (i, outer) => point(i, outer ? (j ? 2.18 : 3.36) : j ? 0.71 : 1.27, outer ? 0.84 : 1)
      for (let k = 0; k < 6; k++) {
        const a = ring(s * k, false),
          b = ring(s * (k + 1), false),
          c = ring(s * k, true),
          d = ring(s * (k + 1), true)
        tri(tip, a, b)
        tri(a, c, b)
        tri(c, d, b)
        tri(d, c, cap)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('facet', new T.Float32BufferAttribute(edge, 3))
  return geo
}

export function buildStorm(root) {
  part(
    root,
    'geodes',
    electrodes(),
    `
    attribute vec3 facet;
    varying vec3 view, p, bary;
    void main(){
      bary=facet; p=position;
      vec4 v=modelViewMatrix*vec4(p,1.);
      view=-v.xyz;
      gl_Position=projectionMatrix*v;
    }`,
    `
    varying vec3 view,p,bary;
    void main(){
      vec3 n=normalize(cross(dFdx(view),dFdy(view)));
      float rim=pow(clamp(1.-abs(dot(n,normalize(view))),0.,1.),2.);
      float h=abs(p.y)-4.17;
      float edge=min(min(bary.x,bary.y),bary.z);
      float cut=1.-smoothstep(.0,max(.009,fwidth(edge)),edge);
      float seam=pow(abs(sin(21.*h+7.*p.x+4.*p.z)),16.);
      float front=exp(-5.*abs(h-3.3+3.3*fract(state.x*.58)));
      vec3 col=mix(vec3(.039,.008,.11),vec3(.18,.06,.6),abs(n.x));
      col+=vec3(.27,.09,.59)*(rim+seam*.46+front*.5);
      col+=vec3(.29,.53,.95)*cut*(.67+front+state.y);
      col+=vec3(.35,.62,1.)*exp(-1.5*h)*(1.65+state.y*2.);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
  )
  // A subdivided sheet evaluates the jagged channel in the vertex shader.
  // X is measured in hit radii. The two outer filaments meet the trunk
  // between successive forks and stay inside the true collision corridor.
  part(
    root,
    'discharge',
    new T.PlaneGeometry(2.32, 9, 1, 144),
    `
    varying vec2 p;
    varying vec3 path;
    varying vec2 filament;
    float hash(float a){
      a=fract(a*.1031);
      a*=a+33.33;
      return fract(a*(a+a))*2.-1.;
    }
    float samplePath(float v,float tick){
      float a=floor(v)+tick*173.;
      return mix(hash(a),hash(a+1.),fract(v));
    }
    float crack(float v,float tick){
      float advance=smoothstep(.55,1.,fract(state.x*10.));
      return mix(samplePath(v,tick),samplePath(v,tick+1.),advance);
    }
    void main(){
      p=position.xy;
      float v=(p.y+4.17)*.1199;
      float tick=floor(state.x*10.);
      float tip=smoothstep(.0,.079,min(v,1.-v));
      float trunk=tip*(.29*crack(v*15.,tick)+.15*crack(v*42.,tick)+.081*crack(v*106.,tick));
      // The secondary leaders split off at different heights, and fade
      // before reaching their full length rather than closing a regular loop.
      vec2 phase=fract(vec2(3.7*v,5.2*(1.-v))+.21);
      vec2 fork=smoothstep(vec2(.0),vec2(.84),phase)*tip;
      filament=(1.-smoothstep(vec2(.42),vec2(.84),phase))*tip;
      path=vec3(trunk,mix(trunk,.66+.18*crack(v*64.,tick+2.),fork.x),
        mix(trunk,-.59+.24*crack(v*91.,tick-3.),fork.y));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    `
    varying vec2 p;
    varying vec3 path;
    varying vec2 filament;
    float gaussian(float x){return exp(-x*x);}
    void main(){
      float charge=state.y;
      float x=abs(p.x), h=abs(p.y);
      float taper=1.-smoothstep(4.17,4.5,h);
      vec3 d=abs(p.x-path);
      float width=.071+.053*charge;
      float core=gaussian(d.x/width);
      float corona=gaussian(d.x*3.4);
      float fork=max(gaussian(d.y*22.)*filament.x,gaussian(d.z*26.)*filament.y);
      float surge=gaussian((h-4.17+4.17*fract(state.x*1.4))*4.);
      float tip=gaussian(length(vec2(x,h-4.17))*3.7);
      // When a strike draws close, turn the boundary from pale amber to orange.
      float edge=gaussian((x-1.)/max(.032,fwidth(x)*.8))*(.46+.54*smoothstep(-.18,.12,sin(10.*h-state.x*9.)));
      vec3 rgb=vec3(.34,.034,.89)*(.45+.5*corona);
      rgb+=vec3(.17,.55,1.)*fork;
      rgb+=vec3(.97,1.4,1.6)*(core*(1.55+.77*charge+surge)+tip*2.);
      rgb=mix(rgb,mix(vec3(1.6,.63,.19),vec3(1.95,.145,.036),charge),edge);
      float field=(1.-smoothstep(.92,1.,x))*(.094+.114*charge);
      float alpha=field+core+.65*corona+.65*fork+tip+.86*edge;
      gl_FragColor=vec4(rgb,clamp(alpha,0.,1.)*taper);
      #include <colorspace_fragment>
    }`,
    true,
  )
}
export function updateStorm(root, b, calm) {
  root.discharge ??= new T.Vector4()
  const charge = T.MathUtils.smoothstep(b.total - b.t, b.total - 1.3, b.total - 0.12)
  root.discharge.set(calm ? 0 : b.total - b.t, charge, 0, 0)
  root.children[1].scale.x = b.r
}
