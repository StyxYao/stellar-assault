import {continuous43,tracking43,localTime43} from './splice43.js'
import { breakers, rewind, canopy, propulsion } from './fault42.js'
import * as T from 'three'
import { duration41 } from './witness41.js'
import { hullSection, repair431, gateSection, cannon, moon, tau } from './salvage41.js'
import { ease36 as ease } from './transit36.js'
import { freighter } from './models.js'
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const { sin, cos, exp, max, min } = Math
const hot = 0xff7d24,
  ice = 0x57deff
const accents = [ice, 0x8b8aff, hot, 0xffcf67, 0xae81ff]
function place(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
function lance(parent, color, opacity, tail=false) {
  // Through-shot only. Hollow, narrowing, the last third dissolves into space.
  const tube = new T.CylinderGeometry(tail ? .025 : 1, 1, 1, 14, tail ? 16 : 1, true)
  if(tail){
    const pos=tube.attributes.position, rgba=new Float32Array(pos.count*4)
    for(let i=0;i<pos.count;i++){
      const y=pos.getY(i)+.5
      rgba.set([1-.82*y,1-.36*y,1,1-ease((y-.34)/.66)],i*4)
    }
    tube.setAttribute('color',new T.BufferAttribute(rgba,4))
  }
  const o = place(
    parent,
    new T.Mesh(
      tube,
      new T.MeshBasicMaterial({
        color, vertexColors:tail,
        transparent: true,
        depthWrite: false,
        opacity,
        blending: T.AdditiveBlending,
      }),
    ),
  )
  const up = V(0, 1, 0),
    delta = V()
  return (a, b, r) => {
    o.visible = r > 0.002
    if (!o.visible) return
    delta.subVectors(b, a)
    o.position.lerpVectors(a, b, 0.5)
    o.scale.set(r, delta.length(), r)
    o.quaternion.setFromUnitVectors(up, delta.normalize())
  }
}
function pulse(parent, flare, c) {
  const ball = place(parent, flare(c, 1))
  const streak = place(parent, flare(c, 1))
  return (at, s) => {
    ball.visible = streak.visible = s > 0.01
    ball.position.copy(at)
    streak.position.copy(at)
    ball.scale.setScalar(s)
    streak.scale.set(s * 3.7, s * 0.056, 1)
  }
}
// Molten contact front. The fracture has a fast expanding hot edge and a
// slower cooling cloud. Draw in camera space but depth-test against the hull.
function furnace(scene) {
  const pane = place(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { age: { value: 0 }, intensity: { value: 0 }, cool: { value: 0 } },
        vertexShader: `varying vec2 pos;
 void main(){
 pos=position.xy;
 vec4 center=modelViewMatrix[3];
 center.xy+=pos*length(modelViewMatrix[0].xyz);
 gl_Position=projectionMatrix*center;
 }`,
        fragmentShader: `varying vec2 pos;
 uniform float age,intensity,cool;
 float hash(vec2 p){vec3 u=fract(p.xyx*.1093);u+=dot(u,u.yzx+34.51);return fract((u.x+u.y)*u.z);}
 float noise(vec2 p){
 vec2 i=floor(p),d=fract(p);d=d*d*(3.-2.*d);
 return mix(mix(hash(i),hash(i+vec2(1,0)),d.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),d.x),d.y);
 }
 void main(){
 float r=length(pos);if(r>=1.) discard;
 vec2 p=pos*4.6/(.9+.25*age)-vec2(0.,age*.65);
 float f=0.,amp=.57;
 for(int i=0;i<5;i++){
 f+=amp*noise(p);p=mat2(1.76,1.21,-1.21,1.76)*p+13.2;amp*=.52;
 }
 float d=r+.75*(.54-f);
 float cell=1.-smoothstep(.22,.72,d);
 float shell=exp(-abs(d-.52)*19.);
 float hot=clamp(cell*(f+.72-.35*age)+shell*.55,0.,1.);
 vec3 plasma=mix(vec3(1.,.14,.013),vec3(1.,.84,.34),hot*hot);
 vec3 frost=mix(vec3(.17,.14,.94),vec3(.31,.92,1.),hot);
 float opening=smoothstep(.18,1.15,age)*(1.-smoothstep(.23,.51,r));
 float gas=hot*(1.-smoothstep(.71,1.,r))*(1.-opening*cool);
 gl_FragColor=vec4(mix(plasma,frost,cool),intensity*gas);
 }`,
      }),
    ),
  )
  return (age, c, calm, stage) => {
    pane.visible = age > 0 && age < 3.4
    if (!pane.visible) return
    pane.position.copy(c)
    pane.position.z += stage === 2 ? 3.8 : 2.25
    pane.scale.setScalar((1 - exp(-age * 3.3)) * 6.3 + age * 0.78)
    const data = pane.material.uniforms
    data.age.value = age
    data.cool.value = stage === 4 ? 1 : stage === 1 ? 0.66 : 0
    data.intensity.value =
      (calm ? 0.43 : 0.91) * (1 - ease(age / 3.4)) * (stage === 4 ? 0.26 : stage === 1 ? 0.48 : 1)
  }
}
function blast(scene, flare) {
  const front = place(
    scene,
    new T.Mesh(
      new T.RingGeometry(0.68, 1.16, 176),
      new T.ShaderMaterial({
        uniforms: { strength: { value: 0 }, t: { value: 0 }, hue: { value: new T.Color() } },
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader: `varying vec2 polar;
          void main(){polar=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 polar; uniform vec3 hue;uniform float strength,t;
          void main(){
            float a=atan(polar.y,polar.x);
            float f=sin(19.*a-5.*t)*.45+cos(29.*a+2.7*t)*.23+sin(8.*a)*.55;
            float d=length(polar)-1.+.018*f;
            float w=max(.003,fwidth(d));
            float veil=exp(-abs(d)*17.)*(.5+.5*sin(d*140.+f*9.));
            float edge=exp(-abs(d)/w)*.6;
            float fade=smoothstep(.30,1.,.65+.3*sin(a*7.+3.*t)+.31*f);
            float tail=exp(-abs(d+.094+.018*f)*57.);
            float opacity=(.33*veil+edge+tail*.13)*strength*(.28+.72*fade);
            gl_FragColor=vec4(hue,opacity);
          }`,
      }),
    ),
  )
  const embers = place(
    scene,
    new T.InstancedMesh(new T.OctahedronGeometry(0.085), new T.MeshBasicMaterial({ color: 0xffcc6d }), 540),
  )
  const pieces = place(
    scene,
    new T.InstancedMesh(
      new T.DodecahedronGeometry(0.17),
      new T.MeshStandardMaterial({ color: 0x617386, roughness: 0.57, metalness: 0.55 }),
      86,
    ),
  )
  embers.frustumCulled = pieces.frustumCulled = false
  const cloud = Array.from({ length: 46 }, (_, i) =>
    place(scene, flare([0xff4912, 0xff9842, 0xffffcc][i % 3], 1)),
  )
  const m = new T.Object3D()
  return (t, c, calm, q, stage) => {
    const u = max(0, t)
    front.visible = t >= 0 && t < 1.76
    const cold = stage === 4 || stage === 1
    embers.material.color.setHex(stage === 4 ? 0x94feff : 0xffcc6d)
    front.material.uniforms.t.value = u
    front.material.uniforms.hue.value.setHex(cold ? 0x8ffaff : 0xffae49)
    front.material.uniforms.strength.value = (1 - ease(u / 1.76)) * (calm ? 0.22 : 0.76)
    front.position.copy(c)
    front.rotation.set(1.21, 0.17, 0.3)
    front.scale.setScalar(0.14 + u * 17)
    for (const [i, o] of cloud.entries()) {
      const a = i * 2.4,
        d = u - (i % 7) * 0.094
      const r = (1 + (i % 6)) * (1 - exp(-max(0, d) * 1.6))
      o.visible = t > 0 && d > 0 && d < 3.2
      if (!o.visible) continue
      o.material.color.setHex(
        stage === 4 ? [0xc99aff, 0x78ecff, 0xacb6ff][i % 3] : [hot, 0xff9842, 0xffffcc][i % 3],
      )
      o.position.set(c.x + cos(a) * r, c.y + sin(a) * r * 0.56 + d * 0.6, c.z + sin(i * 6) * r * 0.79 + 1.25)
      o.scale.setScalar((0.62 + (i % 4) * 0.55) * ease(d * 10) * (1 - ease(d / 3.2)) * (calm ? 0.58 : 1))
    }
    for (const set of [embers, pieces]) {
      const sparks = set === embers
      set.visible = t > 0
      const n = sparks ? (q === 2 ? 540 : 190) : 86
      let count = 0
      for (let i = 0; i < n; i++) {
        const d = u - (i % 17) * 0.024
        if (d <= 0 || (sparks && d > 2 + (i % 29) * 0.07)) continue
        const a = i * 2.39996,
          scale = sparks ? 0.22 : 0.3 + (i % 6) * 0.23
        const v = sparks ? d * (5 + (i % 29) * 0.48) : d * (1 + (i % 8) * 0.4)
        m.position.set(
          c.x + cos(a) * v,
          c.y + sin(a) * v * 0.76 - d * d * 0.126,
          c.z + cos(i * 0.572) * v * 0.51,
        )
        m.rotation.set(sparks ? 0 : i + d * 1.2, sparks ? 0 : d, a)
        m.scale.set(sparks ? (1 + (i % 6)) * max(0.1, 1 - d / 4) : scale * 1.8, scale, scale)
        m.updateMatrix()
        set.setMatrixAt(count++, m.matrix)
      }
      set.count = count
      set.instanceMatrix.needsUpdate = true
    }
  }
}
function shootout(parent, flare, convoy) {
  const hull = place(parent, new T.Group())
  const halves = [place(hull, hullSection(false, convoy)), place(hull, hullSection(true, convoy))]
  const gun = place(parent, cannon())
  const core = lance(parent, 0xf0ffff, 1),
    halo = lance(parent, ice, 0.38),
    corona = lance(parent, ice, 0.13)
  const origin = V(convoy ? 18 : -14, convoy ? 11 : -7.6, convoy ? -9 : 4)
  const spot = pulse(parent, flare, ice)
  const sleeve = lance(parent, 0xddffff, 0.95,true)
  const sleeveHaze = lance(parent,0x58cfff,.22,true)
  const burn = pulse(parent, flare, ice)
  const shield = convoy ? canopy(parent) : null
  const drive = propulsion(gun, halves[1], flare, convoy)
  const ship = freighter()
  const escorts = Array.from({ length: convoy ? 12 : 4 }, () => place(parent, ship.clone()))
  const lamps = convoy ? escorts.map((o, j) => place(o, flare(0xffdc78, 1), 0, 1.12, 0)) : []
  const fires = Array.from({ length: 13 }, (_, i) =>
    place(
      halves[i % 2],
      flare(i % 2 ? hot : 0xffc44e, 1),
      sin(i * 37) * 1.06,
      1.25,
      (i % 2 ? 1 : -1) * (0.3 + i * 0.64),
    ),
  )
  return (a, c, calm) => {
    const d = a - 3.17,
      drift = max(0, d)
    hull.position.set(c.x, c.y, c.z)
    hull.rotation.set(0.12, -1.06 + 0.032 * a, convoy ? -0.17 : 0.08)
    halves.forEach((o, i) => {
      const sign = i ? 1 : -1
      o.position.set(0, -drift * drift * (i ? 0.24 : 0.105), sign * drift * 0.65)
      o.rotation.set(sign * drift * 0.12, drift * 0.085, sign * drift * 0.19)
    })
    fires.forEach((f, i) => f.scale.setScalar(ease((d - i * 0.23) * 3) * (2 + sin(a * 9 + i * 3) * 0.51)))
    const vec = V().subVectors(c, origin).normalize()
    gun.visible = !convoy
    gun.position.copy(origin).addScaledVector(vec, -6.86 - 0.54 * ease((a - 2.86) * 8) * (1 - ease(d * 0.95)))
    gun.lookAt(c)
    const power = ease((a - 0.43) / 2.43) * (1 - ease(d / 0.83))
    spot(origin, power * (6 + sin(a * 16) * 0.25))
    drive(a, calm)
    const impact = convoy ? shield(c, origin, d, calm).lerp(c, ease((d - 0.02) * 3.6)) : c
    const tip = origin.clone().lerp(impact, ease((a - 2.86) / 0.31))
    const r = ease((a - 2.84) / 0.18) * (1 - ease((d - 0.31) / 0.35)) * (0.34 + 0.036 * sin(110 * a))
    core(origin, tip, r)
    halo(origin, tip, r * 1.8)
    corona(origin, tip, r * 3.2)
    const pierce = c.clone().addScaledVector(vec, ease(d * 3.6) * 22)
    const trail = !convoy && d > 0 ? r * .85 * ease(d*29) : 0
    sleeve(c, pierce, trail)
    sleeveHaze(c,pierce,trail*3.7)
    burn(tip, r * (d<0 ? 3.5 : 16))
    escorts.forEach((s, i) => {
      const index = i % 6,
        mirror = i < 6 ? 1 : -1
      const x = (a - 3) * 2.32 + (index - 2.5) * 3.65
      s.position.set(
        x,
        (convoy ? mirror : -1) * (3.5 + 0.42 * index) + max(0, d) * mirror * (convoy ? 0.42 : 0.23),
        -5 - index * 0.55 - (i % 2) * 3,
      )
      s.rotation.set(-0.18, -1.45, mirror * 0.23)
      s.scale.setScalar(convoy ? 0.51 : 0.24)
      if (convoy) {
        const key = (a + 3.2 - index * 0.09) % 3.2
        const pulse =
          exp(-((key - 0.52) ** 2) * 56) + exp(-((key - 1.03) ** 2) * 56) + exp(-((key - 2.06) ** 2) * 6)
        lamps[i].scale.setScalar(0.5 + (calm ? 1.1 : 3.5) * pulse)
      }
    })
  }
}
function fracture(parent, flare, reverse) {
  const axis = place(parent, new T.Group())
  const arc = gateSection(),
    parts = Array.from({ length: 8 }, () => place(axis, arc.clone()))
  const repairs = [], glints = []
  if (!reverse) {
    const plate = repair431()
    // The same asymmetric repair appears on both faces of one joint.
    for (const [i, sign] of [
      [0, 1],
      [1, -1],
    ]) {
      const joint = place(parts[i], plate.clone(), -.36, sign * 2.42, 1.08)
      joint.rotation.z = sign * .39
      repairs.push(joint)
      glints.push(place(joint, flare(0xff8a39, 1), .26, .09, .22))
    }
  }
  const field = reverse ? rewind(axis, parts) : breakers(axis, parts, flare)
  // Reconstruct past positions of the fracture rather than storing frame
  // history. All eight traces end at their own piece even after seeking.
  const samples = 24
  const path = new T.BufferGeometry()
  const coords = new T.BufferAttribute(new Float32Array(8 * samples * 6), 3)
  path.setAttribute('position', coords)
  const ribbons = place(
    axis,
    new T.LineSegments(
      path,
      new T.LineBasicMaterial({
        color: reverse ? 0x93eaff : 0xffbc6b,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  )
  ribbons.frustumCulled = false
  const contacts = parts.map((part, i) => place(part, flare(reverse ? 0x6e91ff : hot, 1), 0, -2.54, 0.94))
  const trace = reverse
    ? Array.from({ length: 3 }, (_, i) =>
        place(
          axis,
          new T.Mesh(
            new T.TorusGeometry(7.3, 0.03, 6, 124),
            new T.MeshBasicMaterial({
              color: 0x99bbff,
              transparent: true,
              depthWrite: false,
              blending: T.AdditiveBlending,
            }),
          ),
        ),
      )
    : []
  // The new beacon and the old weld stay on one piece of metal. The
  // temporal copies in fault42 share only the original bare arc.
  if (reverse) place(parts[1], repair431(), .36, 0, 1.08)
  const mark = place(parts[1], flare(0x35ff90, 1), 0.34, 0, 1.43)
  const glyph = place(parts[1], new T.Group(), .36, 0, 1.38)
  if (reverse) {
    const material = new T.MeshBasicMaterial({ color: 0x32ff83, toneMapped: false })
    const sector = new T.TorusGeometry(.91, .058, 6, 24, tau/3-.42)
    const pin = new T.BoxGeometry(.23, .087, .08)
    for (let i=0; i<3; i++) {
      const v=i*tau/3
      place(glyph,new T.Mesh(sector,material)).rotation.z=v+.21
      place(glyph,new T.Mesh(pin,material),cos(v)*1.01,sin(v)*1.01).rotation.z=v
    }
  }
  const wake = Array.from({ length: 4 }, (_, i) =>
    place(
      axis,
      new T.Mesh(
        new T.TorusGeometry(6.3, 0.047, 5, 100),
        new T.MeshBasicMaterial({
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          color: reverse ? 0xd4a0ff : ice,
        }),
      ),
      0,
      0,
      -1 - i * 1.8,
    ),
  )
  return (a, c, calm, q) => {
    axis.rotation.set(0.24, reverse ? .29 + .021 * a : -.58 + .049 * a, 0.2 - 0.034 * a)
    const d = reverse ? max(0, (6.14 - a) * 0.83) : max(0, a - 3.17)
    ribbons.visible = d > 0
    ribbons.material.opacity = (reverse ? 0.56 : 0.74) * ease(d * 2) * (1 - ease(d / 6))
    trace.forEach((ring, i) => {
      ring.rotation.set(sin(a + i) * d * 0.24, cos(a + i) * d * 0.33, 0)
      ring.position.z = -d * (i + 1) * 0.8
      ring.material.opacity = 0.57 * ease(d * 2)
    })
    parts.forEach((p, i) => {
      const t = max(0, d - (i % 3) * 0.09),
        v = (i * tau) / 8
      const r = 7 + t * (0.59 + 0.82 * (i % 3))
      p.position.set(r * cos(v), r * sin(v) - 0.14 * t * t, t * sin(i * 5) * 1.08)
      contacts[i].scale.setScalar(2.9 * ease(t * 5) * (1 - ease(t / 4)))
      for (let j = 0; j <= samples; j++) {
        const past = max(0, t + (((reverse ? 1 : -1) * j) / samples) * min(1.61, t * 0.72))
        const radius = 7 + past * (0.59 + 0.82 * (i % 3))
        const x = radius * cos(v),
          y = radius * sin(v) - 0.14 * past * past,
          z = past * sin(i * 5) * 1.08
        const k = (i * samples + j) * 2
        if (j > 0) coords.setXYZ(k - 1, x, y, z)
        if (j < samples) coords.setXYZ(k, x, y, z)
      }
      // The heavy inserts turn more slowly about their transverse axes.
      const spin = reverse ? (i === 1 ? .52 : 1) : i < 2 ? .42 : 1
      p.rotation.set(.28*t*sin(i*3.7)*spin, .39*t*cos(i*2.8)*spin, v+t*.26*(i%2 ? -1 : 1))
    })
    // Let the second scar answer the first. Both are pinned to a moving
    // gate section. The eye follows their midpoint as the halves fall away.
    for (let i = 0; i < repairs.length; i++) {
      const flash = exp(-(((a - 4.72 - i*.73)/.38)**2))
      glints[i].scale.setScalar((calm?.38:1)*(.24+flash*1.37))
    }
    field(a, calm, q)
    coords.needsUpdate = true
    wake.forEach((o, i) => {
      o.material.opacity = 0.6 * (1 - ease(d / 0.95))
      o.scale.setScalar(1 + sin(i + a * 4) * 0.018)
    })
    mark.visible = glyph.visible = reverse && a > 0.92
    glyph.scale.setScalar(1 + 0.45 * (1 - ease((a - 0.92) * 1.65)))
    const lock = exp(-(((a - 2.34) / .21)**2)) + exp(-(((a - 6.52) / .27)**2))
    glyph.rotation.z = calm ? 0 : 1.18 * (1-ease((a-1.2)/1.24))
    mark.scale.setScalar(ease((a-.92)*2)*(1.27+(calm?.17:1.72)*lock+.13*sin(8*a)))
    return reverse ? glyph : repairs
  }
}
function collision(parent, flare) {
  const bodies = [place(parent, moon(-1)), place(parent, moon(1))]
  const eruption = Array.from({ length: 96 }, (_, j) =>
    place(parent, flare(j % 3 === 0 ? 0xffffbb : 0xff7424, 1)),
  )
  const expel = place(
    parent,
    new T.InstancedMesh(
      new T.DodecahedronGeometry(0.11),
      new T.MeshStandardMaterial({ color: 0x271610, roughness: 0.79, emissive: 0x400c01 }),
      128,
    ),
  )
  expel.frustumCulled = false
  const part = new T.Object3D()
  return (a) => {
    const age = a - 3.17
    let n = 0
    for (let j = 0; j < 128; j++) {
      const t = age - (j % 12) * 0.18,
        sign = j % 2 ? 1 : -1
      const flame = eruption[j]
      if (flame) flame.visible = t > 0 && t < 3.85
      if (t <= 0) continue
      const r = (2.4 + (j % 9) * 0.59) * t
      const x = cos(j * 3.85) * r * 0.2,
        y = sign * r * 0.83,
        z = 2.4 + sin(j * 5) * r * 0.51
      if (flame && flame.visible) {
        flame.position.set(x, y, z)
        flame.scale.setScalar((1.7 + (j % 4) * 0.57) * ease(t * 5) * (1 - ease(t / 3.85)))
      }
      part.position.set(x, y * 1.1, z + 0.48)
      part.rotation.set(t, j, t * 4)
      part.scale.setScalar(0.3 + (j % 8) * 0.19)
      part.updateMatrix()
      expel.setMatrixAt(n++, part.matrix)
    }
    expel.count = n
    expel.instanceMatrix.needsUpdate = true
    bodies.forEach((m, i) => {
      const r = i ? 5.2 : 8.3,
        s = i ? 1 : -1,
        t = a - 3.17
      m.position.set(s * (r - min(t, 1.8) * (t<0?1.34:.68)), s * t * 0.54, s * 0.7)
      m.rotation.set(0.14 * sin(a * 0.27), s * (0.05 * a - 0.16), s * t * 0.065)
      m.scale.setScalar(r)
      m.material.uniforms.heat.value = 0.18 + 1.2 * ease((t + 1) * 0.77)
    })
  }
}

// Each lens follows the action in world coordinates. Keep a single wide
// master for reduced motion. No camera state needs to travel over the LAN.
export function witnessRenderer(pass, environment, flare) {
  const scene = new T.Scene(),
    lens = new T.PerspectiveCamera(43, 1, 0.12, 500)
  scene.environment = environment
  scene.environmentIntensity = 0.49
  scene.fog = new T.FogExp2(0x192643, 0.006)
  const sun = place(scene, new T.DirectionalLight(0xffebce, 3.5), -20, 26, 14)
  const rim = place(scene, new T.DirectionalLight(ice, 4.3), 7, 3, -14)
  place(scene, new T.HemisphereLight(0xb0dcff, 0x694745, 0.92))
  const flash = place(scene, new T.PointLight(hot, 0, 24, 1.6))
  const action=place(scene,new T.Group())
  const plasma = furnace(action),
    debris = blast(action, flare),
    glare = pulse(action, flare, 0xffedd2),
    cache = []
  function prepare(i) {
    if (!cache[i]) {
      const group = place(action, new T.Group())
      const draw =
        i === 2
          ? collision(group, flare)
          : i === 0 || i === 3
            ? shootout(group, flare, i === 3)
            : fracture(group, flare, i === 4)
      cache[i] = { group, draw }
    }
    return cache[i]
  }
  function show(game, settings, aspect, host, camera) {
    const i = game.stage,
      age = duration41 - game.witness41,
      a = localTime43(i,age),
      calm = settings.calm,
      q = settings.quality
    const parent=host||scene
    if(action.parent!==parent)parent.add(action)
    action.visible=true
    action.position.set(0,0,0)
    action.rotation.set(0,0,0)
    action.scale.setScalar(1)
    prepare(i)
    cache.forEach(({ group }, n) => (group.visible = n === i))
    const d = a - 3.17,
      u = max(0, d),
      v = max(0, a - 6)
    const center = i === 0 || i === 3 ? V(d * 0.53, 1, 0) : V()
    const subject = cache[i].draw(a, center, calm, q)
    const dt = i === 4 ? 6.14 - a : d
    debris(dt, center, calm, q, i)
    plasma(dt, center, calm, i)
    // Forward strikes cannot illuminate the victim before the projectile arrives.
    const power = ((i===0 || i===3) && dt<0) ? 0 : (calm ? 0.34 : 1) * (exp(-Math.abs(dt) * 3.6) + 0.22 * exp(-Math.abs(dt) * 0.83))
    glare(center.clone().add(V(0, 0, i === 0 || i === 3 ? 5 : 2.5)), power * 16)
    flash.position.copy(center).add(V(0, 2, 4))
    flash.color.setHex(i === 4 ? 0x6eadff : i === 1 ? 0xffb551 : hot)
    flash.intensity = power * 490
    rim.color.setHex(accents[i])
    if(host){
      // The actors share the flight depth buffer. Keep both endpoints exactly
      // on the flight rig, even when a pilot is at the edge of the lane.
      const side=i===3?-1:1
      const swing=ease(age/2.24)*ease((duration41-age)/2.24)
      const drift=calm?0:sin((age-4.8)*.39)
      const impact=calm?0:power
      const wide=Math.min(1,aspect/1.43)
      action.position.set(side*43,i===2?25:i===3?51:i===1?32:36,i===3?-8:-22)
      action.rotation.set(i===3?.59:.45,-side*(i===3?1.21:.96),0,"YXZ")
      action.scale.setScalar(wide*(i===2?1.36:i===3?1.59:i===1?1.76:1.34))
      action.updateMatrixWorld()
      const start=camera.quaternion.clone()
      const aim=V(i===0?-4+drift*3:i===3?2:0,i===0?-2:0,0).applyMatrix4(action.matrixWorld)
      const follow = i===1 ? ease((age-3.28)/1.55)*ease((7.65-age)/1.66)*(calm?.42:1) : 0
      // Read the moving marker in world space *after* the axis has turned.
      // Approach before the tag, widen for the closing wave, inspect again
      // afterwards. Never seek the camera or run a negative gameplay delta.
      const track = i===4 ? ease(age/2.37)*ease((8.7-age)/1.67) : 0
      const detail = track * (calm?.31:1) *
        (ease((age-1.37)/1.84)*ease((5.46-age)/1.76)+.73*ease((age-5.25)/1.28))
      if(follow){
        const mid=V().setFromMatrixPosition(subject[0].matrixWorld)
          .lerp(V().setFromMatrixPosition(subject[1].matrixWorld),.5)
        aim.lerp(mid,follow)
      } else if(track) {
        aim.lerp(V().setFromMatrixPosition(subject.matrixWorld),track*.58+detail*.42)
      }
      camera.position.addScaledVector(V(side*(1+drift*2),drift*3+4,-drift*2),swing)
      camera.lookAt(aim)
      camera.rotateZ(calm?0:side*.044*drift+.012*impact*sin(54*age))
      camera.quaternion.slerp(start,1-swing)
      const openFov = (i===2?39:42) - (calm?0:6*ease(age/3.45)*ease((8-age)/3)) + 8*(1-wide)
      const targetFov = max(9.6, openFov - follow*(22+14*(1-wide)) - detail*(24+14*(1-wide)))
      camera.fov += swing*(targetFov-camera.fov)
      return {swing,side,impact,aim,position:i===1||i===4?aim:center.clone().applyMatrix4(action.matrixWorld)}
    }
    const shot = calm ? 0 : a < 2.87 ? 0 : a < 6 ? 1 : 2
    const t = calm ? 1.5 : a
    // Eye and focus for establishing, impact and aftermath.
    const rig = [
      [
        [-16 + t * 2.4, 3, 47 - t * 3, -10 + t, -5.5, 1],
        [5 - u * 3, 9, 29 + u, -2, -0.9, 0],
        [13 + v, 12, 31 + v, 2, -2 - v, 0],
      ],
      [
        [-18 + t * 3, 4, 25, 0, 0, 0],
        [12, -4 + u * 2, 19 + u * 2, 0, 0, 0],
        [5 + v * 3, 10, 37 + v * 3, 0, -2 - v, 0],
      ],
      [
        [-7 + t * 2, -3, 33 - t, 0, 0, 0],
        [3 + u * 2, 7, 19 + u, 0, 0.4, 0],
        [-9, 11 + v, 31 + v * 2, -2, 0, 0],
      ],
      [
        [16 - t, 18, 33 - t, 4, 3, 0],
        [9 - u * 2, 11, 26 + u, 3, 2, 0],
        [7 + v, 14, 36, 4, -2, 0],
      ],
      [
        [17 - t * 3, 9, 41 - t * 3, 1, 1, 0],
        [14 - u * 2, 4, 21, 3, 3, 0],
        [15 - v * 2, 1, 23 + v, 0, 0, 0],
      ],
    ][i][shot]
    const [x, y, z, fx, fy, fz] = rig
    lens.position.set(x, y, z * max(1, (i === 3 ? 1.51 : 1.34) / aspect))
    lens.lookAt(fx, fy, fz)
    if (!calm) lens.rotateZ(0.045 * sin(a * 0.65 + i) + 0.017 * power * sin(a * 56))
    lens.aspect = aspect
    lens.updateProjectionMatrix()
    lens.updateMatrixWorld()
    pass.draw(scene, lens, q, calm ? 0 : power * 0.31, true, calm, {
      time: age, tracking:tracking43(game),
      sun,
      shadowAim: center,
      cut: 'witness' + i + '-' + shot,
      kick: calm ? 0 : power * 0.28,
      side: i % 2 ? 1 : -1,
      tint: accents[i],
    })
  }
  // Compiling meshes separately from drawing keeps the post-process
  // history and framebuffer intact. No live camera state is mutated.
  show.hide=()=>{action.visible=false}
  show.prime = (i,world,camera,q) => {
    prepare(i)
    sun.castShadow=!!q
    return continuous43(i)?pass.prepare42(action,camera,world,q):pass.prepare42(scene,lens,scene,q)
  }
  return show
}
