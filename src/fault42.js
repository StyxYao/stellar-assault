// All effects seek directly to the shot clock. No simulation history is
// needed to view the same event on a late-joining client.
import * as T from 'three'
import { ease36 as ease } from './transit36.js'
const { sin, cos, max, min, PI, abs, exp } = Math
const tau = PI * 2
const vec = (...args) => new T.Vector3(...args)
const add = (parent, child) => {
  parent.add(child)
  return child
}
const glow = { transparent: true, depthWrite: false, blending: T.AdditiveBlending }
const light = (color) => new T.MeshBasicMaterial({ ...glow, color })
const ring = (parent, radius, tube, color) =>
  add(parent, new T.Mesh(new T.TorusGeometry(radius, tube, 6, 96), light(color)))

// High voltage arcs remain soldered to both rotating busbars until the
// conductors are too far apart. The plasma then pinches off at each end.
export function breakers(axis, parts, flare) {
  const n = 28,
    links = 8,
    forks = 3
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(links * forks * n * 6), 3).setUsage(T.DynamicDrawUsage)
  const rgb = new T.BufferAttribute(new Float32Array(pos.array.length), 3)
  geo.setAttribute('position', pos)
  geo.setAttribute('color', rgb)
  const arc = add(axis, new T.LineSegments(geo, new T.LineBasicMaterial({ ...glow, vertexColors: true })))
  arc.frustumCulled = false
  const jets = parts.map((p) => add(p, flare(0xffbb5a, 1)))
  const a = vec(),
    b = vec(),
    m = vec()
  return (age, calm) => {
    const u = age - 3.17
    arc.visible = age > 0.6 && u < 2.95
    jets.forEach((j) => (j.visible = arc.visible))
    if (!arc.visible) return
    let v = 0
    const frame = calm ? 1 : Math.floor(age * 17)
    for (let i = 0; i < links; i++) {
      const next = parts[(i + 1) % links],
        p = parts[i]
      a.set(-0.53, 2.43, 1.06).applyQuaternion(p.quaternion).add(p.position)
      b.set(-0.53, -2.43, 1.06).applyQuaternion(next.quaternion).add(next.position)
      const power =
        ease((age - 0.63 - ((i * 5) % 8) * 0.235) * 2.3) * (1 - ease((u - 0.34 - (i % 4) * 0.37) / 1.41))
      const spread = min(1.7, 0.22 + a.distanceTo(b) * 0.21)
      const f = jets[i]
      f.position.set(-0.53, 2.43, 1.06)
      f.scale.setScalar(power * (calm ? 1.6 : 2.5 + 0.31 * sin(age * 22 + i)))
      if (!power) continue
      for (let k = 0; k < forks; k++) {
        for (let j = 0; j <= n; j++) {
          const x = j / n,
            bend = sin(x * PI) * spread
          const phase = frame * 1.21 + i * 32 + k * 73
          m.lerpVectors(a, b, x)
          m.x += bend * (0.6 * cos(phase + x * 6) + 0.34 * sin(phase * 87 + j * 9.41))
          m.y += bend * (0.7 * sin(phase * 0.7 + x * 9) + 0.21 * cos(j * 4.06 + phase))
          m.z += bend * (1.4 + k * 0.43 + 0.3 * sin(phase + x * 12))
          const amp = power * (k === 0 ? 1 : 0.54) * (calm ? 0.55 : 1)
          for (let r = 0; r < (j === 0 || j === n ? 1 : 2); r++) {
            pos.setXYZ(v, m.x, m.y, m.z)
            rgb.setXYZ(v++, amp, amp * (0.52 + 0.44 * sin(x * PI)), amp * (0.14 + 0.86 * sin(x * PI)))
          }
        }
      }
    }
    geo.setDrawRange(0, v)
    pos.needsUpdate = rgb.needsUpdate = true
  }
}

// Three sheets of delayed reflected geometry. Only the seam has a bright
// edge. The vortex follows it back into the open throat of the gate.
export function rewind(axis, parts) {
  const fragment = parts[0].children[0].children[0].geometry
  const mat = new T.ShaderMaterial({
    ...glow,
    uniforms: { weight: { value: 0 } },
    vertexShader: `varying float rim,layer;
    void main(){
      vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
      vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
      rim=pow(1.-clamp(dot(n,normalize(-v.xyz)),0.,1.),2.);
      layer=floor(float(gl_InstanceID)/8.);
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader: `varying float rim,layer;
    uniform float weight;
    void main(){
      vec3 c=mix(vec3(.13,.84,1.),vec3(.76,.22,1.),layer*.5);
      gl_FragColor=vec4(c,(.15+.8*rim)*weight*(1.-layer*.23));
    }`,
  })
  const echo = add(axis, new T.InstancedMesh(fragment, mat, 24))
  echo.frustumCulled = false
  const o = new T.Object3D(),
    local = new T.Matrix4().makeTranslation(-7, 0, 0)
  const starGeo = new T.BufferGeometry()
  const count = 1350
  const dots = new T.BufferAttribute(new Float32Array(count * 6), 3)
  starGeo.setAttribute('position', dots)
  const colors = new T.BufferAttribute(new Float32Array(count * 6), 3)
  starGeo.setAttribute('color', colors)
  for (let j = 0; j < count; j++) {
    colors.setXYZ(2 * j, 0.05, 0.016, 0.19)
    colors.setXYZ(2 * j + 1, j % 4 ? 0.25 : 0.93, j % 4 ? 0.78 : 0.56, 1)
  }
  const stream = add(
    axis,
    new T.LineSegments(starGeo, new T.LineBasicMaterial({ ...glow, vertexColors: true })),
  )
  stream.frustumCulled = false
  const iris = Array.from({ length: 5 }, (_, i) =>
    ring(axis, 1, 0.004 + i * 0.0015, i % 2 ? 0x79ddff : 0xce8dff),
  )
  return (a, calm, q) => {
    const d = max(0, 6.14 - a),
      intensity = ease(d * 0.93)
    echo.visible = intensity > 0
    mat.uniforms.weight = intensity * (calm ? 0.23 : 0.64)
    if (echo.visible) {
      for (let j = 0; j < 3; j++) {
        const delay = (j + 1) * intensity
        const scale = 1 + 0.059 * delay
        const twist = delay * (0.12 + 0.05 * sin(a * 1.61))
        for (const [i, p] of parts.entries()) {
          o.position.copy(p.position).multiplyScalar(scale)
          o.position.applyAxisAngle(axis.up, twist * 0.21)
          o.position.z -= delay * 1.21
          o.rotation.copy(p.rotation)
          o.rotation.z += twist
          o.scale.setScalar(scale)
          o.updateMatrix()
          echo.setMatrixAt(j * 8 + i, o.matrix.multiply(local))
        }
      }
      echo.instanceMatrix.needsUpdate = true
    }
    const end = a - 6.14
    iris.forEach((r, i) => {
      const t = end - i * 0.108
      r.visible = t > 0 && t < 2.85
      if (!r.visible) return
      r.position.z = -i * 0.93
      r.scale.setScalar(0.2 + 6 * (1 - exp(-t * 5.2)) + 0.26 * sin(t * 4 - i))
      r.material.opacity = (1 - ease(t / 2.85)) * (calm ? 0.35 : 0.84)
    })
    stream.visible = a > 0.74 && a < 8.95
    if (!stream.visible) return
    const total = q === 2 ? count : q ? 810 : 440
    stream.material.opacity = ease((a - 0.74) * 0.76) * (1 - ease((a - 6.35) * 0.4)) * (calm ? 0.32 : 0.78)
    for (let j = 0; j < total; j++) {
      const u = (0.83991 * j + a * (calm ? 0.17 : 0.28 + 0.012 * (j % 11))) % 1
      for (let k = 0; k < 2; k++) {
        const f = u + k * (0.012 + (j % 7) * 0.0017)
        const t = j * 2.399963 + f * f * 1.69 + a * 0.23
        const r = (1 - f) * (12 + (j % 16) * 0.56) + 0.42
        dots.setXYZ(j * 2 + k, cos(t) * r, sin(t) * r, -1.5 - f * f * 15)
      }
    }
    starGeo.setDrawRange(0, total * 2)
    dots.needsUpdate = true
  }
}

// Thin tessellated membrane with a propagating contact front. Unlike the
// old wire sphere, cells are excited by distance from the actual impact.
export function canopy(parent) {
  const surface = add(
    parent,
    new T.Mesh(
      new T.SphereGeometry(1, 64, 32),
      new T.ShaderMaterial({
        ...glow,
        uniforms: { age: { value: 0 }, gain: { value: 0 }, strike: { value: vec() } },
        vertexShader: `varying vec3 p,n,v;void main(){
        p=position;n=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);v=-mv.xyz;
        gl_Position=projectionMatrix*mv;}`,
        fragmentShader: `varying vec3 p,n,v;uniform float age,gain;uniform vec3 strike;
      float wall(vec2 uv) {
        vec2 edge=vec2(1.,1.73205);
        vec2 a=mod(uv,edge)-.5*edge,b=mod(uv+.5*edge,edge)-.5*edge;
        vec2 h=abs(dot(a,a)<dot(b,b)?a:b);
        float f=max(h.x,dot(h,vec2(.5,.866025)));
        return smoothstep(.445,.49,f);
      }
      void main(){
        float d=length(p-strike);
        float rim=pow(1.-max(dot(normalize(n),normalize(v)),0.),2.6);
        float wave=exp(-abs(d-max(0.,age)*1.97)*9.);
        float strikeGlow=exp(-d*5.-abs(age)*4.);
        float grid=wall(vec2(atan(p.z,p.x),asin(clamp(p.y,-1.,1.)))*vec2(16.,8.));
        float a=.04+rim*.62+wave*.52+grid*(.15+.64*wave+.31*rim)+strikeGlow*1.5;
        gl_FragColor=vec4(mix(vec3(1.,.51,.09),vec3(1.,.97,.81),wave+strikeGlow),a*gain);
      }`,
      }),
    ),
  )
  surface.scale.set(13, 4.8, 7.2)
  const hit = vec()
  return (center, origin, d, calm) => {
    surface.visible = d > -1.57 && d < 1.4
    surface.position.copy(center)
    const u = surface.material.uniforms
    u.age.value = d
    u.gain.value = ease((d + 1.57) * 1.41) * (1 - ease(d / 1.4)) * (calm ? 0.53 : 1)
    u.strike.value.subVectors(origin, center).divide(surface.scale).normalize()
    return hit.copy(u.strike.value).multiply(surface.scale).add(center)
  }
}

// Ion cannon uses a travelling sequence of magnetic coils. Each flare
// is parented to a real engine nozzle so it departs with the aft half.
export function propulsion(gun, stern, flare, convoy) {
  const coils = convoy
    ? []
    : Array.from({ length: 7 }, (_, i) => {
        const ringMesh = ring(gun, 2.27, 0.035, 0x84faff)
        ringMesh.position.z = i * 0.93 + 0.65
        return ringMesh
      })
  const thrusters = Array.from({ length: 6 }, (_, i) => {
    const x = (i < 3 ? -1 : 1) * (0.78 + 1.5 * (i % 3))
    const nozzle = add(stern, flare(0x45ceff, 1))
    nozzle.position.set(x, 0, 14.21)
    const jet = add(
      stern,
      new T.Mesh(
        new T.CylinderGeometry(0.19, 0.45, 1, 18, 1, true),
        new T.ShaderMaterial({
          ...glow,
          uniforms: { phase: { value: 0 } },
          vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: `uniform float phase; varying vec2 v;void main(){
          float zone=pow(.5+.5*cos(24.*v.y-phase),4.);
          float core=1.-smoothstep(.0,.63,v.y);
          gl_FragColor=vec4(mix(vec3(.04,.31,1.),vec3(.71,1.,1.),core),(.29+.46*zone+core*.35)*pow(1.-v.y,1.26));
        }`,
        }),
      ),
    )
    jet.rotation.x = PI / 2
    jet.position.x = x
    return { jet, nozzle }
  })
  return (age, calm) => {
    for (const [i, o] of coils.entries()) {
      const t = age - i * 0.076
      o.material.opacity = ease((t - 0.32) * 1.7) * (1 - ease((t - 2.82) * 2)) * (0.67 + 0.31 * sin(14 * t))
      o.scale.setScalar(1 + 0.16 * ease((t - 1.6) * 0.9))
    }
    for (const [i, { jet, nozzle }] of thrusters.entries()) {
      const dur = 1 - ease((age - 3.4 - i * 0.32) / 0.76)
      const len = dur * (convoy ? 2.35 : 4.9) * (1 + 0.075 * sin(age * 17 + i))
      nozzle.scale.setScalar(dur * (calm ? 1.4 : 2.34))
      jet.visible = len > 0.02
      jet.scale.y = len
      jet.position.z = 14.05 + 0.5 * len
      jet.material.uniforms.phase.value = age * (calm ? 5 : 27) + i
    }
  }
}
