import * as T from 'three'
import { contactTime } from './edits.js'
const ramp = (x) => T.MathUtils.smoothstep(x, 0, 1)
const blue = 0x70ccff,
  gold = 0xffb656
// All motion is sampled from the edit clock. A seek into the middle of an
// orbital pass regenerates the same wakes as playing it through from zero.
export function staging40(scene, camera) {
  const strokes = new T.InstancedMesh(
    new T.CylinderGeometry(1, 0.28, 1, 5, 1, true),
    new T.MeshBasicMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
    192,
  )
  strokes.frustumCulled = false
  scene.add(strokes)
  const pose = new T.Object3D(),
    axis = new T.Vector3(0, 1, 0)
  const v = new T.Vector3(),
    col = new T.Color()
  function line(x, y, z, X, Y, Z, w, hue, power) {
    if (power < 0.005 || strokes.count >= 192) return
    v.set(X - x, Y - y, Z - z)
    const len = v.length()
    if (len < 0.001) return
    pose.position.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2)
    pose.quaternion.setFromUnitVectors(axis, v.normalize())
    pose.scale.set(w, len, w)
    pose.updateMatrix()
    strokes.setColorAt(strokes.count, col.set(hue).multiplyScalar(power))
    strokes.setMatrixAt(strokes.count++, pose.matrix)
  }
  return ({
    i,
    t,
    a,
    shot,
    seg,
    root,
    props,
    lens,
    store,
    put,
    beats,
    flash,
    rim,
    flightTime,
    success,
  }) => {
    strokes.visible = false
    strokes.count = 0
    if (store.calm) return
    const { name, q } = shot,
      fine = store.quality > 0
    const m = props.get(root + ':0')?.position
    if (name === 'slingshot') {
      // Match the original camera exactly at peak compression. Before that
      // instant each departure begins on the side its subject occupies.
      const k = 1 - ramp((t - shot.start) / (contactTime[i] - 0.15 - shot.start))
      if (k) {
        const [x, y, z, bank] = {
          0: [5, 2.7, -2, 0.29],
          1: [-5, -3.7, 1, -0.22],
          3: [4, -4, 0, 0.34],
          5: [-2, 5.5, 3, -0.45],
          7: [7, 3.1, 4, 0.23],
        }[i]
        const base = camera.quaternion.clone()
        camera.position.x += x * k
        camera.position.y += y * k
        camera.position.z += z * k
        camera.lookAt(0, -0.46, -5)
        camera.rotateZ(bank)
        camera.quaternion.slerp(base, 1 - k)
      }
    } else if (name === 'launch') {
      // Leave the pilot's wing and crane up to find the immense liner.
      lens(
        m.x + 6 - 7 * q,
        m.y + 1 + 3 * q,
        m.z + 7 + 14 * q,
        m.x - 7 * q,
        m.y + q,
        m.z - 2 - 20 * q,
        46 - 7 * q,
        0.18 - 0.26 * q,
      )
      rim.intensity += 3.5
    } else if (name === 'drift') {
      lens(
        -9 + 8 * q,
        1.8 + 0.85 * q,
        16 - 11 * q,
        2 - 2 * q,
        0,
        -5 + 5 * q,
        32 + 5 * q,
        -0.18 + 0.26 * q,
      )
    } else if (i === 2 && name === 'storm') {
      lens(12 - 9 * q, 4 - 6 * q, 10 - 3 * q, 2, -1, -9, 50, -0.42 + 0.53 * q)
    } else if (i === 3 && seg === 1) {
      if (name === 'lock')
        lens(-8 + 7 * q, 3 - 2 * q, 12 + 5 * q, 0, 0, -8, 48 - 5 * q, 0.31 - 0.24 * q)
      else lens(2 - 2 * q, -1 + q, 11 - 7 * q, 0, 0, -13, 45 + 9 * q, -0.07 + 0.19 * q)
    } else if (i === 4 && name === 'motor') {
      lens(
        m.x + 6 - 3 * q,
        m.y - 1.8 + 2 * q,
        m.z + 4 + 3 * q,
        m.x,
        m.y,
        m.z - 1,
        42 + 7 * q,
        0.23 - 0.33 * q,
      )
    } else if (name === 'escort') {
      lens(8.8 + 1.6 * q, 8 - 3.7 * q, m.z - 7 - 4 * q, 7, 0, m.z, 43 + 6 * q, -0.2 + 0.31 * q)
    } else if (name === 'line') {
      lens(-11 + 13 * q, 2 + 3 * q, 19 + 6 * q, 0, 0, 7 - 9 * q, 49, 0.21 - 0.31 * q)
    } else if (name === 'clear') {
      lens(-9 + 12 * q, -2 + 7 * q, m.z + 6 + 7 * q, -1, 1, m.z - 7 - 4 * q, 46, -0.29 + 0.41 * q)
    } else if (name === 'shift') {
      lens(2 + 3 * q, 13 - 7 * q, 11 + 4 * q, 1, 0, -5, 53, -0.27 + 0.37 * q)
    } else if (name === 'eye') {
      lens(-11 + 7 * q, 1 + q, 6 + 3 * q, m.x * 0.75, m.y * 0.51, m.z - 0.4, 46, 0.23 - 0.3 * q)
    } else if (i === 9 && name === 'listen') {
      // Answer the pod's six knocks on the canopy, no cut on the pause.
      const beat = beats.reduce((v, b) => (b > t ? v : v + Math.exp((b - t) * 9)), 0)
      lens(-4 - 1.5 * q, 2.5 - 1.6 * q, -3 + 10 * q, 0, 0, -0.42, 42 + 3 * q, 0.19 - 0.32 * q)
      flash.color.set(blue)
      flash.position.set(-1, 1.87, -1)
      flash.intensity = 3 + 42 * beat
      put(145, 'ice', -0.31, 0.49, -0.57, 0.12 + 0.93 * beat)
    } else if (name === 'landfall') {
      // Hold the reverse angle until the pilot breaks through, then pull
      // away along the bow to reveal the rescued ships behind the fighters.
      const widen = ramp((q - 0.17) / 0.83)
      lens(
        -9 + 15 * q,
        -2 + 6 * q,
        m.z - 16 - 12 * widen,
        -1,
        1,
        m.z + 6 + 13 * widen,
        48 - 6 * q,
        0.16 - 0.23 * q,
      )
      rim.intensity += 2
    }
    if (!fine) return
    if ((i === 2 && seg === 2) || (i === 3 && seg === 1)) {
      // Three paths radiate from the interrupted transmission. Reverse the
      // propagation when the second side answers.
      for (let j = 0; j < 3; j++) {
        let x, y, z
        for (let k = 0; k <= 36; k++) {
          const u = k / 36,
            theta = 2.094 * j + u * 2 + t * 0.37
          const radius = i === 2 ? 13 + 3 * u : 0.2 + 6 * u
          const X = Math.cos(theta) * radius,
            Y = Math.sin(theta) * radius
          const Z = i === 2 ? -53 + 58 * a - 26 * u : -21 + 21 * u
          const delay = (u + (name === 'response' ? -t : t) * 0.69 + 99) % 1
          if (k)
            line(
              x,
              y,
              z,
              X,
              Y,
              Z,
              i === 2 ? 0.077 : 0.036,
              i === 2 || success ? gold : blue,
              0.14 + 2 * delay ** 6,
            )
          x = X
          y = Y
          z = Z
        }
      }
    } else if ((i === 4 && t >= 4) || (i === 7 && t < 4)) {
      // Lava ejecta rise underneath the convoy. Bridge debris instead
      // cascades from the center outwards, timed to each span's release.
      const lava = i === 4
      for (let j = 0; j < 144; j++) {
        const side = j % 2 ? 1 : -1,
          index = side * (j % 7)
        const age = lava
          ? (t + j * 0.677) % 1.7
          : t - 0.73 - 0.36 * Math.abs(index) - 0.06 * Math.sin(index) - 0.2 * Math.sin(j)
        if (age < 0 || age > 1.7) continue
        const vx = 5 * Math.cos(j * 37),
          vy = lava ? 18 + 6 * Math.sin(j) : 5 * Math.sin(17 * j)
        const x = (lava ? side * 9 : index * 4) + vx * age
        const y = (lava ? -13 : -1) + age * (vy - 9 * age)
        const z = lava ? -31 + (j % 21) + age * 6 : -10 + Math.sin(66 * j) * age * 7
        line(
          x - vx * 0.03,
          y - (vy - 18 * age) * 0.03,
          z - 0.18,
          x,
          y,
          z,
          0.014 + (j % 4) * 0.009,
          0xff852a,
          2 * (1 - age / 1.7),
        )
      }
    } else if (name === 'copies') {
      for (let j = 0; j < 5; j++) {
        const { x, y, z } = props.get('box:' + j).position
        const p = ramp((t - 8 - 0.09 * j) / 1.19)
        line(0, 0, -0.7, x, y, z, 0.022, gold, 1 - p)
        put(
          125 + j,
          success ? 'spark' : 'ice',
          x * p,
          y * p,
          z * p + 0.8,
          1.7 * Math.sin(Math.PI * p) + 0.13,
        )
      }
    } else if (i === 8 && seg === 1) {
      for (let j = 0; j < 5; j++) {
        let x, y, z
        for (let k = 0; k <= 28; k++) {
          const phase = ((flightTime - 4 - 0.23 * j - k * 0.042) * Math.PI) / 2
          const X = 6 * Math.sin(phase),
            Y = 1.8 * Math.sin(phase * 2),
            Z = -4.4 + 10 * Math.cos(phase)
          if (k)
            line(x, y, z, X, Y, Z, 0.053 - 0.001 * k, j % 2 ? blue : 0xed8eff, 0.86 * (1 - k / 28))
          x = X
          y = Y
          z = Z
        }
      }
    } else if (
      name === 'landfall' ||
      name === 'haul' ||
      name === 'clear' ||
      (i === 6 && t > 4.77)
    ) {
      for (let j = 0; j <= 8; j++) {
        const m = props.get('cargo:' + j)
        if (!m?.visible || (i === 7 && !success)) continue
        const { x, y, z } = m.position,
          r = m.scale.x
        v.set(0, 0, 1).applyQuaternion(m.quaternion)
        for (let k = 1; k <= 3; k++) {
          const len = (3 + k * 1.6) * r
          line(
            x + v.x * len,
            y + v.y * len,
            z + v.z * len,
            x,
            y,
            z,
            (0.06 + 0.084 * k) * r,
            name === 'landfall' ? gold : blue,
            0.66 / (k * k),
          )
        }
      }
    }
    if (strokes.count) {
      strokes.visible = true
      strokes.instanceMatrix.needsUpdate = strokes.instanceColor.needsUpdate = true
    }
  }
}
