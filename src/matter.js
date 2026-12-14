import * as T from 'three'
import { pose } from './encounters.js'
import { scaleAt } from './sim.js'
const tau = 2 * Math.PI
const stock = [0xffd78a, 0xc681ff, 0xff6018, 0xffed96, 0x69ecff, 0xff1949, 0xff9735]
export function obstacle(n, rock, flare) {
  const root = new T.Group(),
    color = stock[n],
    mat = new T.MeshBasicMaterial({ color })
  function mesh(geo, m, x = 0, y = 0, z = 0) {
    const obj = new T.Mesh(geo, m)
    obj.position.set(x, y, z)
    root.add(obj)
    return obj
  }
  const metal = new T.MeshStandardMaterial({
    color: n === 3 ? 0xc59546 : 0x713c97,
    metalness: 0.76,
    roughness: 0.26,
    flatShading: true,
  })
  if (n === 5) {
    const pipe = new T.CylinderGeometry(1, 1, 1, 12, 1, true)
    for (const [col, opacity] of [
      [0xffebc4, 1],
      [0xff0831, 0.46],
      [0xff1747, 0.118],
    ]) {
      mesh(
        pipe,
        new T.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      )
    }
    root.add(flare(color, 2.8), flare(color, 2.2))
    mesh(new T.TorusGeometry(1, 0.049, 6, 36), mat)
  } else if (n === 6) {
    const shell = mesh(new T.IcosahedronGeometry(0.56, 1), metal)
    shell.material.color.set(0x482413)
    shell.material.emissive.set(0x7b1800)
    mesh(new T.TorusGeometry(0.59, 0.072, 8, 31), mat)
    mesh(new T.TorusGeometry(0.67, 0.034, 8, 36), mat).rotation.y = 1.57
    root.add(flare(color, 3))
    mesh(
      new T.SphereGeometry(1, 22, 14),
      new T.MeshBasicMaterial({
        color: 0xff9514,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
  } else if (n === 0 || n === 2) {
    mesh(
      rock,
      new T.MeshStandardMaterial({
        color: n === 0 ? 0x988779 : 0x8c2913,
        roughness: 0.92,
        vertexColors: true,
        emissive: n === 0 ? 0x150c01 : 0x571000,
        flatShading: true,
      }),
    )
    for (let j = 0; j < 9; j++) {
      let a = (tau * j) / 9
      const m = mesh(
        new T.OctahedronGeometry(0.18),
        mat,
        0.8 * Math.cos(a),
        0.68 * Math.sin(a),
        Math.sin(a * 5) * 0.34,
      )
      m.rotation.z = a
      m.scale.set(0.51, n === 2 ? 1.66 : 0.7, 0.7)
    }
    const s = flare(color, n === 2 ? 3.1 : 1.6)
    s.position.z = -0.72
    root.add(s)
  } else if (n === 1) {
    for (let sign of [-1, 1]) {
      const crystal = mesh(new T.OctahedronGeometry(1), metal, 0, sign * 6)
      crystal.scale.y = 2.44
      crystal.rotation.y = 0.6
      const s = flare(color, 3.1)
      s.position.y = sign * 4.3
      root.add(s)
    }
    for (let j = 0; j < 3; j++) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.BufferAttribute(new Float32Array(41 * 3), 3))
      const line = new T.Line(
        geo,
        new T.LineBasicMaterial({ color: j ? color : 0xffffff, transparent: true, opacity: j ? 0.7 : 1 }),
      )
      line.frustumCulled = false
      line.name = 'arc'
      root.add(line)
    }
    for (let i = -3; i <= 3; i++) {
      const s = flare(color, 1.58)
      s.position.y = i * 1.23
      root.add(s)
    }
  } else if (n === 3) {
    for (let sign of [-1, 1]) {
      for (let j = 0; j < 12; j++) {
        const tooth = mesh(new T.OctahedronGeometry(0.6), metal, sign * (2.04 + j * 0.45), 0, 0)
        tooth.scale.set(0.65, 1 + 0.43 * Math.cos(j * 0.22), 0.76)
        tooth.rotation.z = -0.54
      }
      const line = mesh(new T.CylinderGeometry(0.048, 0.082, 5.4, 8), mat, sign * 4.55, 0, 0.28)
      line.rotation.z = Math.PI / 2
      for (const x of [1.91, 7.12]) {
        const s = flare(color, 1.95)
        s.position.x = x * sign
        root.add(s)
      }
    }
  } else {
    for (let j = 0; j < 3; j++) {
      const a = mesh(new T.TorusGeometry(0.91, 0.031, 6, 60, 5.61), mat)
      a.rotation.set(0.55 * j, 0.87 * j, 0.4 * j)
      a.name = 'spiral'
    }
    mesh(new T.IcosahedronGeometry(0.43, 0), metal)
    const s = flare(color, 2)
    root.add(s)
  }
  return root
}
const origin = new T.Vector3(),
  dir = new T.Vector3(),
  up = new T.Vector3(0, 1, 0)
export function moveObstacle(b, m) {
  const { x, y, z, a } = pose(b),
    f = scaleAt(z)
  m.position.set(x * f, y * f, -z)
  m.scale.setScalar(f)
  const t = b.total - b.t
  if (b.type === 5) {
    const [ox, oy, oz] = b.origin,
      k = scaleAt(oz),
      fire = b.t <= 0
    origin.set(ox * k, oy * k, -oz)
    dir.copy(origin).sub(m.position)
    for (let j = 0; j < 3; j++) {
      const col = m.children[j]
      const r = fire ? b.r * [0.215, 0.53, 1.08][j] : [0.009, 0.036, 0.062][j]
      col.visible = fire || j > 0
      col.scale.set(r, dir.length(), r)
      col.position.copy(dir).multiplyScalar(0.5)
      col.quaternion.setFromUnitVectors(up, dir.clone().normalize())
    }
    m.children[3].position.copy(dir)
    m.children[3].scale.setScalar(fire ? 6 : (3 * t) / b.total)
    m.children[4].scale.setScalar(fire ? 4 : 0.4)
    m.children[5].scale.setScalar(b.r * (fire ? 1 : 1.45 - (0.45 * t) / b.total))
  } else if (b.type === 6) {
    const blast = b.t <= 0
    m.rotation.set(t * 2, t * 4, t * 1.5)
    for (let j = 0; j < 3; j++) m.children[j].visible = !blast
    m.children[3].scale.setScalar(blast ? 5 : 1.72 + 0.38 * Math.sin(t * 18))
    m.children[4].visible = blast
    m.children[4].scale.setScalar(b.r)
  } else if (b.type === 0 || b.type === 2) {
    m.scale.multiplyScalar(b.r)
    m.rotation.set(t * 0.9, a + t, 1.76 * t)
  } else if (b.type === 1) {
    m.rotation.z = a
    let j = 0
    for (const o of m.children)
      if (o.name === 'arc') {
        const p = o.geometry.attributes.position
        for (let i = 0; i < 41; i++)
          p.setXYZ(
            i,
            0.26 * Math.sin(i * 41 + Math.floor(t * 26) + j * 3.4) + 0.13 * Math.cos(i * 26 + j + t * 5),
            i * 0.25 - 5,
            j * 0.17,
          )
        p.needsUpdate = true
        j++
      }
  } else if (b.type === 3) m.rotation.z = a
  else {
    m.scale.multiplyScalar(b.r)
    m.rotation.z = t * 1.67
    for (const o of m.children) if (o.name === 'spiral') o.rotation.y = t * 1.58 + o.rotation.x
  }
}
// One persistent GPU particle pool, including incandescent ejecta, smoke and ion dust.
export function ejecta(scene) {
  const N = 4096,
    geo = new T.BufferGeometry()
  const attr = (name, d) => {
    const a = new T.BufferAttribute(new Float32Array(N * d), d)
    a.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name, a)
    return a
  }
  const p = attr('position', 3),
    v = attr('velocity', 3),
    seed = attr('life', 4),
    tint = attr('ink', 3)
  const u = { time: { value: 0 }, size: { value: 700 } }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: T.NormalBlending,
    vertexShader: `attribute vec3 velocity,ink;attribute vec4 life;uniform float time,size;varying vec4 col;varying float age,smoke;
 void main(){
 float t=time-life.x;age=t/max(life.y,.001);smoke=life.w;
 if(t<0.||age>=1.||life.y==0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
 vec3 x=position+velocity*(1.-exp(-t*2.3))*.435;
 float spin=t*(3.+fract(life.x*83.)*4.);
 vec2 crosswind=vec2(sin(spin+position.x),cos(spin+position.y));
 x.xy+=t*t*(smoke>.5?vec2(.7,1.8)+crosswind*1.24:crosswind*.83+vec2(0.,-3.2));
 x.z+=t*t*2.6;
 vec4 mv=modelViewMatrix*vec4(x,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(size*life.z*(smoke>.5?.23+1.2*age:1.-.8*age)/max(1.,-mv.z),1.,214.);
 col=vec4(mix(ink,vec3(1.,.94,.68),pow(1.-age,5.)*.85),1.-age);
 }`,
    fragmentShader: `varying vec4 col;varying float smoke,age;
 void main(){
 vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;
 if(smoke>.5){
 float w=.68+.23*sin(q.x*17.+sin(q.y*8.+age*6.)*2.)+.09*cos(q.y*23.);
 vec3 c=mix(col.rgb,vec3(.023,.013,.027),smoothstep(.06,.51,age));
 gl_FragColor=vec4(c,col.a*(1.-smoothstep(.0,.92,r))*w*.63);
 }else gl_FragColor=vec4(col.rgb,.96*sqrt(1.-r)*col.a);
 #include <colorspace_fragment>
 }`,
  })
  const plume = new T.Points(geo, mat)
  plume.frustumCulled = false
  plume.renderOrder = 6
  scene.add(plume)
  let ix = 0,
    dirty = false
  const random = Math.random
  return {
    burst(k, o, quality) {
      const big = o.big && k === 'explode',
        hot = k === 'explode' || k === 'impact',
        mist = k === 'explode'
      const count = (big ? 690 : mist ? 116 : k === 'impact' ? 10 : 56) * (quality ? 1 : 0.45)
      const f = scaleAt(o.z),
        ink = new T.Color(
          o.guarded
            ? 0x72efff
            : o.critical
              ? 0xffdc70
              : hot
                ? 0xff6812
                : k === 'perfect'
                  ? 0xffeb77
                  : 0x4cceff,
        )
      for (let j = 0; j < count; j++) {
        const n = ix++ % N,
          a = random() * tau,
          d = 2 * random() - 1,
          r = Math.sqrt(1 - d * d),
          sm = mist && j % 5 === 0
        const gain = f * (big ? 3.05 : k === 'impact' ? 0.32 : 1)
        const speed = gain * (sm ? 2 + random() * 5 : 3 + random() * 16)
        p.setXYZ(n, o.x * f, o.y * f, -o.z + (o.big ? 2.45 * f : 0))
        v.setXYZ(n, r * Math.cos(a) * speed, r * Math.sin(a) * speed, d * speed)
        seed.setXYZW(
          n,
          u.time.value + random() * (big ? 0.44 : k === 'impact' ? 0.006 : 0.049),
          (0.5 + random() * 0.67) * (big ? 1.74 : k === 'impact' ? 0.35 : 1),
          gain * (sm ? 1.2 + random() * 2.6 : 0.033 + random() * 0.134),
          +sm,
        )
        tint.setXYZ(n, ink.r, ink.g + random() * 0.3, ink.b)
      }
      dirty = true
    },
    tick(dt, h, menu) {
      if (menu && !plume.visible) return
      u.time.value += menu ? 5 : dt
      u.size.value = h
      plume.visible = !menu
      if (dirty) {
        for (const a of [p, v, seed, tint]) a.needsUpdate = true
        dirty = false
      }
    },
  }
}
