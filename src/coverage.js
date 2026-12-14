import * as T from 'three'
import { flagship } from './models.js'
import { articulate } from './foundry.js'
import { mechanize } from './rig.js'
import { random } from './production.js'
import { detonations } from './edits.js'
// Camera-space parallax with a hollow central cone to keep the pilot readable.
export function coverage(scene, cam, flare) {
  const bosses = new Map()
  const geo = new T.BufferGeometry(),
    n = 118,
    r = random(513),
    data = new Float32Array(n * 6)
  const seeds = Array.from({ length: n }, () => [r() * 6.283, 0.29 + r() * 0.82, r() * 34, r()])
  geo.setAttribute('position', new T.BufferAttribute(data, 3))
  const spray = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      color: 0xbad6ff,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  spray.frustumCulled = false
  scene.add(spray)
  const key = new T.DirectionalLight(0xd4ecff, 0)
  scene.add(key)
  return function cover(shot, shotData, store) {
    const { i, t, lens, wing, put, field, props, gears, root, rim, sun } = shotData
    const { name, age, fast } = shot
    const q =
      fast && !store.calm ? shot.q - (0.44 * Math.sin(shot.q * 2 * Math.PI)) / (2 * Math.PI) : shot.q
    let boost = 0,
      amp = 0
    const calm = store.calm
    for (const b of bosses.values()) b.visible = false
    spray.visible = false
    key.intensity = 0
    const pilot = props.get(root + ':0')
    const follow = (x, y, z, fov, roll, forward = 0) => {
      const m = pilot.position
      lens(m.x + x, m.y + y, m.z + z, m.x, m.y, m.z + forward, fov, roll)
    }
    const rush = Math.sin(q * Math.PI)
    if (name === 'station' || name === 'angel') {
      // A fixed-location reveal instead of a duplicate flight sim. The orbital towers
      // clear the eyeline as the patrol crosses in front of the silhouette.
      const s = i === 0 ? 0 : 3
      field.visible = false
      gears.forEach((o) => (o.visible = false))
      for (const o of props.values()) o.visible = false
      if (!bosses.has(s)) {
        const b = flagship(s)
        articulate(b, s)
        scene.add(b)
        bosses.set(s, b)
      }
      const b = bosses.get(s)
      b.visible = true
      b.position.set(0, 0.44, -25)
      b.rotation.set(-0.12 + 0.09 * q, (s ? -1 : 1) * (0.63 - 0.66 * q), s ? 0.06 : -0.09)
      b.scale.setScalar(s ? 1.97 : 1.48)
      mechanize(
        b,
        { hp: 1, max: 1, t: age, beam: 1.76 - age * 0.68, fire: 1 },
        { stage: s },
        store,
        flare,
        1 / 60,
      )
      wing(-6 + (s ? 1.3 : 3.3) * q, -3.48, 2 - 11 * q, 0.34 - 0.38 * q, 1.18)
      wing(5.2, 1.4, -3 - 9 * q, -0.27, 0.73, 1)
      lens((s ? -1 : 1) * (8 - 6 * q), -5 + 2 * q, 16 - 7 * q, 0, -0.8, -21, 45 - 6 * q, s ? -0.11 : 0.1)
      sun.intensity = 2.7 + 2 * q
      key.color.set(s ? 0xffbd6b : 0xd54447)
      key.position.set(4, 6, -11)
      key.intensity = 5 + 4 * rush
      put(53, 'spark', s ? 7 : -5, 4, -32, 11 + 9 * rush)
    } else
      switch (name) {
        case 'blade':
          // Nose to wingtip, crossing the plane of the canopy.
          follow(
            -4.58 - 0.38 * rush,
            1.34 + 0.86 * q,
            -4.9 + 8.68 * q,
            46 + 11 * rush,
            0.26 - 0.56 * q,
            -0.46,
          )
          break
        case 'under':
          follow(
            2.9 - 5.1 * q,
            -1.46 - 0.64 * rush,
            -4.52 - 1.92 * q,
            44 + 6 * rush,
            -0.21 + 0.46 * q,
            -0.63,
          )
          break
        case 'chase':
          follow(-1.54 + 2.36 * q, 1.37 + 0.69 * rush, 8.2 - 3.49 * q, 48 + 14 * q, 0.18 - 0.34 * q, -3.2)
          break
        case 'bow':
          follow(-4 + 2 * q, 0.73, -5 + 2 * q, 46, 0.09 - 0.3 * q)
          break
        case 'motor':
          follow(-2.55 + 4 * q, 0.59 + 0.55 * q, 4.83 - 0.77 * q, 32, -0.14 + 0.37 * q, 1.2)
          break
        case 'echo':
          lens(7 - 1.4 * q, -2, 4 + 19 * q, 1, 0, -1, 35, 0.21)
          break
        case 'track':
          follow(3.9 - 1.1 * q, -0.35, -5.4 + 1.5 * q, 44, -0.15)
          break
        case 'slip':
          follow(4 - 2 * q, 1.46, 5.63 + 5 * q, 53, 0.24 - 0.55 * q, -3)
          break
        case 'fall':
          lens(21 - 8 * q, 11 - 5 * q, 8 + 10 * q, 9 - 5 * q, 3, 0, 52, 0.39 - 0.61 * q)
          break
        case 'dive':
          lens(-5 + 6 * q, -4 + 5 * q, 10 - 8 * q, 0, 0, -21, 59 - 9 * q, -0.5 + 0.63 * q)
          break
        case 'run':
          follow(5 - 4 * q, 1.6, 7 + 9 * q, 46 + 8 * q, 0.23 - 0.24 * q, -6)
          break
        case 'skim':
          follow(7 - 3 * q, -1.71, 3 - 6 * q, 40, -0.34 + 0.49 * q)
          break
        case 'pursuit':
          follow(-7 + 2 * q, 3.6, 5.7, 54, -0.37 + 0.25 * q, -4)
          break
        case 'case':
          lens(
            -7 + 3 * q,
            -2 + 4 * q,
            7 + 4 * q,
            2 - 2 * shotData.a,
            -2 + 3 * shotData.a,
            -9 + 13 * shotData.a,
            42,
            0.27 - 0.3 * q,
          )
          break
        case 'lead':
          lens(-18 + 4 * q, 8 - 3 * q, -19 - 3 * q, 0, 0, -3, 53, -0.16)
          break
        case 'escort':
          follow(-1 + 3 * q, 2.41, 6.3 - 1.5 * q, 43, -0.14 + 0.22 * q)
          break
        case 'breach':
          lens(-9 + 6 * q, 6 - 9 * q, 5 + 3 * q, 1, -3, -11, 59, 0.38 - 0.55 * q)
          break
        case 'bankfall':
          lens(3 + 7 * q, -14 - 4 * q, -1, 0, -2, -9, 61, -0.26)
          break
        case 'cross':
          follow(-2.24 - 1.24 * q, 1.37, -7 - 3 * q, 45, 0.28 - 0.56 * q)
          break
        case 'zero':
          follow(3 + 3 * q, 1.4, 8, 42, 0.22 - 0.22 * q, -6)
          break
        case 'needle':
          lens(-15 + 5 * q, 2, -1, 3, 0, -7, 48, 0.33 - 0.65 * q)
          break
        case 'eye':
          lens(-3 + 2 * q, 2.1, 6 - 4 * q, 0, -1, -9, 52, -0.61 + 0.96 * q)
          break
        case 'fold':
          follow(0.5 + 2 * q, 1.24, 6 + 5 * q, 58, 0.14 - 0.26 * q, -4)
          break
        case 'last':
          lens(0, -2 + 2 * q, 22 - 15 * q, 0, 0, -24, 57 - 10 * q, -0.33 + 0.8 * q)
          break
        case 'return':
          lens(-16 + 13 * q, 8 + 1.5 * q, 6 + 15 * q, -6, 1, -25, 39 - 4 * q, 0.07 - 0.1 * q)
          break
      }
    const action =
      fast || ['last', 'fall', 'collapse', 'fire', 'zero', 'convoy', 'station', 'angel'].includes(name)
    if (!calm) {
      for (const at of detonations[i] || []) if (t >= at) amp = Math.max(amp, Math.exp(-(t - at) * 8))
      if (action) {
        const sweep = Math.exp(-Math.pow((q - 0.27) * 5, 2))
        key.color.set(i === 4 || i === 7 ? 0xff7638 : 0x7cdcff)
        key.position.set(8 - 19 * q, 3 * Math.cos(q * 4), -5 + 12 * q)
        key.intensity = Math.max(key.intensity, 1.6 + sweep * 6.4)
        rim.intensity += 2.7 * sweep
        if (fast) {
          boost = 0.47 + 0.35 * rush
          spray.visible = !!store.quality
          spray.position.copy(cam.position)
          spray.quaternion.copy(cam.quaternion)
          spray.material.opacity = 0.048 + 0.18 * rush
          for (let k = 0; k < n; k++) {
            const [a, rad, d, s] = seeds[k],
              z = 2 + ((d + 3000 - (age + 0.47 * q) * 49) % 34)
            const x = Math.cos(a) * rad * 12,
              y = Math.sin(a) * rad * 7.4
            data.set([x, y, -z, x, y, -z - 0.52 - 2.55 * rush * s], k * 6)
          }
          geo.attributes.position.needsUpdate = true
        }
      }
      if (amp > 0) {
        cam.rotateZ(0.021 * amp * Math.sin(57 * t))
        cam.translateY(0.13 * amp * Math.sin(78 * t))
        sun.intensity += amp * 2.7
      }
    }
    return { boost, amp }
  }
}
