// Use the native witness events as sync points. Detail within each shot is
// scheduled locally on the audio clock, never across an entire cutscene.
export function sceneAudio42(i, kind, layer) {
  const charge = kind === 'charge',
    hit = kind === 'burst'
  if (i === 0) {
    // Horizon gun charges on the left. The lance crosses the frame at 2.86s.
    if (charge) {
      layer('draw', 0.43, 2.53, 0.72, 1.55, 1.55, -0.76, -0.36, 4100, 0.82)
      layer('shear1', 2.85, 0.29, 0.73, 0.74, 1.41, -0.84, 0.08, 7000)
    } else if (hit) {
      layer('wave', 0, 1.91, 0.69, 0.91, 0.49, 0, 0.19, 4300)
      for (let n = 0; n < 4; n++)
        layer('body3' + (n % 3), n * 0.23, 0.56, 0.52 - 0.068 * n, 0.87, 0.61, 0.43 - 0.23 * n, -0.2, 3720)
    } else {
      layer('plate1', 0, 0.4, 0.42, 0.65, 0.46, 0.59, 0.36, 2380)
      layer('tide', 0.08, 2.97, 0.58, 0.98, 0.56, 0.58, -0.27, 1390)
    }
  } else if (i === 1) {
    // A brittle ring fails a joint at a time. Crackle travels around its rim.
    if (charge) {
      layer('draw', 0, 2.78, 0.47, 1.44, 1.44, -0.47, 0.32, 2580, 0.44)
      for (const [n, d] of [0.45, 1.73, 2.38, 2.82].entries())
        layer('plate' + (n % 3), d, 0.26, 0.24 + 0.046 * n, 1.34, 0.69, 0.42 - 0.27 * n, -0.24, 4170)
    } else if (hit) {
      layer('wave', 0, 1.41, 0.52, 1.35, 0.89, -0.26, 0.18, 3520)
      for (let n = 0; n < 7; n++) {
        const x = 0.81 * Math.cos(n * 1.21)
        layer('shear' + (n % 3), n * 0.094, 0.37, 0.48 - 0.035 * n, 1.08, 0.72, x, 0.7 * x, 7130)
      }
    } else {
      layer('depth', 0, 2.36, 0.51, 0.91, 0.72, 0.21, -0.7, 1120)
      for (const [n, d] of [0.09, 0.76, 1.82].entries())
        layer('body2' + n, d, 0.58, 0.37 - n * 0.08, 0.77, 0.55, 0, n % 2 ? -0.77 : 0.78, 2790)
    }
  } else if (i === 2) {
    // Two masses converge, briefly drop away, then throw out opposite plumes.
    if (charge) {
      layer('draw', 0, 2.97, 0.63, 1.35, 1.35, -0.91, -0.13, 1950, 0.5)
      layer('depth', 0, 2.94, 0.44, 0.74, 0.95, 0.91, 0.09, 1240, 0.16)
    } else if (hit) {
      layer('wave', 0, 2.45, 0.81, 0.7, 0.41, 0, 0, 2280)
      layer('body30', 0.042, 0.7, 0.57, 0.65, 0.41, 0, 0.16, 1900)
      layer('tide', 0.49, 2.25, 0.69, 0.91, 0.57, 0.05, -0.21, 1250, 0.14)
    } else {
      layer('depth', 0, 3.07, 0.62, 0.77, 0.47, 0, 0.63, 1450)
      layer('shear1', 0.15, 0.78, 0.41, 0.52, 0.27, 0.07, -0.87, 3510)
      layer('shear2', 0.52, 0.81, 0.36, 0.48, 0.28, 0.14, 0.88, 3100)
    }
  } else if (i === 3) {
    // Convoy passes from left to right, the shield blooms at 2s, buckles
    // 1.4s after impact. Its two attempts to reply are mechanically paired.
    if (charge) {
      layer('tide', 0, 2.49, 0.37, 1.28, 0.77, -0.82, 0.76, 2200)
      layer('draw', 2, 0.98, 0.57, 1.1, 1.64, 0, 0.22, 2900, 0.19)
      layer('body11', 2, 0.33, 0.33, 1.28, 0.97, -0.49, 0, 5080)
      layer('shear0', 2.85, 0.31, 0.48, 1.21, 0.96, 0.82, 0, 5100)
    } else if (hit) {
      layer('plate2', 0, 0.34, 0.65, 0.83, 0.64, 0, -0.14, 5900)
      layer('body21', .021, .52, .56, 1.41, .67, .26, -.21, 3470)
      layer('depth', 0.022, 1.31, 0.55, 1.1, 0.75, 0.38, -0.51, 1310)
      layer('shear0', 1.28, 0.45, 0.44, 0.87, 0.63, -0.47, 0.39, 4120)
      layer('wave', 1.39, 1.37, 0.49, 1.14, 0.58, -0.36, 0.43, 2740)
    } else {
      layer('tide', 0, 2.52, 0.41, 1.18, 0.78, 0.59, -0.54, 1320)
      for (const d of [0, 0.17, 1.51, 1.68])
        layer('body12', d, 0.37, d < 1 ? 0.33 : 0.14, 1.08, 0.79, d < 1 ? -0.53 : 0.62, 0, 3790)
    }
  } else {
    // The last reel runs backwards. No false forward impact at the middle
    // cut. The bright contact in setpiece41 occurs at 6.14, 190ms into fall.
    if (charge) {
      layer('depth', 0, 2.68, 0.34, 0.68, 1.22, 0.66, 0.06, 1390)
      layer('rewind', 0.12, 0.81, 0.47, 1, 1, 0.19, 0.81, 6490)
      layer('plate2', 0.92, 0.24, 0.29, 1.43, 1, 0.73, 0.66, 5800)
    } else if (hit) {
      layer('draw', 0, 2.93, 0.69, 1.4, 1.4, -0.48, 0, 4180, 0.54)
      for (const [n, d] of [0.08, 1.23, 2.08].entries())
        layer('rewind', d, 0.81, 0.25 + n * 0.16, 1, 1, n % 2 ? -0.75 : 0.72, 0, 7190)
    } else {
      layer('rewind', 0, 0.19, 0.47, 1, 1, 0.7, 0, 5600)
      layer('gear35', 0.19, 0.79, 0.77, 1, 1, 0, 0, 7110)
      layer('wave', 0.205, 1.22, 0.43, 1.31, 0.89, 0, 0, 1410)
      layer('body31', 1.16, 0.69, 0.18, 0.81, 0.46, 0, -0.47, 1680)
    }
  }
}
