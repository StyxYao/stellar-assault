import { bend33, bendUniform33, bendGLSL33 } from './corridor33.js'
import { sparkVertex, sparkFragment, ionGate } from './impact26.js'
import { buildStorm, updateStorm } from './storm21.js'
import * as T from 'three'
import { pose } from './encounters.js'
import { scaleAt } from './sim.js'
const tau = 2 * Math.PI
const stock = [0xffd78a, 0xc681ff, 0xff6018, 0xffed96, 0x69ecff, 0xff1949, 0xff9735]
const cannonColors = [0xff1949, 0xff8630, 0xec45ff, 0x865cff, 0xff327e]
export function obstacle(n, rock, flare, hue = 0) {
  const root = new T.Group(),
    color = n === 5 ? cannonColors[hue] : stock[n],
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
    const pipe = new T.CylinderGeometry(1, 1, 1, 12, 24, true)
    for (const [col, opacity] of [
      [0xffebc4, 1],
      [color, 0.55],
      [color, 0.135],
    ]) {
      const beam = mesh(
        pipe,
        new T.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      )
      // Both anchors are already mapped. Add only the deviation from
      // their chord so the tube intersects beamPoint at every pilot depth.
      beam.material.onBeforeCompile = (shader) => {
        shader.uniforms.lane33 = { value: bendUniform33 }
        shader.vertexShader = bendGLSL33 + "\n" + shader.vertexShader.replace(
          '#include <project_vertex>',
          `float u = position.y + .5;
           float depth = -modelMatrix[1].z;
           vec4 worldRay = modelMatrix * vec4(transformed, 1.);
           worldRay.xy += bend33(vec3(0.,0.,-depth*u)).xy
                        - u*bend33(vec3(0.,0.,-depth)).xy;
           vec4 mvPosition = viewMatrix * worldRay;
           gl_Position = projectionMatrix * mvPosition;`
        )
      }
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
    buildStorm(root)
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
export function moveObstacle(b, m, calm = false) {
  const { x, y, z, a } = pose(b),
    f = scaleAt(z)
  bend33(m.position.set(x * f, y * f, -z))
  m.scale.setScalar(f)
  const t = b.total - b.t
  if (b.type === 5) {
    const [ox, oy, oz] = b.origin,
      k = scaleAt(oz),
      fire = b.t <= 0
    bend33(origin.set(ox * k, oy * k, -oz))
    dir.copy(origin).sub(m.position).divideScalar(f)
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
    m.rotation.z = a + Math.atan2(bendUniform33.w,bendUniform33.z)
    updateStorm(m, b, calm)
  } else if (b.type === 3) m.rotation.z = a + Math.atan2(bendUniform33.w,bendUniform33.z)
  else {
    m.scale.multiplyScalar(b.r)
    m.rotation.z = t * 1.67
    for (const o of m.children) if (o.name === 'spiral') o.rotation.y = t * 1.58 + o.rotation.x
  }
}
const budgets = [
  { capital: 170, hull: 36, beam: 0, seeker: 4, round: 4, other: 25 },
  { capital: 330, hull: 68, beam: 4, seeker: 11, round: 6, other: 56 },
  { capital: 560, hull: 106, beam: 7, seeker: 17, round: 10, other: 56 },
]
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
    vertexShader: sparkVertex,
    fragmentShader: sparkFragment,
  })
  const plume = new T.Points(geo, mat)
  plume.frustumCulled = false
  plume.renderOrder = 6
  scene.add(plume)
  plume.name = 'ejecta26'
  plume.visible = false
  geo.setDrawRange(0, 0)
  const attrs = [p, v, seed, tint]
  const gate = ionGate(),
    ink = new T.Color()
  // Local generator isolates all effects budgets from the game and loot RNG.
  let state = 0x69240f31,
    ix = 0,
    pending = 0,
    expires = 0
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  return {
    burst(k, o, quality) {
      const hit = k === 'impact',
        ion = hit && o.ion,
        missile = hit && o.missile,
        mist = k === 'explode',
        big = mist && o.big
      if (ion && !gate(u.time.value, o, quality)) return
      const limit = budgets[quality] || budgets[0]
      let count = limit.other
      if (mist) count = big ? limit.capital : limit.hull
      if (hit) count = ion ? limit.beam : missile ? limit.seeker : limit.round
      if (hit && o.big && quality) count += ion ? 4 : 9
      const f = scaleAt(o.z)
      ink.set(
        o.guarded
          ? 0x72efff
          : ion
            ? o.critical
              ? 0xbc8aff
              : 0x50dbff
            : o.critical
              ? 0xffdc70
              : mist || hit
                ? 0xff6812
                : k === 'perfect'
                  ? 0xffeb77
                  : 0x4cceff,
      )
      const axis = random() * tau
      for (let j = 0; j < count; j++) {
        const n = ix++ % N,
          smoke = mist && j % 5 === 0,
          halo = ion && j === 0,
          chip = quality && !o.guarded && !ion && (mist ? j % 7 === 1 : hit && j % 6 === 1),
          melt = quality && !smoke && !halo && !chip && (hit || (mist && j % 4 === 2)),
          mode = halo ? 4 : chip ? 3 : melt ? 2 : +smoke
        const a =
          hit && quality && !missile && !ion
            ? axis + (random() - 0.5) * 1.32 + (j % 4 === 0 ? Math.PI : 0)
            : axis + j * 2.39996 + random() * 0.42
        const d = hit && quality ? 0.12 + random() * 0.71 : 2 * random() - 1
        const r = Math.sqrt(1 - d * d)
        const gain =
          f * (big ? 3.05 : mist && o.heavy ? 1.34 : hit ? (missile ? 0.67 : ion ? 0.35 : 0.45) : 1)
        const speed = halo
          ? 0
          : gain * (smoke ? 2 + random() * 5 : melt ? 11 + random() * 19 : 3 + random() * 16)
        const delay = halo ? 0 : random() * (big ? 0.44 : hit ? 0.006 : 0.049)
        const life = halo
          ? 0.154
          : (0.5 + random() * 0.67) * (big ? 1.74 : ion ? 0.16 : hit ? (missile ? 0.38 : 0.26) : 1)
        const diameter = halo
          ? f * (o.critical ? 2.78 : 2.12)
          : gain *
            (smoke
              ? 1.2 + random() * 2.6
              : melt
                ? 0.54 + random() * 0.64
                : chip
                  ? 0.31 + random() * 0.36
                  : 0.033 + random() * 0.134)
        p.setXYZ(n, o.x * f, o.y * f, -o.z + f * (o.big ? 2.45 : hit ? 0.68 : 0))
        v.setXYZ(n, r * Math.cos(a) * speed, r * Math.sin(a) * speed, d * speed)
        seed.setXYZW(n, u.time.value + delay, life, diameter, mode)
        tint.setXYZ(n, ink.r, ink.g + random() * (ion ? 0.08 : 0.26), ink.b)
        expires = Math.max(expires, u.time.value + delay + life)
      }
      pending += count
    },
    tick(dt, h, menu) {
      u.time.value += menu ? (ix ? 5 : 0) : dt
      u.size.value = h
      if (menu || u.time.value >= expires) {
        if (ix) {
          for (const a of attrs) a.clearUpdateRanges()
          ix = pending = 0
          geo.setDrawRange(0, 0)
        }
        plume.visible = false
        return
      }
      plume.visible = true
      if (!pending) return
      geo.setDrawRange(0, Math.min(N, ix))
      // WebGL clears update ranges after uploading. Preserve earlier ranges if
      // the renderer skipped a frame, including a wrap across the ring buffer.
      const start = (ix - pending) % N
      for (const a of attrs) {
        const d = a.itemSize
        if (pending >= N || a.updateRanges.length > 8) {
          a.clearUpdateRanges()
          a.addUpdateRange(0, N * d)
        } else {
          a.addUpdateRange(start * d, Math.min(N - start, pending) * d)
          if (start + pending > N) a.addUpdateRange(0, (start + pending - N) * d)
        }
        a.needsUpdate = true
      }
      pending = 0
    },
  }
}
