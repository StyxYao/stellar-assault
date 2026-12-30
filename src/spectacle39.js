// Two beats in each chapter, sampled from the shared flight clock. The same
// instance pools can be reused because the two timetables never overlap.
import { ease36 as ramp } from './transit36.js'
const { sin, cos, exp, max, abs, PI } = Math
const cyan = 0x5feaff,
  ice = 0xc7eeff,
  gold = 0xffaa48,
  red = 0xff521c,
  violet = 0x965aff
// Clearance from the recurring gantries at each of the ten crossings.
const offsetX = [
  [28, 28, 31, 36, 29],
  [36, 29, 29, 29, 30],
]
const offsetY = [
  [-4, -3, 0.5, -3, -4],
  [-1, -4, 0, -4, -3],
]
export function show39({ pose, colour, beam, flare, blast, rock, plate, shard, wheel }) {
  function part(m, c, x, y, z, w, h, d, ax = 0, ay = 0, az = 0, gain = 1) {
    pose(m, x, y, z, w, h, d, ax, ay, az)
    colour(m, c, gain)
  }
  function flash(x, y, z, k, c, f) {
    flare(x, y, z, 2 * k, 1.5 * k, c, 1.9 * f)
    flare(x, y, z + 0.2, 4 * k, k * 0.14, ice, f)
  }
  return ({ leg, stage, age: t, side: s, fade: f }, high, hull) => {
    const a = max(t, 0),
      u = 1 - exp(-a * 1.35),
      hit = f * exp(-a * 2.7) * ramp(1 + t * 4)
    const x = s * (offsetX[leg][stage] + 2 * sin(t * 0.5)),
      y = offsetY[leg][stage] + cos(t * 0.41) * 2,
      z = -53 + 2 * t
    const lit = f * (0.3 + 0.7 * ramp(1 + t / 2))
    if (stage === 0) {
      // Tether fails at the joint. Each half pivots about its torn end.
      const gap = leg ? 8 + sin(t) : u * 5 + a * 1.5
      for (let b = -1; b <= 1; b += 2) {
        const angle = s * (0.29 + b * (leg ? 0.36 : 0.16 * a)),
          dx = sin(angle),
          dy = cos(angle)
        for (let i = 0; i < 9; i++) {
          const r = b * (gap + 2 + i * 4.2),
            X = x + dx * r,
            Y = y + dy * r,
            Z = z - i * 0.75
          const w = i % 3 === 0 ? 5.2 : 3
          part(plate, 0x36465b, X, Y, Z, w, 4.15, w * 0.83, 0.12 * b, 0, -angle)
          for (let j = -1; j <= 1; j += 2) {
            const xx = X + j * dy * 3.1,
              yy = Y - j * dx * 3.1
            part(plate, i % 3 ? 0x84929f : 0xb47942, xx, yy, Z, 1.05, 4, 2.4, 0, 0, -angle)
            beam(xx, yy, Z + 1.24, xx + dx * 2, yy + dy * 2, Z + 1.24, 0.27, i % 3 ? cyan : gold, f)
            if (high) beam(xx, yy, Z + 1.35, X - dx * 1.8, Y - dy * 1.8, Z + 2.3, 0.11, gold, f * 0.62)
          }
          if (!i) flash(X, Y, Z + 3, 3.7, leg ? cyan : red, lit)
        }
      }
      if (!leg) {
        const d = max(-t, 0)
        if (t < 0)
          beam(x - 8 * d, y + 11 * d, z + 7 * d, x - 8 * d - 7, y + 11 * d + 10, z + 7 * d + 6, 0.64, gold, f)
        blast(x, y, z + 1, t, 5.6, f, high ? 34 : 14)
      } else {
        for (let i = 0; i < 5; i++) {
          const d = t - i * 0.26,
            X = x - d * 10,
            Y = y + d * 1.2 + i - 2,
            Z = z + d * 6
          pose(hull, X, Y, Z, 0.62, 0.62, 0.95, 0.1, 1.1, -0.35)
          beam(X + 4, Y, Z + 3, X + 10, Y - 0.76, Z - 2, 0.24, cyan, f)
        }
        flash(x, y, z + 6, 7, cyan, hit)
      }
    } else if (stage === 1) {
      // Separate leader, return stroke and branching afterglow.
      for (let i = 0; i < 7; i++) {
        const b = (i * PI * 2) / 7 + t * 0.13,
          dx = cos(b),
          dy = sin(b)
        const X = x + dx * 14,
          Y = y + dy * 13,
          Z = z + sin(b * 3) * 4
        const delay = leg ? i * 0.12 : (i % 3) * 0.14
        const p = t - delay,
          g = f * (0.15 + ramp(1 + p * 1.7) * exp(-max(0, p) * 1.4) * (0.89 + 0.24 * sin(29 * p)))
        part(shard, 0x778ecc, X, Y, Z, 3.3, 8.6, 3, 0.28, b, b - PI / 2)
        flash(X, Y, Z + 4, 3.5, violet, g * 0.74)
        const n = high ? 12 : 7
        let px = X,
          py = Y,
          pz = Z + 4
        for (let j = 1; j <= n; j++) {
          const r = j / n,
            k = sin(PI * r) * sin(17 * j + 36 * i + 5 * t) * 1.56
          const xx = X + (x - X) * r + dy * k,
            yy = Y + (y - Y) * r - dx * k,
            zz = pz + (z + 7 - pz) / (n - j + 1)
          const l = g * ramp((1 + p * 1.5 - r) * 5 + 1)
          beam(px, py, pz, xx, yy, zz, 0.72, violet, l * 0.68)
          beam(px, py, pz, xx, yy, zz, 0.21, ice, l * 1.85)
          if (j % 4 === 2) beam(px, py, pz, xx + dy * 3, yy - dx * 3, zz, 0.1, cyan, l)
          px = xx
          py = yy
          pz = zz
        }
      }
      flash(x, y, z + 8, 5.6, cyan, 0.68 * hit + 0.22 * lit)
      const radius = 1 + 20 * u
      part(wheel, cyan, x, y, z + 9, radius, radius, radius, 0.51, 0, 0, hit)
    } else if (stage === 2) {
      // A cracked mantle separates along radial faults. On the return the
      // pieces are carried away by the tidal shear of the next crossing.
      const n = high ? 64 : 40
      for (let i = 0; i < n; i++) {
        const b = i * 2.4 + 0.09 * t,
          dist = Math.sqrt((i + 0.5) / n)
        const e = max(0, t - dist * 0.68),
          pull = e * (2 + (i % 6)) * 0.72
        const R = dist * 13 + pull,
          X = x + cos(b) * R + (leg ? s * e * e * 0.91 : 0),
          Y = y + sin(b) * R - (leg ? e * e : 0)
        const Z = z + 9 * Math.sqrt(1 - dist * dist) + e * ((i % 6) - 2)
        const r = (3.1 + sin(i) * 0.66) * (high ? 1 : 1.24)
        part(rock, i % 3 ? 0x806255 : 0xa8937e, X, Y, Z, r, r * 0.89, r * 1.15, i + pull * 0.27, b, i)
        if (i % 2 === 0) {
          const h = lit * (0.28 + 0.72 * ramp(e * 3))
          beam(X, Y, Z + 1.9, x + (X - x) * 0.67, y + (Y - y) * 0.67, z + 10, 0.4, red, h)
          flare(X, Y, Z + 2.3, r * 1.65, r * 0.96, i % 4 ? red : gold, h)
        }
      }
      if (t < 0) {
        const X = x - s * t * 8,
          Y = y - t * 5,
          Z = z + 9 - t * 4
        part(rock, 0x754432, X, Y, Z, 3, 2, 4, t, 1, 2)
        beam(X, Y, Z, X + s * 15, Y + 9, Z + 6, 1.6, red, f * 0.6)
        flash(X, Y, Z + 2, 4, gold, f)
      }
      blast(x, y, z + 13, t, 6, f, high ? 32 : 14)
    } else if (stage === 3) {
      const X = x + s * a * 1.5,
        Y = y - a * a * 0.86
      if (leg) {
        // A final, staggered return volley before the engines fail.
        for (let i = 0; i < 4; i++) {
          const v = t + 1.6 - 0.21 * i,
            d = ramp(v * 0.94),
            w = f * ramp(6 * v) * (1 - ramp(v - 1))
          const nose = X - 10,
            Y0 = Y + 2 * i - 2
          flash(nose, Y0, z + 6, 3.4, red, w)
          beam(nose - 79 * d, Y0 + 12 * d, z + 6, nose - 79 * d + 12, Y0 + 12 * d - 2, z + 6, 0.32, gold, w)
        }
      }
      pose(hull, X, Y, z, 2.6, 2.9, 3.6, 0.11 + a * 0.14, -s * 1.05, a * 0.47)
      for (let i = 0; i < (high ? 9 : 5); i++) {
        const p = t - i * 0.124,
          D = 11 + (i % 3) * 6,
          dx = -s * (35 + D) + s * t * 4,
          dy = 4 + i * 3.5,
          ez = z - 14 + (i % 4) * 5
        pose(hull, dx, dy, ez, 0.71, 0.7, 1.19, 0.1, -s * 1.32, 0.1 * i)
        const c = leg ? gold : cyan,
          stroke = f * ramp((p + 1.04) * 4) * (1 - ramp(p * 2))
        const k = ramp(1 + p * 1.2),
          K = ramp(p * 3)
        beam(
          dx + (X - dx) * K,
          dy + (Y - dy) * K,
          ez + (z - ez) * K,
          dx + (X - dx) * k,
          dy + (Y - dy) * k,
          ez + (z - ez) * k,
          0.22,
          c,
          stroke,
        )
        flash(dx, dy, ez + 1, 3, c, stroke)
        if (i % 3 === 0) blast(X + s * (i - 3) * 2, Y + i * 0.27, z + 6, p, 4, f, high ? 19 : 8)
      }
    } else {
      const theta = leg ? -1 : 1,
        turn = theta * (1.3 - abs(t) * (0.7 + 0.18 * abs(t)))
      if (leg) {
        for (let i = 0; i < 6; i++) {
          const d = t - 0.18 * i,
            r = 2 + 16 * ramp(d * 0.65),
            l = f * ramp(d * 6) * (1 - ramp(d * 0.66))
          part(wheel, i % 2 ? cyan : gold, x, y, z + 5 + 1.8 * i, r, r, r, 0.6 * sin(turn), i * 0.29, turn, l)
        }
      }
      for (let i = 0; i < 4; i++) {
        const r = (9 + i * 2.7) * (1 - 0.33 * u)
        part(wheel, i % 2 ? violet : cyan, x, y, z + i, r, r, r, 0.04, (i % 2) * 0.45 * sin(t), turn, lit)
      }
      for (let i = 0; i < 60; i++) {
        const b = (i * PI) / 30,
          dx = sin(b),
          dy = cos(b),
          r = 16 * (1 - 0.33 * u)
        beam(
          x + dx * r,
          y + dy * r,
          z + 4,
          x + dx * (r - (i % 5 ? 0.74 : 2.4)),
          y + dy * (r - (i % 5 ? 0.74 : 2.4)),
          z + 4,
          i % 5 ? 0.13 : 0.45,
          i % 5 ? cyan : gold,
          f,
        )
      }
      for (let i = 0; i < 10; i++) {
        const b = turn + theta * i * t * 0.074,
          r = i === 0 ? 14 : 12
        beam(
          x,
          y,
          z + 5,
          x + sin(b) * r,
          y + cos(b) * r,
          z + 5,
          i ? 0.19 : 0.53,
          i ? violet : ice,
          lit / (1 + i * 0.27),
        )
      }
      for (let i = 0; i < (high ? 14 : 8); i++) {
        const b = i * 2.4 + turn,
          R = (3 + i * 1.32) * (0.36 + 0.64 * ramp(abs(t) * 0.85)),
          k = 0.2 + i * 0.03
        pose(hull, x + R * cos(b), y + R * sin(b), z + 7 + i * 0.55, k, k, k, 0.3, turn + i, b)
        flare(x + R * cos(b), y + R * sin(b), z + 8 + i * 0.55, k * 6, k * 4, violet, f)
      }
      flash(x, y, z + 16, 8, ice, hit)
    }
  }
}
