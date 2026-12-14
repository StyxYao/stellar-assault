import * as T from 'three'
// A split triangular lattice in five winding sheets. Several scales of folded
// internal structure are evaluated on each face, with a pixel footprint cut-off.
export function crown() {
  const root = new T.Group(),
    points = [],
    bary = [],
    classes = [],
    centers = [],
    normals = []
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const face = (p, q, r, o, id, level) => {
    const n = q.clone().sub(p).cross(r.clone().sub(p)).normalize()
    if (n.dot(p.clone().sub(o)) < 0) n.negate()
    for (const v of [p, q, r]) {
      points.push(...v)
      normals.push(...n)
      centers.push(...o)
      classes.push(id, level)
    }
    bary.push(1, 0, 0, 0, 1, 0, 0, 0, 1)
  }
  function crystal(o, w, id, level, angle, tilt) {
    const verts = [
      [1, 1, 1],
      [-1, -1, 1],
      [-1, 1, -1],
      [1, -1, -1],
    ].map(([x, y, z]) =>
      V(x * w, y * w * 1.2, z * w * 0.91)
        .applyEuler(new T.Euler(tilt, 0.31 * id, angle, 'ZXY'))
        .add(o),
    )
    for (let j = 0; j < 4; j++) face(verts[j], verts[(j + 1) % 4], verts[(j + 2) % 4], o, id, level)
    if (level > 0)
      for (const v of verts) {
        const next = o.clone().lerp(v, 1.01)
        crystal(next, w * 0.421, id, level - 1, angle + 0.21, tilt + 0.17)
      }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4 - 0.25
    for (let j = 0; j < 6; j++) {
      const b = a + 0.145 * j,
        r = 2.63 + j * 0.94
      crystal(
        V(r * Math.cos(b), r * Math.sin(b), -1.44 - 0.4 * j + 0.67 * Math.sin(j + i)),
        1.92 - j * 0.249,
        i,
        j < 3 ? 3 : 2,
        b + 0.38,
        j * 0.24 + 0.6,
      )
    }
    // A stream of ever smaller duplicates lifted out of the main plane.
    for (let j = 0; j < 62; j++) {
      const b = a + 1.1 + j * 0.06,
        r = 8.1 - j * 0.081
      crystal(
        V(r * Math.cos(b), r * Math.sin(b), -4.1 - 0.32 * j),
        0.44 * Math.pow(0.948, j) + 0.07,
        i,
        0,
        b + j * 0.16,
        0.52 * j,
      )
    }
  }
  const geo = new T.BufferGeometry()
  for (const [name, arr, n] of [
    ['position', points, 3],
    ['normal', normals, 3],
    ['pivot', centers, 3],
    ['bary', bary, 3],
    ['code', classes, 2],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(arr, n))
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      phase: { value: 0 },
      heat: { value: 0 },
      flash: { value: 0 },
      shorn: { value: 0 },
      tier: { value: 1 },
    },
    vertexShader: `attribute vec3 pivot,bary;attribute vec2 code;
 uniform float phase,heat,shorn;
 varying vec3 cell,N,E,world; varying vec2 info;
 mat2 R(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
 float h=phase*.54+code.x*1.256;float r=length(pivot.xy);
 vec3 center=pivot;
 float turn=.15*sin(h+.64*r)+.12*shorn+heat*.27*sin(h*2.);
 center.xy=R(turn)*center.xy*(1.+.063*sin(h+phase)+.085*shorn);
 center.z+=sin(r*.56-phase*.68+code.x)*.93;
 vec3 m=position-pivot,n=normal;
 float twist=turn+.46*sin(h+.71*r);
 m.xz=R(twist)*m.xz;n.xz=R(twist)*n.xz;
 m.xy=R(turn)*m.xy;n.xy=R(turn)*n.xy;
 vec3 p=center+m*(1.-.15*shorn);
 vec4 view=modelViewMatrix*vec4(p,1.);
 E=-view.xyz;N=normalMatrix*n;cell=bary;world=p;info=code;
 gl_Position=projectionMatrix*view;}`,
    fragmentShader: `varying vec3 cell,N,E,world;varying vec2 info;uniform float phase,heat,flash,shorn,tier;
 void main(){
 vec3 n=normalize(N),e=normalize(E);vec3 uv=cell;
 float w=max(.0001,max(fwidth(uv.x),max(fwidth(uv.y),fwidth(uv.z))));
 float rim=pow(1.-abs(dot(n,e)),3.);
 float d=min(uv.x,min(uv.y,uv.z));
 float edge=1.-smoothstep(.002,w*.72+.003,d);
 float voids=0.,seam=0.;
 for(int i=0;i<7;i++){
 float f=float(i);
 if(f>3.+tier*1.5||w>.29)break;
 float a=max(uv.x,max(uv.y,uv.z))-.5;
 if(a<0.){voids=1.-.1*f;seam=(1.-smoothstep(.002,.004+w*.68,-a))*(1.-.13*f);break;}
 uv=uv*2.-step(vec3(.5),uv);w*=2.;
 }
 float k=sin(info.x*4.74+info.y*1.56+.73*length(world.xy)-phase*1.48);
 float lit=pow(abs(dot(n,normalize(vec3(-.45,.73,.52)))),4.);
 float glint=pow(abs(dot(n,normalize(e+vec3(-.51,.72,.13)))),25.);
 vec3 fire=mix(vec3(1.,.072,.009),vec3(.48,.12,1.),.18+.18*k);
 fire=mix(fire,vec3(1.,.055,.012),heat*.82);
 vec3 shell=vec3(.009,.005,.022)+vec3(.24,.115,.06)*lit+vec3(.75,.6,.37)*glint+rim*fire*.53;
 vec3 c=mix(shell,vec3(.005,.002,.016),voids)+fire*(.32+pow(.5+.5*k,4.))*(seam*.81+edge*.45)+vec3(1.,.61,.25)*smoothstep(.81,.99,k)*(.13+edge*.8);
 c+=flash*vec3(.43,.11,.04);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  })
  const lattice = new T.Mesh(geo, mat)
  lattice.name = 'fold'
  root.add(lattice)
  // Nested, open diamond frames around the singularity. The reactor stays visible.
  for (let j = 0; j < 4; j++) {
    const frame = new T.Mesh(
      new T.TorusGeometry(1.67 + 0.31 * j, 0.03 + 0.012 * j, 4, 4).toNonIndexed(),
      new T.MeshBasicMaterial({ color: j % 2 ? 0xffb267 : 0xf1544f }),
    )
    frame.name = 'seal' + j
    frame.position.z = 0.8 - j * 0.41
    root.add(frame)
  }
  return root
}
export function fold(m, clock, guard, heat, flash, opts) {
  const mesh = m.getObjectByName('fold')
  if (!mesh) return
  const u = mesh.material.uniforms,
    t = clock * (opts.calm ? 0.17 : 1)
  u.phase.value = t
  u.shorn.value = 1 - guard / 5
  u.heat.value = heat ? 1 : 0
  u.flash.value = flash && !opts.calm ? 0.31 : 0
  u.tier.value = opts.quality ?? 1
  for (let j = 0; j < 4; j++) {
    const frame = m.getObjectByName('seal' + j)
    frame.rotation.set(
      0.43 * Math.cos(t * 0.72 + 0.42 * j),
      0.49 * Math.sin(t * 0.81 + 0.43 * j),
      t * (j % 2 ? -0.31 : 0.21) + j * 0.23,
    )
  }
}
