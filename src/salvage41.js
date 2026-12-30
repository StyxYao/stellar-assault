// Models for the five witness shots. Fracture planes are built into the
// structure. Rotations below use actual centres of mass, not a common pivot.
import * as T from 'three'
import { Kit } from './models.js'
const carbon = 0x172334,
  blue = 0x82ecff,
  gold = 0xff9942,
  alloy = 0xa5b4bd,
  iron = 0x4a5c71
export const tau = 2 * Math.PI
export function hullSection(aft, convoy) {
  const k = new Kit()
  const sign = aft ? 1 : -1
  k.shell(
    iron,
    aft
      ? [
          [-0.2, 2.5, 0, 1],
          [2, 3.7, 0, 1.35],
          [10, 4.6, 0, 1.2],
          [13, 3.15, 0, 0.8],
        ]
      : [
          [-16, 0.18, 0.16, 0.1],
          [-11, 1.1, 0.12, 0.42],
          [-3, 2.45, 0, 0.91],
          [0, 2.6, 0, 1],
        ],
  )
  for (const side of [-1, 1]) {
    k.plate(
      carbon,
      [
        [0, 0],
        [side * 2.65, 0],
        [side * (aft ? 5.6 : 0.24), sign * 13],
        [0, sign * 13],
      ],
      -0.22,
      0.36,
    )
    for (let i = 0; i < 16; i++) {
      const z = sign * (0.4 + 0.78 * i),
        x = 2.53 + i * (aft ? 0.122 : -0.143)
      k.box(i % 4 === 1 ? alloy : iron, side * x, 0.21, z, aft ? 1.35 : 0.58, 0.84, 0.7, 0.16 * side)
      k.box(blue, side * (x + (aft ? 0.68 : 0.3)), 0.16, z, 0.026, 0.048, 0.61, 0, true)
      k.box(
        i % 3 === 2 ? iron : alloy,
        side * x * 0.61,
        0.96 - (aft ? 0 : i * 0.043),
        z,
        x * 0.41,
        0.14,
        0.71,
        0.23 * -side,
      )
      for (let j = 0; j < 5; j++) {
        const y = 1.1 + 0.14 * Math.cos(j * 4 + i * 9)
        k.box(
          j % 2 ? carbon : iron,
          x * side * (0.23 + j * 0.066),
          y - (aft ? 0 : i * 0.046),
          z,
          0.1,
          0.3,
          0.29 + j * 0.028,
        )
      }
      if (i % 3 === 0)
        k.box(gold, side * x * 0.77, 0.73 - (aft ? 0 : i * 0.04), z, 0.22, 0.043, 0.56, 0, true)
    }
    for (let i = 0; i < 10; i++) {
      const x = side * (0.15 + i * 0.236)
      k.pipe(
        i % 3 === 0 ? gold : carbon,
        x,
        0.3 * Math.cos(i),
        0,
        0.09,
        0.09,
        1 + (i % 3) * 0.3,
        i % 3 === 0,
        6,
      )
    }
    if (convoy) {
      // Swept amber radiators on a relief ship. Each fin stays with its hull.
      for (let j = 0; j < 3; j++) {
        const span = (aft ? 10 : 6) - j * 0.84,
          z = sign * (1.5 + j * 2.06)
        const point = (x, d) => [side * x, z + d]
        k.plate(iron, [point(1, -0.7), point(span, 2.1), point(span, 2.56), point(1, 0.52)], 0.17, 0.42)
        k.plate(
          gold,
          [point(2, -0.41), point(span, 2.07), point(span, 2.19), point(2, -0.16)],
          0.4,
          0.06,
          true,
        )
        k.box(alloy, side * span, 0.22, z + 2.26, 0.35, 0.91, 3)
        k.box(gold, side * span, 0.22, z + 0.74, 0.29, 0.46, 0.15, 0, true)
      }
    }
    if (aft) {
      for (let j = 0; j < 3; j++) {
        const x = side * (0.78 + 1.5 * j)
        k.pipe(carbon, x, 0, 12.24, 0.65, 0.78, 3.3)
        k.pipe(alloy, x, 0, 13.83, 0.59, 0.67, 0.34)
        k.pipe(blue, x, 0, 14.02, 0.49, 0.54, 0.09, true)
        k.pipe(0xf1ffff, x, 0, 14.09, 0.32, 0.33, 0.05, true)
      }
      k.box(alloy, side * 1.3, 1.85, 7, 0.12, 2.1, 0.54, -0.33 * side)
    }
  }
  if (aft) {
    for (let i = 0; i < 4; i++) {
      k.box(iron, 0, 1.42 + i * 0.43, 6 + i * 0.4, 2.41 - i * 0.31, 0.5, 2.84 - i * 0.44)
      k.box(blue, 0, 1.53 + i * 0.43, 4.56 + i * 0.62, 2.26 - i * 0.32, 0.076, 0.05, 0, true)
    }
    for (let i = 0; i < 6; i++) k.box(alloy, 0.22 * i - 0.55, 3.25, 7.4, 0.04, 1 + Math.sin(i * 3) * 0.6, 0.1)
  }
  return k.done()
}
// The two matching repairs share a single machined plate and the same
// crooked bead. A second, thinner branch turns back at the third fastener.
export function repair431() {
  const k = new Kit()
  k.chamfer = true
  k.box(iron, 0, 0, -0.16, 1.88, 0.51, 0.39)
  k.box(carbon, 0, 0, 0.046, 1.76, 0.43, 0.092)
  for (let side of [-1, 1]) {
    k.box(alloy, 0, side * 0.21, 0.081, 1.7, 0.045, 0.054)
    for (let i = 0; i < 5; i++) {
      const x = -0.75 + 0.375 * i
      k.pipe(0x927048, x, side * 0.163, 0.104, 0.047, 0.055, 0.064, false, 6)
      k.pipe(carbon, x, side * 0.163, 0.14, 0.022, 0.022, 0.009, false, 6)
    }
    k.box(iron, side * 0.85, 0, 0.111, 0.118, 0.53, 0.105)
    k.box(blue, side * 0.85, 0.04, 0.166, 0.032, 0.14, 0.018, 0, true)
  }
  const path = [
    [-0.79, -0.04],
    [-0.47, 0.07],
    [-0.31, -0.087],
    [0.11, -0.05],
    [0.26, 0.092],
    [0.54, 0.04],
    [0.79, 0.084],
  ]
  for (const line of [path, [path[4], [0.14, 0.045], [0.02, 0.094]]]) {
    const tube = new T.CatmullRomCurve3(line.map(([x, y]) => new T.Vector3(x, y, 0.137)))
    k.add(new T.TubeGeometry(tube, 30, 0.05, 6, false), 0x9e4529)
    k.add(new T.TubeGeometry(tube, 30, 0.028, 6, false), 0xffb35b, 0, 0, 0.036, 0, 0, 0, true)
  }
  return k.done()
}
export function gateSection() {
  const k = new Kit(),
    span = tau / 8
  for (const [r, t, z, c, l] of [
    [7.46, 0.42, 0, iron, false],
    [6.52, 0.24, 0, alloy, false],
    [6.21, 0.067, 0.2, blue, true],
    [7.98, 0.092, -0.28, gold, true],
    [7.19, 0.058, 0.79, blue, true],
  ]) {
    k.add(new T.TorusGeometry(r, t, 9, 21, span - 0.013), c, 0, 0, z, 0, 0, -span * 0.5 + 0.006, l)
  }
  for (let i = -6; i <= 6; i++) {
    const a = (i * span) / 13,
      x = Math.cos(a),
      y = Math.sin(a)
    const relief = i % 3 === 0
    k.box(relief ? alloy : carbon, x * 7.31, y * 7.31, 0, relief ? 2.45 : 1.48, 0.32, relief ? 1.7 : 1.08, a)
    k.box(iron, x * 7.53, y * 7.53, 0.69, 1.22, 0.23, 0.21, a)
    k.box(relief ? gold : blue, x * 6.78, y * 6.78, 1, relief ? 0.49 : 0.18, 0.073, 0.07, a, true)
    if (relief) k.box(iron, x * 8.7, y * 8.7, 0, 1.46, 0.085, 0.18, a)
  }
  // Service lines and truss-work behind each sector's armour.
  for (let i = -5; i <= 5; i++) {
    const a = (i * span) / 13,
      c = Math.cos(a),
      s = Math.sin(a)
    const part = (r, z, w, h, d, col, lit = false) => k.box(col, r * c, r * s, z, w, h, d, a, lit)
    part(8.06, 0.49, 0.47, 0.35, 0.47, iron)
    part(8.07, 0.746, 0.32, 0.26, 0.06, carbon)
    for (let j = -1; j <= 1; j++) part(8.07 + j * 0.094, 0.79, 0.04, 0.24, 0.041, alloy)
    if (i % 2 === 0) part(6.38, 0.84, 0.14, 0.16, 0.14, gold, true)
    for (const side of [-1, 1]) {
      const r = 7.29 + 0.49 * side
      k.pipe(carbon, r * c, r * s, 0.619, 0.065, 0.08, 0.19, false, 8)
      k.pipe(alloy, r * c, r * s, 0.727, 0.041, 0.041, 0.031, false, 6)
    }
  }
  for (const side of [-1, 1]) {
    const a = side * 0.357
    for (let j = 0; j < 8; j++) {
      const r = 6.46 + j * 0.242
      k.box(j % 2 ? iron : carbon, r * Math.cos(a), r * Math.sin(a), 0.04, 0.19, 0.24, 1.48, a)
      k.box(j % 3 ? alloy : gold, r * Math.cos(a), r * Math.sin(a), 0.81, 0.12, 0.16, 0.06, a, j % 3 === 0)
    }
  }
  const m = k.done()
  m.position.x = -7
  const pivot = new T.Group()
  pivot.add(m)
  return pivot
}
export function cannon() {
  const k = new Kit()
  // Recoil cradle, heat exchangers, armoured horizon and a recessed rail pit.
  // All move in barrel space, behind z=0. The mount extends past the frame.
  k.pipe(carbon, 0, 0, -6.7, 5.4, 7.4, 3.3, false, 24)
  k.pipe(iron, 0, 0, -11, 7.3, 10, 6.2, false, 24)
  k.hoop(gold, 4.34, 0.055, -4.99, true, 56)
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32,
      x = Math.cos(a),
      y = Math.sin(a)
    const thick = i % 4 === 0
    k.box(thick ? alloy : iron, x * 4.03, y * 4.03, -4.86, 2.38, 0.63, thick ? 1.29 : 0.53, a)
    k.box(thick ? blue : gold, x * 4.84, y * 4.84, -4.16, 0.26, 0.16, 0.12, a, true)
    if (thick) {
      k.pipe(iron, x * 2.44, y * 2.44, -2.79, 0.32, 0.46, 4.94)
      k.pipe(carbon, x * 2.44, y * 2.44, -0.28, 0.27, 0.27, 0.4)
      k.pipe(blue, x * 2.44, y * 2.44, -0.04, 0.18, 0.18, 0.12, true)
      k.box(iron, x * 6.74, y * 6.74, -7.41, 4.75, 1, 1.29, a)
    }
  }
  for (let j = 0; j < 7; j++) {
    k.pipe(j % 2 ? alloy : carbon, 0, 0, -j * 0.76, 1.6 + 0.15 * j, 1.48 + 0.14 * j, 0.72)
    k.hoop(blue, 1.55 + 0.15 * j, 0.06, -j * 0.76, true)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      x = Math.cos(a),
      y = Math.sin(a)
    k.box(iron, x * 1.52, y * 1.52, 3.2, 0.63, 0.66, 7.3, a)
    k.box(blue, x * 1.16, y * 1.16, 3.2, 0.1, 0.24, 7.4, a, true)
    for (let j = 0; j < 8; j++) k.box(alloy, x * 1.88, y * 1.88, j * 0.79, 0.24, 0.73, 0.31, a)
  }
  return k.done()
}
// Both lithospheres share a survey pattern. Heat propagates along fault
// lines around the contact normal, leaving the night side almost unlit.
export function moon(sign) {
  return new T.Mesh(
    new T.SphereGeometry(1, 80, 56),
    new T.ShaderMaterial({
      uniforms: { heat: { value: 0 }, side41: { value: sign } },
      vertexShader: `varying vec3 q,n,v;
 void main(){
 q=position;n=normalMatrix*normal;
 vec4 hit=modelViewMatrix*vec4(position,1.);
 v=-hit.xyz;gl_Position=projectionMatrix*hit;
 }`,
      fragmentShader: `varying vec3 q,n,v;
 uniform float side41,heat;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float noise(vec3 p){
 vec3 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
 vec2 s=vec2(1.,0.);
 return mix(mix(mix(hash(p),hash(p+s.xyy),f.x),mix(hash(p+s.yxy),hash(p+s.xxy),f.x),f.y),
 mix(mix(hash(p+s.yyx),hash(p+s.xyx),f.x),mix(hash(p+s.yxx),hash(p+s.xxx),f.x),f.y),f.z);}
 void main(){
 vec3 dir=normalize(n);
 float ridge=noise(q*5.)+.49*noise(q*17.)+.24*noise(q*62.)+.13*noise(q*172.);
 float fissure=pow(1.-min(1.,abs(ridge-.94)*3.7),7.);
 float sun=max(0.,dot(dir,normalize(vec3(-.45,.68,.1))));
 float rim=pow(1.-max(0.,dot(dir,normalize(v))),3.);
 vec3 basalt=mix(vec3(.026,.03,.055),vec3(.55,.48,.44),smoothstep(.81,1.28,ridge));
 float pulse=smoothstep(.2,1.,-side41*q.x)*heat;
 vec3 c=basalt*(sun*1.57+.12)+vec3(.3,.52,.83)*rim*(.22+sun);
 c+=vec3(1.,.19,.025)*((.22+4.*pulse)*fissure+pulse*(.47+rim));
 // The identical mine, landing apron and two beacons are evidence.
 vec2 delta=q.xy-vec2(.19,.27);
 float r=length(delta);
 float visible=smoothstep(.61,.88,q.z);
 float aa=max(fwidth(r),.0007);
 float terraced=r+.004*sin(atan(delta.y,delta.x)*11.)+.007*ridge;
 float terrace=.5+.5*cos(terraced*250.);
 float site=(1.-smoothstep(.135,.135+aa,terraced))*visible;
 c=mix(c,vec3(.023,.012,.016)+vec3(.102,.07,.05)*terrace*step(.037,terraced),site);
 float apron=abs(terraced-.129);
 float roads=min(abs(delta.y),abs(dot(delta,vec2(.81,.59))));
 float markings=1.-smoothstep(.0015,.0015+aa,min(apron,roads+.17*step(.189,r)));
 float beacon=exp(-length(delta-vec2(.115,0.))*107.)+exp(-length(delta-vec2(-.115,0.))*107.);
 vec2 cell=floor(delta*137.);
 float block=step(.48,hash(vec3(cell,3.)))*step(.08,r)*step(r,.14);
 c+=visible*(vec3(.69,.31,.059)*(markings*.62+block*.87)+vec3(.1,1.,1.)*beacon*2.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
}
