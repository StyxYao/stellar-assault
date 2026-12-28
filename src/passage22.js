// Shot-local props. The projector seeks on reconnect, so everything here is sampled from film
// time. No physics state or live timers can leak out of one reel into another.
import * as T from 'three'
import { mines36, mineFlight } from './edits.js'
import { random } from './production.js'
const tau = Math.PI * 2
const saturate = (v) => Math.max(0, Math.min(1, v))
const ease = (x) => {
  x = saturate(x)
  return x * x * (3 - 2 * x)
}
const mix = (a, b, k) => a + k * (b - a)

// One point of light per passenger. At the heart of the relay the samples temporarily
// resolve a single trapped figure. The silhouette is built from surface samples of
// articulated ellipsoids rather than a camera-facing sprite.
function travellers(stage) {
  const rng = random(22120),
    n = 1200
  const xyz = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)
  const geo = new T.BufferGeometry()
  const palette = new T.BufferAttribute(new Float32Array(n * 3), 3)
  const particles = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: { tint: { value: new T.Color() }, gain: { value: 1 }, size: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 rgb;varying vec3 col;uniform vec3 tint;uniform float gain,size;
   void main(){vec4 eye=modelViewMatrix*vec4(position,1.);
     col=tint*rgb*gain; gl_PointSize=clamp(size/max(.01,-eye.z),2.,22.);
     gl_Position=projectionMatrix*eye;}`,
      fragmentShader: `varying vec3 col;
   void main(){vec2 uv=gl_PointCoord-.5;float d2=dot(uv,uv);
     gl_FragColor=vec4(col,exp(-d2*132.)+.21*exp(-d2*16.));}`,
    }),
  )
  geo.setAttribute('position', xyz)
  geo.setAttribute('rgb', palette)
  stage.add(particles)
  particles.frustumCulled = false
  const shapes = [
    // cumulative exposure, centre, radii and roll
    [0.11, 0, 2.52, 0, 0.44, 0.55, 0.46, -0.12],
    [0.31, 0, 1.0, 0, 1, 1.12, 0.53, 0],
    [0.42, 0, -0.14, 0, 0.78, 0.76, 0.46, 0],
  ]
  for (const s of [-1, 1]) {
    const base = s === 1 ? 0.71 : 0.42
    shapes.push(
      [base + 0.055, s * 1.22, 1.14, 0, 0.3, 0.78, 0.33, 0.64 * s],
      [base + 0.095, s * 2, 0.28, 0.05, 0.21, 0.61, 0.26, 0.81 * s],
      [base + 0.11, s * 2.56, -0.16, 0.13, 0.14, 0.29, 0.16, 1.04 * s],
      [base + 0.195, s * 0.52, -1.34, s * 0.18, 0.4, 1.01, 0.42, 0.12 * s],
      [base + 0.27, s * 0.7, -2.93, s * 0.12, 0.26, 0.94, 0.31, 0.13 * s],
      [base + 0.29, s * 0.84, -3.83, 0.23, 0.245, 0.22, 0.48, 0.28 * s],
    )
  }
  const seeds = Array.from({ length: n }, (_, j) => {
    const [, x, y, z, rx, ry, rz, angle] = shapes.find((row) => row[0] > j / n)
    const a = tau * rng(),
      b = Math.acos(2 * rng() - 1),
      u = rx * Math.sin(b) * Math.cos(a),
      v = ry * Math.cos(b)
    const f = 0.38 + 0.62 * rng()
    palette.setXYZ(j, f * (j % 4 ? 1 : 0.42), f, f * (j % 6 ? 1 : 0.57))
    return [
      x + u * Math.cos(angle) - v * Math.sin(angle),
      y + v * Math.cos(angle) + u * Math.sin(angle),
      z + rz * Math.sin(b) * Math.sin(a),
      rng() * tau,
      rng(),
      rng(),
      rng(),
    ]
  })
  return ({ i, t, seg, a, h, calm, outcome }) => {
    const vanishing = i === 0 && t < 2.5,
      echo = i === 3 && seg === 1,
      dawn = i === 9 && seg !== 1
    particles.visible = vanishing || echo || dawn
    if (!particles.visible) return
    const press = ease((t - 4.08) / 0.97) * (1 - ease((t - 7.31) / 0.68))
    const open = seg === 0,
      full = outcome === 3
    const uniforms = particles.material.uniforms
    uniforms.size.value = (vanishing ? 0.74 : echo ? 0.24 : open ? 0.41 : 0.62) * h
    uniforms.gain.value = vanishing
      ? ease(t * 1.8) * (1 - ease((t - 2.06) * 2.3))
      : echo
        ? 1.56
        : open
          ? 1.35
          : full
            ? 1
            : 0.44
    uniforms.tint.value.set(
      vanishing ? 0x79edff : echo ? 0xffcf8a : !open && full ? 0xffce8a : 0x9cdfff,
    )
    particles.rotation.y = echo ? (calm ? 0.08 : 0.32 - 0.68 * a) : 0
    for (let j = 0; j < n; j++) {
      const [x, y, z, phase, k, f, r] = seeds[j]
      if (vanishing) {
        const u = ease((t - 0.1 - 0.83 * f) / (calm ? 2.5 : 1.6))
        xyz.setXYZ(
          j,
          mix(-16 + 22 * k, 31, u),
          mix(3 + 3 * f, 17, u) + 6 * u * Math.sin(phase),
          -19 + 21 * r - 39 * u,
        )
      } else if (echo) {
        const b = phase + 0.7 * t,
          l = 5.6 + 5 * r
        xyz.setXYZ(
          j,
          mix(l * Math.cos(b), x, press),
          mix(l * Math.sin(b), y + 0.4, press),
          mix(-6 + 10 * k, z + 0.84, press),
        )
      } else {
        const c = phase + (calm ? 0 : 0.43 * a),
          p = open ? ease((t - 0.46 - 0.8 * f) / 2.8) : ease(a * 1.45 - 0.42 * f)
        const radius = open ? 2 + 12 * k + p * 18 : 1 + 11 * k + p * (full ? 19 : 6)
        xyz.setXYZ(
          j,
          Math.cos(c) * radius,
          Math.sin(c) * radius * 0.64,
          open ? -9 - 11 * f + p * 33 : -47 + 25 * r + p * 46,
        )
      }
    }
    xyz.needsUpdate = true
  }
}

// A bank of paired anti-air bursts. Each emissive core and its sheath share the same
// endpoints, and a single instanced mesh handles the entire salvo.
function artillery(stage) {
  const m = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 6),
    new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
    96,
  )
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.frustumCulled = false
  stage.add(m)
  const item = new T.Object3D(),
    axis = new T.Vector3(0, 1, 0),
    delta = new T.Vector3()
  const rgb = new T.Color()
  function tracer(from, to, k, blue, width = 1, span = 0.21) {
    delta.set(to[0] - from[0], to[1] - from[1], to[2] - from[2])
    const len = delta.length()
    item.position.set(...from).addScaledVector(delta, k)
    item.quaternion.setFromUnitVectors(axis, delta.normalize())
    for (const radius of [0.044, 0.137]) {
      item.scale.set(radius * width, Math.min(8, len * span), radius * width)
      item.updateMatrix()
      m.setMatrixAt(m.count, item.matrix)
      m.setColorAt(
        m.count++,
        rgb.set(blue ? 0x79efff : 0xff7137).multiplyScalar(radius < 0.05 ? 3 : 0.21),
      )
    }
  }
  // Approach from the escort's six. Two short bolts leave actual wing sockets,
  // then burst on the mines *ahead* of the four freighters.
  const mines = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({ color: 0x332026, roughness: 0.55, flatShading: true }),
    4,
  )
  mines.frustumCulled = false
  stage.add(mines)
  const origin = new T.Vector3(),
    tip = new T.Vector3()
  return ({ i, t, a, seg, calm, pilot, put }) => {
    m.count = mines.count = 0
    if (i === 4 && seg === 2 && pilot) {
      for (const [j, { target, impact }] of mines36.entries()) {
        const lead = impact - t
        if (lead < 0) continue
        item.position.set(...target)
        item.scale.set(1.42, 1.04, 1.26)
        item.rotation.set(j + 0.37 * t, t * 0.27, j * 2)
        item.updateMatrix()
        mines.setMatrixAt(mines.count++, item.matrix)
        put(
          70 + j,
          'spark',
          target[0],
          target[1],
          target[2] + 1.15,
          calm ? 1.8 : 2.2 + 0.42 * Math.sin(14 * t + j),
        )
        if (lead > mineFlight) continue
        const k = 1 - lead / mineFlight
        for (const side of [-1, 1]) {
          origin
            .set(side * 1.07, 0.05, -0.86)
            .multiply(pilot.scale)
            .applyQuaternion(pilot.quaternion)
            .add(pilot.position)
          const src = origin.toArray()
          if (k < 0.4) put(75 + side, 'ice', ...src, (calm ? 0.8 : 1.8) * (1 - k / 0.4))
          // The leading point arrives on the exact detonation frame. Clip
          // the tail at the socket so it cannot appear behind the aircraft.
          const span = Math.min(k, 0.21)
          tracer(src, target, k - span / 2, true, 1 + 1.25 * k, span)
          tip.set(...target).lerp(origin, 1 - k)
          put(78 + side, 'ice', tip.x, tip.y, tip.z, 0.69 + 1.27 * k)
        }
      }
    }
    mines.visible = !!mines.count
    if (mines.visible) mines.instanceMatrix.needsUpdate = true
    if ((i === 6 || i === 7) && !calm) {
      const bridge = i === 7
      const start = bridge ? 0.11 : 3.93
      const end = bridge ? 2.9 : 9.92
      if (t >= start && t <= end)
        for (let j = 0; j < 8; j++) {
          const k = (t - start) * 1.58 - j * 0.107
          if (k < 0) continue
          const side = j % 2 ? 1 : -1
          const dest = bridge ? [side * 4 * (j % 4), -1, -10] : [side * (5.5 + j * 0.13), 1, -7 * a]
          const src = [side * 28, 15 - j * 1.62, -43]
          tracer(src, dest, k % 1, false)
          if (!bridge && j % 3 !== 1) tracer([side * 8.2, 1, 6], src, (k + 0.35) % 1, true)
        }
    }
    m.visible = !!m.count
    if (m.visible) {
      m.instanceMatrix.needsUpdate = true
      m.instanceColor.needsUpdate = true
    }
  }
}
function hands(batch) {
  return batch((box) => {
    for (let side of [-1, 1]) {
      box(0xb87c49, side * 0.18, 5.1, 0, 0.27, 14, 0.36, 0, 0, -side * 0.02)
      box(0xffe8a9, side * 0.31, 5.8, 0.21, 0.064, 11.9, 0.051, 0, 0, -side * 0.015, 1)
    }
    for (let j = 0; j < 28; j++) {
      const b = (j * tau) / 28
      box(0xffb870, Math.cos(b) * 1.3, Math.sin(b) * 1.3, 0, 0.86, 0.24, 0.39, 0, 0, b)
      box(0xdadaed, 0, j * 0.42, 0.2, 0.23, 0.17, 0.13, 0, 0, 0, 1)
    }
    box(0xffbe67, 0, 12.41, 0, 0.68, 1.58, 0.52, 0, 0, 0, 1)
  })
}
export function passage(stage, batch) {
  const stars = travellers(stage),
    raid = artillery(stage)
  const pendulum = hands(batch)
  stage.add(pendulum)
  const ripples = Array.from({ length: 6 }, () => {
    const circle = new T.Mesh(
      new T.TorusGeometry(1, 0.009, 4, 100),
      new T.MeshBasicMaterial({
        color: 0x79ffe8,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    stage.add(circle)
    return circle
  })
  return (data) => {
    const { i, t, seg, a, calm, beats, flash, put, success, outcome } = data
    stars(data)
    raid(data)
    pendulum.visible = (i === 9 && seg === 0) || (i === 3 && seg === 1)
    if (pendulum.visible) {
      const reverse = i === 3,
        scale = reverse ? 0.48 : 1
      const time = reverse ? t - 4 : 12 + t
      const tick = calm ? time : Math.floor(time) + ease((time % 1) * 4)
      pendulum.scale.setScalar(scale)
      pendulum.position.set(0, 0, reverse ? -2.7 : -6)
      pendulum.rotation.set(0.04, 0.18 * Math.sin(t * 0.42), ((reverse ? 1 : -1) * tick * tau) / 6)
      if (i === 9) pendulum.position.z -= a * a * 108
      put(43, 'spark', 0, 0, pendulum.position.z + 1, scale * (3 + 1.6 * Math.exp(-9 * (t % 1))))
    }
    ripples.forEach((mesh, k) => {
      const dt = t - beats[k]
      mesh.visible = (i === 1 || i === 9) && seg === 1 && dt >= 0 && dt < 1.22
      if (!mesh.visible) return
      const hot = i === 9 && outcome === 3
      mesh.position.set(i === 9 ? 0 : 0.24, 0, i === 9 ? -1 : 0.74 - dt * 0.68)
      mesh.rotation.set(-0.16, -0.4 + 0.48 * a, 0.1)
      const radius = (i === 9 ? 1.7 : 0.72) * (0.36 + (calm ? 0.83 : 2.2) * Math.sqrt(dt))
      mesh.scale.setScalar(radius)
      mesh.material.color.set(hot ? 0xffc777 : success ? 0x78ffe8 : 0x9db1ff)
      mesh.material.opacity = (calm ? 0.18 : 0.72) * (1 - dt / 1.22)
    })
  }
}

// Macro inserts use recessed glass optics. A printed encoder, iris blades and
// alternating pin lengths give a visual scale reference as the camera arcs around.
export function head(batch, recorder = false) {
  const root = new T.Group(),
    r = recorder ? 0.32 : 0.242,
    depth = recorder ? 0.69 : 0.64
  const front = new T.Group()
  root.add(front)
  front.position.z = depth
  const metal = new T.MeshStandardMaterial({ color: 0x435064, metalness: 0.82, roughness: 0.34 })
  const bore = new T.Mesh(new T.CylinderGeometry(r, r, 0.105, 64), metal)
  bore.rotation.x = Math.PI * 0.5
  front.add(bore)
  for (const [j, radius] of [1, 0.86, 0.58].entries()) {
    const o = new T.Mesh(
      new T.TorusGeometry(r * radius, r * (j === 2 ? 0.024 : 0.06), 8, 64),
      j === 2 ? new T.MeshBasicMaterial({ color: recorder ? 0xffb351 : 0x50f8c3 }) : metal,
    )
    o.position.z = 0.059 + j * 0.011
    front.add(o)
  }
  const lens = new T.Mesh(
    new T.SphereGeometry(r * 0.54, 48, 24),
    new T.MeshPhysicalMaterial({
      metalness: 0.31,
      roughness: 0.15,
      clearcoat: 0.96,
      clearcoatRoughness: 0.093,
      color: recorder ? 0x210c04 : 0x04211c,
      emissive: recorder ? 0x301003 : 0x021812,
    }),
  )
  lens.position.z = 0.075
  lens.scale.z = 0.52
  front.add(lens)
  front.add(
    batch((box) => {
      for (let j = 0; j < 72; j++) {
        const a = (tau * j) / 72,
          x = Math.cos(a),
          y = Math.sin(a)
        const glow = j % 3 === 0
        box(
          glow ? (recorder ? 0xff973f : 0x65ffb4) : 0x647685,
          x * r * 0.715,
          y * r * 0.715,
          0.063,
          r * (j % 6 ? 0.111 : 0.22),
          r * 0.033,
          r * 0.082,
          0,
          0,
          a,
          glow ? 1 : 0,
        )
        if (j % 4 === 0) {
          box(0x978060, x * r * 1.06, y * r * 1.06, 0.018, r * 0.19, r * 0.11, r * 0.255, 0, 0, a)
          box(0xc8d3e3, x * r * 1.06, y * r * 1.06, 0.051, r * 0.109, r * 0.039, r * 0.074, 0, 0, a)
        }
      }
    }),
  )
  if (recorder)
    root.add(
      batch((box) => {
        for (const s of [-1, 1]) {
          box(0x0c1521, s * 0.56, 0, 0.657, 0.31, 0.78, 0.06)
          for (let n = 0; n < 13; n++) {
            const y = 0.33 - 0.055 * n
            box(
              n % 3 === 1 ? 0xf9cb61 : 0x7194ad,
              s * 0.558,
              y,
              0.696,
              n % 3 === 0 ? 0.222 : 0.13,
              0.018,
              0.014,
              0,
              0,
              0,
              n % 3 ? 0 : 1,
            )
          }
          for (const dir of [-1, 1]) {
            box(0x132030, s * 0.76, 0.55 * dir, 0, 0.42, 0.22, 1.5)
            box(0x8494a4, s * 0.76, 0.55 * dir, 0.75, 0.35, 0.135, 0.044)
            for (let j = 0; j < 6; j++) {
              const x = s * (0.83 + 0.05 * (j % 2)),
                z = 0.5 - 0.2 * j
              box(0x9ea8ba, x, 0.66 * dir, z, 0.14, 0.028, 0.084)
              box(0xf8a63e, s * 0.981, 0.55 * dir, z, 0.018, 0.077, 0.034, 0, 0, 0, 1)
            }
            for (let j = 0; j < 3; j++)
              box(0x1a2837, s * (0.663 + j * 0.098), 0.55 * dir, 0.778, 0.057, 0.069, 0.027)
          }
        }
        for (let n = 0; n < 13; n++) {
          const x = n * 0.098 - 0.588
          box(n % 4 ? 0xc1cddd : 0x515c69, x, 0.57, 0, 0.04, 0.087, 1.04)
          box(n % 3 ? 0xf78b40 : 0xffd684, x, 0.62, 0.16, 0.019, 0.012, 0.35, 0, 0, 0, 1)
        }
      }),
    )
  return root
}
