import * as T from 'three'

const steel = 0x879fb6,
  dark = 0x102033,
  hot = 0xe9fcff
// Recessed exhausts, shrouded lances and a ribbed charge bus. These all
// bake into the existing two Kit batches, including the rear control foils.
export function flightDeck(k, code, body, accent, light) {
  const family = Math.floor(code / 3)
  for (const sign of [-1, 1]) {
    const panel = (color, y, h, outline, lit = false) =>
      k.plate(
        color,
        outline.map(([x, z]) => [x * sign, z]),
        y,
        h,
        lit,
      )
    const nacelle = (x, y, z, r) => {
      k.pipe(dark, x * sign, y, z + 0.05, r * 0.94, r * 1.08, 0.12, false, 12)
      k.pipe(steel, x * sign, y, z + 0.12, r * 0.87, r * 0.99, 0.055, false, 12)
      k.pipe(dark, x * sign, y, z + 0.15, r * 0.76, r * 0.82, 0.039, false, 12)
      k.pipe(light, x * sign, y, z + 0.172, r * 0.58, r * 0.69, 0.028, true, 12)
      k.pipe(hot, x * sign, y, z + 0.19, r * 0.26, r * 0.41, 0.023, true, 8)
    }
    const shard = (color, x, y, z, w, h, d, tilt, lit = false) =>
      k.add(new T.OctahedronGeometry(1).scale(w, h, d), color, x * sign, y, z, 0, tilt * sign, 0, lit)

    // Edge lighting for the air intakes, visible during the bank.
    panel(dark, 0.225, 0.049, [
      [0.22, -1.05],
      [0.41, -0.31],
      [0.37, 0.02],
      [0.26, -0.16],
    ])
    panel(
      light,
      0.277,
      0.009,
      [
        [0.235, -0.97],
        [0.316, -0.68],
        [0.32, -0.56],
        [0.26, -0.7],
      ],
      true,
    )
    // Running gear beneath the tail, split between the two exhausts.
    for (let j = 0; j < 3; j++) {
      k.box(steel, 0.14 * sign, 0.148 - j * 0.088, 1.49, 0.196, 0.03, 0.1, sign * 0.18)
      k.box(j ? light : accent, 0.14 * sign, 0.12 - j * 0.088, 1.532, 0.104, 0.018, 0.032, 0, true)
    }
    if (family === 0) {
      // Laminar leading edge and swept rails leave a clean delta silhouette.
      panel(body, 0.146, 0.065, [
        [0.17, -1.95],
        [0.42, -1.05],
        [0.57, -0.38],
        [0.38, -0.49],
      ])
      panel(accent, 0.22, 0.016, [
        [0.195, -1.8],
        [0.32, -1.36],
        [0.5, -0.49],
        [0.42, -0.58],
      ])
      if (code === 0) {
        panel(accent, 0.12, 0.01, [
          [0.223, -3.25],
          [0.302, -2.38],
          [0.25, -1.95],
        ])
        panel(
          light,
          0.139,
          0.008,
          [
            [0.23, -3.1],
            [0.246, -2.41],
            [0.235, -2.19],
          ],
          true,
        )
        nacelle(1.54, 0.09, 1.33, 0.085)
      }
      if (code === 1) nacelle(2.24, 0.07, 1.19, 0.18)
      if (code === 2) nacelle(1.62, 0.09, 0.64, 0.14)
    } else if (family === 1) {
      // Forward armoured chin and two thermal rails for the Force battery.
      panel(dark, -0.11, 0.21, [
        [0.02, -2.38],
        [0.34, -2.14],
        [0.59, -0.98],
        [0.28, -0.04],
      ])
      panel(body, 0.103, 0.102, [
        [0.02, -2.38],
        [0.29, -2.09],
        [0.49, -1.02],
        [0.31, -0.54],
        [0.24, -1.68],
      ])
      panel(accent, 0.216, 0.018, [
        [0.04, -2.31],
        [0.245, -2.09],
        [0.38, -1.52],
        [0.29, -1.69],
      ])
      for (let i = 0; i < 4; i++)
        k.box(
          i === 0 ? light : dark,
          (0.311 + i * 0.027) * sign,
          0.219,
          -1.48 + i * 0.097,
          0.108,
          0.013,
          0.041,
          0,
          i === 0,
          -sign * 0.26,
        )
      if (code === 3) {
        nacelle(1.53, 0.18, 1.53, 0.335)
        // Replace the slab-like shoulder with a layered, vented heat sink.
        panel(dark, 0.34, 0.065, [
          [0.91, -0.62],
          [1.44, -1.04],
          [2.18, -0.13],
          [2.24, 0.86],
          [1.29, 1.15],
        ])
        panel(body, 0.416, 0.098, [
          [0.98, -0.63],
          [1.39, -1.03],
          [2.14, -0.04],
          [2.16, 0.69],
          [1.3, 0.53],
        ])
        panel(accent, 0.522, 0.015, [
          [1.17, -0.72],
          [1.38, -0.96],
          [2.11, -0.04],
          [2.05, 0.11],
        ])
        for (let i = 0; i < 6; i++)
          k.box(
            i % 3 === 0 ? light : dark,
            (1.24 + i * 0.12) * sign,
            0.541,
            0.24,
            0.063,
            0.02,
            0.37,
            0,
            i % 3 === 0,
            sign * 0.32,
          )
        k.pipe(steel, 1.53 * sign, 0.18, -1.25, 0.28, 0.225, 0.09)
        k.pipe(dark, 1.53 * sign, 0.18, -1.32, 0.22, 0.19, 0.1)
        k.pipe(light, 1.53 * sign, 0.18, -1.381, 0.145, 0.139, 0.042, true)
      } else if (code === 4) {
        for (let i = 0; i < 3; i++) {
          const x = 1.42 + i * 0.31,
            z = -0.5 + i * 0.18,
            d = 3.62 - 0.56 * i
          nacelle(x, 0.18, z + d * 0.5 + 0.02, 0.159)
          k.pipe(steel, x * sign, 0.18, z - d * 0.5, 0.165, 0.135, 0.17)
          k.pipe(dark, x * sign, 0.18, z - d * 0.5 - 0.09, 0.126, 0.099, 0.067)
          k.pipe(light, x * sign, 0.18, z - d * 0.5 - 0.13, 0.064, 0.072, 0.02, true)
          k.box(light, x * sign, 0.343, z, 0.031, 0.013, d * 0.67, 0, true)
        }
      } else {
        nacelle(1.51, 0.09, 1.19, 0.187)
        for (let i = 0; i < 4; i++)
          k.pipe(i % 2 ? steel : dark, 1.51 * sign, 0.09, -0.96 + i * 0.58, 0.197, 0.228, 0.161, false, 10)
        k.pipe(dark, 1.51 * sign, 0.09, -1.11, 0.154, 0.121, 0.123, false, 10)
        k.pipe(light, 1.51 * sign, 0.09, -1.18, 0.083, 0.091, 0.043, true, 10)
        k.box(accent, 1.51 * sign, 0.31, -0.095, 0.046, 0.038, 1.84, 0, true)
        for (let i = 0; i < 10; i++) {
          const a = i * 0.25 - 1.13
          k.box(
            dark,
            (0.76 + 1.63 * Math.cos(a)) * sign,
            0.15,
            1.71 * Math.sin(a),
            0.12,
            0.106,
            0.46,
            0,
            false,
            -sign * a,
          )
          k.box(
            light,
            (0.76 + 1.64 * Math.cos(a)) * sign,
            0.21,
            1.71 * Math.sin(a),
            0.039,
            0.032,
            0.26,
            0,
            true,
            -sign * a,
          )
        }
      }
    } else {
      // Stealth family. Recess the normal rudders beneath split crystal spines.
      shard(body, 0.44, 0.29, -1.05, 0.154, 0.149, 1.49, 0.22)
      shard(accent, 0.48, 0.39, -0.83, 0.088, 0.095, 1.2, 0.22)
      shard(light, 0.47, 0.46, -0.79, 0.024, 0.039, 0.76, 0.21, true)
      for (let j = 0; j < 3; j++) {
        const x = 0.77 + j * 0.17,
          z = 0.96 - 0.24 * j
        shard(dark, x, 0.34, z, 0.119, 0.26, 1.06, 0.32)
        shard(accent, x, 0.4, z, 0.11, 0.22, 1.01, 0.32)
        shard(light, x + 0.037, 0.53, z + 0.04, 0.019, 0.054, 0.62, 0.32, true)
      }
      if (code === 6) nacelle(1.45, 0.09, 1.94, 0.096)
    }
  }
}

export function nozzlePair(detail, light) {
  // The paired Blender nozzles exceed 35k triangles. Beyond the hangar,
  // expose the existing low-poly turbine blades already in the fuselage.
  const lod = new T.LOD(),
    close = new T.Group(),
    far = new T.Group()
  for (const sign of [-1, 1]) {
    const nozzle = detail('engine', light)
    nozzle.position.set(0.65 * sign, 0, 1.46)
    close.add(nozzle)
  }
  lod.name = 'nozzles'
  far.visible = false
  return lod.addLevel(close, 0).addLevel(far, 11.3, 0.085)
}
