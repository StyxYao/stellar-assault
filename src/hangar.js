// The same airframes appear in the hangar, play, wingmen and every in-engine film.
export function signature(k, code, light) {
  const paint = [0x185591, 0xf5b533, 0xcd194a, 0xc9a76d, 0x204584, 0xd9ede1, 0x5642c4, 0x971234, 0x943cbf][
      code
    ],
    shell = [0xdfe9ff, 0x2e435a, 0x1d2331, 0x565768, 0x1e304c, 0x95bfc9, 0x322f58, 0x1b1c2c, 0x403459][
      code
    ],
    carbon = 0x132134
  for (let sign of [-1, 1]) {
    const slab = (color, pts, y = 0.16, h = 0.064, e = false) =>
      k.plate(
        color,
        pts.map(([x, z]) => [x * sign, z]),
        y,
        h,
        e,
      )
    const strut = (x, z, r, len, y = 0.09) => {
      k.pipe(shell, sign * x, y, z, r * 0.33, r, len, false, 10)
      k.pipe(carbon, sign * x, y, z + len * 0.35, r * 1.05, r, Math.min(0.13, len * 0.2), false, 12)
      k.pipe(light, sign * x, y, z + len * 0.5, r * 0.78, r, 0.067, true)
      k.box(paint, x * sign, y + r * 0.77, z, 0.085, 0.04, len * 0.52)
    }
    function vane(x, z, x1, z1, w, y = 0.2) {
      const p = [
        [x, z],
        [x1, z1],
        [x1 - 0.12, z1 + 0.21],
        [x + 0.1, z + w],
      ]
      slab(carbon, p, y, 0.1)
      slab(
        paint,
        [
          [x, z + 0.014],
          [x1, z1],
          [x1 - 0.15, z1 + 0.07],
          [x + 0.14, z + w * 0.58],
        ],
        y + 0.11,
        0.029,
      )
      slab(
        light,
        [
          [x + 0.12, z + w * 0.78],
          [x1 - 0.1, z1 + 0.145],
          [x1 - 0.12, z1 + 0.2],
          [x + 0.16, z + w * 0.92],
        ],
        y + 0.106,
        0.017,
        true,
      )
    }
    if (code === 0) {
      vane(0.29, -1.39, 1.74, 0.85, 1.18, 0.18)
      strut(1.54, 0.49, 0.079, 1.67)
      slab(
        shell,
        [
          [0.16, -1.34],
          [0.22, -3.41],
          [0.38, -1.97],
          [0.32, -0.9],
        ],
        0.016,
        0.094,
      )
    } else if (code === 1) {
      vane(0.86, -0.91, 2.89, -0.34, 1.5)
      vane(0.79, 0.23, 2.57, 1.35, 1.04)
      strut(2.24, 0.28, 0.172, 1.8, 0.07)
    } else if (code === 2) {
      vane(0.75, -0.14, 2.21, -2.15, 1.34)
      vane(0.69, 0.46, 2.25, -0.84, 0.84, 0.13)
      strut(1.62, -0.32, 0.128, 1.91)
    } else if (code === 3) {
      for (let j = 0; j < 4; j++) {
        const dx = 1.14 + j * 0.33
        k.box(
          j % 2 ? paint : shell,
          dx * sign,
          0.11,
          0.14 + j * 0.12,
          0.29,
          0.43,
          1.94 - j * 0.17,
          sign * 0.12,
        )
        k.box(light, dx * sign, 0.34, -0.27 + j * 0.15, 0.185, 0.03, 0.17, 0, true)
      }
      strut(1.53, 0.14, 0.31, 2.76, 0.18)
    } else if (code === 4) {
      vane(0.88, 0.2, 1.56, -2.23, 0.93)
      for (let j = 0; j < 3; j++) {
        const m = 1.42 + j * 0.31
        strut(m, -0.5 + j * 0.18, 0.156, 3.62 - 0.56 * j, 0.18)
      }
    } else if (code === 5) {
      for (let n = 0; n < 14; n++) {
        const a = n * 0.206 - 1.27
        k.box(
          n % 3 ? paint : carbon,
          sign * (0.76 + 1.88 * Math.cos(a)),
          0.17,
          1.98 * Math.sin(a),
          0.32,
          0.22,
          0.375,
          0,
          false,
          -sign * a,
        )
        k.box(
          light,
          sign * (0.76 + 1.92 * Math.cos(a)),
          0.29,
          1.98 * Math.sin(a),
          0.086,
          0.03,
          0.317,
          0,
          true,
          -sign * a,
        )
      }
    } else if (code === 6) {
      vane(0.53, -1.5, 2.53, 1.88, 1.38)
      vane(0.56, 0.12, 1.5, 2.5, 0.77, 0.11)
      strut(1.45, 0.73, 0.088, 2.4)
    } else if (code === 7) {
      for (let j = 0; j < 5; j++)
        vane(0.61 + j * 0.11, -0.83 + j * 0.26, 2.57 - j * 0.21, 1.63 + j * 0.3, 0.76, 0.24 + j * 0.045)
    } else {
      vane(0.63, -0.73, 2.67, -1.64, 1.31, 0.26)
      vane(0.6, -0.26, 2.93, -0.48, 1.23, 0.22)
      vane(0.82, 0.24, 2.87, 1.88, 0.82)
      vane(0.72, 0.62, 2.25, 2.51, 0.69, 0.17)
    }
  }
}
export function rig(k, n) {
  if (n < 1) return
  const color = [
    0xff5945, 0xf64577, 0xff833a, 0xff493e, 0xffb63f, 0xff3260, 0xca63ff, 0xff3957, 0xef6924, 0xa66bff,
    0xff6b4f, 0xcc73ff, 0xffad37, 0xff5387, 0xf34746,
  ][n]
  for (let dir of [-1, 1]) {
    const fin = (x, z, h) => {
      k.plate(
        0x3a4057,
        [
          [0.42, -0.58],
          [x, z],
          [x - 0.14, z + 0.32],
          [0.42, 0.6],
        ].map(([a, b]) => [a * dir, b]),
        h,
        0.16,
      )
      k.pipe(color, x * dir, h + 0.07, z, 0.105, 0.09, 0.56, true)
    }
    if (n === 1 || n === 5 || n === 11)
      for (let j = 0; j < 1 + Math.floor(n / 5); j++)
        fin(1.72 - 0.26 * j, n === 5 ? -1.78 : 1.28 - j * 0.28, 0.04 + j * 0.19)
    if ([3, 4, 8, 10, 12].includes(n))
      for (let j = 0; j < 1 + (n % 3); j++) {
        const a = (1.1 + 0.45 * j) * dir
        k.pipe(0x5b6379, a, 0.22, -0.04, 0.34, 0.25, 1.53)
        k.pipe(color, a, 0.22, 0.77, 0.21, 0.28, 0.11, true)
        k.box(0xb0b5cc, a, 0.5, 0.04, 0.26, 0.14, 0.94)
      }
    if (n === 2 || n === 6 || n === 9 || n === 13) fin(n === 9 ? 2.2 : 1.88, n === 2 ? 0.7 : -1.53, 0.29)
    if (n === 7 || n === 14)
      for (let j = -1; j < 2; j++)
        k.box(0x6d4266, dir * (1.34 + j * 0.18), j * 0.52, 0, 0.26, 1.38, 0.5, dir * 0.49)
  }
  if ([2, 6, 9, 10, 12, 13, 14].includes(n)) {
    k.hoop(color, 0.86 + n * 0.047, 0.043, -0.3, true, 8 + (n % 3) * 8)
    if (n >= 9) k.hoop(0x7787af, 1.73, 0.09, -0.57, false, n === 14 ? 6 : 12)
  }
}
