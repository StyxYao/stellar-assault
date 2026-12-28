import * as T from 'three'

const carbon = 0x132235,
  titanium = 0x9eb6ce,
  pearl = 0xe3ecf3,
  copper = 0xd28b42

// All fixed hardware is baked into the existing two batches. Coordinates
// follow the wing spars, launcher centres and shield arc in signature().
export function trimAirframe(k, code, body, accent, light) {
  for (const s of [-1, 1]) {
    const panel = (paint, y, h, pts, lit = false) =>
      k.plate(
        paint,
        pts.map(([x, z]) => [s * x, z]),
        y,
        h,
        lit,
      )
    const line = (paint, x, z, u, v, y, w, h, lit = false) =>
      k.box(
        paint,
        ((x + u) * s) / 2,
        y,
        (z + v) / 2,
        w,
        h,
        Math.hypot(u - x, v - z),
        0,
        lit,
        s * Math.atan2(u - x, v - z),
      )
    // A flush socket with a machined shoulder, insulated inner race and lens.
    function socket(x, z, y, r) {
      const disc = (c, lift, top, base, h, lit = false) =>
        k.add(new T.CylinderGeometry(top * r, base * r, h, 12), c, s * x, y + lift, z, 0, 0, 0, lit)
      disc(carbon, 0, 0.92, 1.08, 0.06)
      disc(titanium, 0.042, 0.77, 0.93, 0.03)
      disc(carbon, 0.06, 0.64, 0.65, 0.012)
      disc(light, 0.068, 0.46, 0.48, 0.011, true)
      disc(body, 0.08, 0.24, 0.34, 0.023)
    }
    // Spar-local coordinates keep the inset aligned with each tapered wing.
    function cuff(x, z, u, v, w, y, paint, length) {
      const point = (t, f) => [
        x + (u - x) * t + (0.14 - 0.29 * t) * f,
        z + 0.014 + (v - z - 0.014) * t + (w * 0.58 * (1 - t) + 0.07 * t) * f,
      ]
      const skin = (c, lift, depth, pts, lit) =>
        panel(
          c,
          y + 0.136 + lift,
          depth,
          pts.map(([t, f]) => point(t * length, f)),
          lit,
        )
      skin(carbon, 0, 0.038, [
        [0.05, 0.05],
        [1, 0.27],
        [0.84, 0.62],
        [0.22, 0.99],
        [0.07, 0.85],
      ])
      skin(paint, 0.038, 0.021, [
        [0.06, 0.08],
        [0.97, 0.28],
        [0.38, 0.37],
        [0.22, 0.87],
        [0.08, 0.8],
      ])
      skin(titanium, 0.06, 0.008, [
        [0.065, 0.09],
        [0.92, 0.28],
        [0.11, 0.2],
      ])
      skin(
        light,
        0.04,
        0.01,
        [
          [0.37, 0.45],
          [0.88, 0.36],
          [0.41, 0.59],
        ],
        true,
      )
    }

    if (code === 1) {
      // Double delta with offset pivots and a cooling comb behind each one.
      cuff(0.86, -0.91, 2.89, -0.34, 1.5, 0.2, body, 0.87)
      cuff(0.79, 0.23, 2.57, 1.35, 1.04, 0.2, body, 0.78)
      socket(1.22, -0.52, 0.396, 0.155)
      socket(1.17, 0.68, 0.396, 0.125)
      for (let i = 0; i < 5; i++) {
        const x = 1.49 + i * 0.096
        line(
          i === 0 ? copper : carbon,
          x,
          -0.51 + i * 0.038,
          x - 0.085,
          -0.23 + i * 0.016,
          0.358,
          0.05,
          0.041,
        )
      }
    } else if (code === 2) {
      // Reverse-sweep interceptors carry two stepped fences and serrated tips.
      cuff(0.75, -0.14, 2.21, -2.15, 1.34, 0.2, pearl, 0.88)
      cuff(0.69, 0.46, 2.25, -0.84, 0.84, 0.13, body, 0.87)
      for (let i = 0; i < 3; i++) {
        const x = 1.12 + 0.13 * i,
          z = -0.25 - 0.2 * i
        panel(carbon, 0.326, 0.102, [
          [x, z],
          [x + 0.11, z - 0.21],
          [x + 0.12, z - 0.05],
          [x + 0.04, z + 0.16],
        ])
        line(
          i === 0 ? light : accent,
          x + 0.054,
          z + 0.047,
          x + 0.101,
          z - 0.125,
          0.441,
          0.034,
          0.015,
          i === 0,
        )
      }
      socket(0.99, -0.13, 0.401, 0.102)
    } else if (code === 3) {
      // Recessed bearing on the existing shoulder, louvres on the rear deck.
      socket(1.41, -0.36, 0.535, 0.255)
      for (let j = 0; j < 5; j++) {
        const x = 1.52 + j * 0.132
        line(j === 4 ? copper : titanium, x, 0.98, x + 0.014, 0.65, 0.431, 0.083, 0.047)
      }
      panel(carbon, 0.517, 0.034, [
        [1.86, 0.02],
        [2.105, 0.11],
        [2.112, 0.633],
        [1.96, 0.61],
      ])
      for (let j = 0; j < 4; j++)
        line(
          j === 0 ? light : titanium,
          1.938 + 0.014 * j,
          0.153 + 0.12 * j,
          2.071,
          0.202 + 0.12 * j,
          0.568,
          0.046,
          0.036,
          j === 0,
        )
      k.pipe(titanium, s * 1.53, 0.18, -1.384, 0.199, 0.178, 0.037, false, 16)
      k.pipe(carbon, s * 1.53, 0.18, -1.409, 0.16, 0.147, 0.02, false, 16)
      k.pipe(light, s * 1.53, 0.18, -1.423, 0.094, 0.109, 0.015, true, 12)
    } else if (code === 4) {
      // Stepped induction collars and a bridge across all three launch rails.
      for (let j = 0; j < 3; j++) {
        const x = s * (1.42 + j * 0.31),
          z = -2.31 + j * 0.46
        for (const [offset, r, tint, d] of [
          [0.17, 0.16, carbon, 0.21],
          [0.09, 0.168, titanium, 0.046],
          [0.25, 0.169, accent, 0.067],
          [0.31, 0.15, copper, 0.05],
        ]) {
          k.pipe(tint, x, 0.18, z + offset, r, r * 0.95, d, false, 10)
        }
        k.pipe(titanium, x, 0.18, 0.81 - 0.1 * j, 0.17, 0.177, 0.088, false, 10)
      }
      panel(carbon, 0.288, 0.083, [
        [1.23, -0.96],
        [2.17, -0.52],
        [2.16, -0.12],
        [1.21, -0.51],
      ])
      panel(body, 0.379, 0.049, [
        [1.24, -0.94],
        [2.146, -0.51],
        [2.071, -0.21],
        [1.29, -0.54],
      ])
      line(titanium, 1.27, -0.89, 2.131, -0.487, 0.436, 0.056, 0.02)
      for (let j = 0; j < 3; j++) socket(1.42 + 0.31 * j, -0.686 + 0.14 * j, 0.423, 0.103)
    } else if (code === 5) {
      // A continuous pair of concentric rails underneath the segmented shield.
      function arc(r, y, width, paint, lit) {
        const g = new T.TorusGeometry(r, width, 5, 28, 2.69)
        g.rotateZ(-1.27)
        g.rotateX(Math.PI / 2)
        g.scale(s, 1, 1.05)
        k.add(g, paint, s * 0.76, y, 0, 0, 0, 0, lit)
      }
      arc(1.775, 0.176, 0.072, carbon)
      arc(1.767, 0.244, 0.022, light, true)
      arc(2.04, 0.143, 0.034, titanium)
      for (let j = 1; j < 14; j += 3) {
        const a = j * 0.206 - 1.27
        k.box(
          titanium,
          s * (0.76 + 1.86 * Math.cos(a)),
          0.301,
          1.96 * Math.sin(a),
          0.46,
          0.066,
          0.098,
          0,
          false,
          -s * a,
        )
      }
    } else if (code === 6) {
      cuff(0.53, -1.5, 2.53, 1.88, 1.38, 0.2, titanium, 0.91)
      cuff(0.56, 0.12, 1.5, 2.5, 0.77, 0.11, body, 0.93)
      for (let j = 0; j < 3; j++) {
        const x = 1.21 + 0.165 * j,
          z = -0.03 + 0.28 * j
        k.add(
          new T.OctahedronGeometry(1).scale(0.078, 0.119, 0.64),
          j === 1 ? accent : body,
          x * s,
          0.378,
          z,
          0,
          s * 0.46,
        )
        line(light, x - 0.11, z - 0.22, x + 0.15, z + 0.3, 0.474, 0.018, 0.012, true)
      }
    } else if (code === 7) {
      // Articulated-looking feather roots follow the five stepped wing levels.
      for (let j = 0; j < 5; j++)
        cuff(
          0.61 + 0.11 * j,
          -0.83 + 0.26 * j,
          2.57 - 0.21 * j,
          1.63 + 0.3 * j,
          0.76,
          0.24 + 0.045 * j,
          j % 2 ? body : copper,
          0.65 + j * 0.055,
        )
      socket(1.159, 0.625, 0.614, 0.121)
    } else if (code === 8) {
      cuff(0.63, -0.73, 2.67, -1.64, 1.31, 0.26, titanium, 0.85)
      cuff(0.6, -0.26, 2.93, -0.48, 1.23, 0.22, body, 0.72)
      cuff(0.82, 0.24, 2.87, 1.88, 0.82, 0.2, titanium, 0.76)
      cuff(0.72, 0.62, 2.25, 2.51, 0.69, 0.17, body, 0.86)
      socket(1.148, -0.686, 0.457, 0.125)
      socket(1.254, 0.752, 0.396, 0.092)
    }
  }
}
