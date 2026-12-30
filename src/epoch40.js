import { ease36 as ease } from './transit36.js'
import { surfaces40 } from './horizon40.js'

const { sin, cos, exp, PI, abs, max } = Math
const blue = 0x60ceff,
  white = 0xddefff,
  gold = 0xffb84c,
  lava = 0xff511c,
  violet = 0x9773ff
const palettes = [blue, 0x67ffe3, lava, gold, violet]

// Three passages in each system. All transforms are analytical, including
// the rewind in the final chapter. A spectator can join on any frame.
export function epochStage40({ pool, pose, colour, flare, beam, blast, rock, shard, wheel }) {
  const { moon, deck, light } = surfaces40(pool)
  function put(mesh, c, x, y, z, w, h, d, ax = 0, ay = 0, az = 0, gain = 1) {
    pose(mesh, x, y, z, w, h, d, ax, ay, az)
    colour(mesh, c, gain)
  }
  return ({ leg: l, stage, side: s, age: t, fade: f, z }, high, hull) => {
    const collapse = stage===4 && l===1
    moon.material.uniforms.collapse44.value = collapse ? ease((t+1.7)/3.5) : 0
    const fixed = stage === 2 || (l === 1 && stage !== 3)
    const x = collapse ? s*22 : fixed ? s * 36 : s * (30 + 0.33 * t * t - t * 0.48),
      y = fixed ? 3 : 3 + sin(0.47 * t + l) * 2.6
    const h = max(t, 0),
      kick = exp(-h * 2.8) * ease(1 + t * 4),
      open = ease((t + 1) / 3.6)
    const tone = palettes[stage]
    light(t, kick)
    function nova(a, b, c, size, intensity = 1) {
      flare(a, b, c, size * 2.8, size * 2, tone, intensity * f)
      flare(a, b, c + 0.3, size * 3.55, size * 0.11, white, intensity * f)
    }
    function ships(n, stop, tilt) {
      for (let i = 0; i < n; i++) {
        const k = (i % 2 ? 1 : -1) * Math.ceil(i / 2),
          u = t - 0.28 * abs(k)
        const q = stop ? 0.135 - Math.hypot(0.135, u) : u
        const X = x - s * (q * 3.88 + abs(k) * 0.66),
          Y = y + k * 2.22 + q * tilt,
          Z = z + 12 + q * 1.8 - abs(k) * 2
        const size = i ? 0.36 : 0.76
        pose(hull, X, Y, Z, size, size, size * 1.27, -tilt * 0.16, s * 1.89, 0.25 * s * sin(0.7 * q))
        const tail = 5 * size
        flare(X + s * tail, Y - tilt * tail * 0.24, Z - tail * 0.33, size * 4, size * 2, tone, 1.6 * f)
        beam(
          X + s * tail,
          Y - tilt * tail * 0.24,
          Z - tail * 0.33,
          X + s * (tail + 9),
          Y - tilt * (tail + 9) * 0.24,
          Z - tail * 0.33 - 3,
          0.13,
          tone,
          0.72 * f,
        )
      }
    }
    function world(size, orbit) {
      const r = size
      put(moon, tone, x + s * 8, y - 3, z - 22, r, r, r, 0.14, 0.076 * t, 0.48)
      if (orbit) {
        // Perspective annulus of rubble, with the far side hidden by the planet.
        const n = high ? (stage === 2 && l === 2 ? 44 : 88) : 42
        for (let i = 0; i < n; i++) {
          const a = i * 2.39996 + t * (0.19 + 0.031 * (i % 4)),
            d = size * (1.19 + 0.045 * (i % 7))
          const b = cos(a) * d,
            w = 0.22 + 0.18 * (i % 8)
          put(
            rock,
            i % 5 ? 0x8999b1 : tone,
            x + s * 8 + b,
            y - 3 + 0.33 * b + 0.2 * d * sin(a),
            z - 22 + 0.92 * d * sin(a),
            w,
            w * 0.68,
            w * 0.74,
            a,
            i,
            t * 0.52,
          )
        }
      }
    }
    if (stage === 0) {
      // Twin drydock jaws, followed by the damaged orbital array and finally
      // an emergency launch down a line of sequentially firing coils.
      if (l === 1) world(16, false)
      for (let i = 0; i < 12; i++) {
        const u = i - 5.5,
          angle = u * 0.149 + 0.19 * t
        const spread = l === 1 ? 20 + open * 4 : 6 + 7 * ease((t + 2 - 0.19 * i) / 2)
        for (const b of [-1, 1]) {
          const X = x + (l === 1 ? b * spread * cos(angle) : s * (u * 0.94 + b * spread))
          const Y = y + (l === 1 ? spread * sin(angle) : l === 2 ? b * spread : 3.45 * u)
          const Z = z + (l === 2 ? u * 4.4 : 2 * cos(angle))
          const a = l === 1 ? angle : l === 2 ? 0 : -s * 0.265
          put(
            deck,
            i % 4 ? tone : gold,
            X,
            Y,
            Z,
            l === 2 ? 14 : 5,
            l === 1 ? 2.8 : 3.24,
            l === 2 ? 4.1 : 9,
            0,
            0,
            a,
          )
          const k = ease(1 - abs(t * 4 - u) * 0.44)
          if (l === 2) nova(X, Y - b * 1.9, Z + 2, 3, k * 1.55)
          else {
            put(deck, gold, X + b * 3 * cos(a), Y + b * 3 * sin(a), Z, 1.3, 2.2, 12, 0, 0, a)
            beam(X, Y, Z + 4.6, X + 2.3 * cos(a), Y + 2.3 * sin(a), Z + 4.6, 0.24, tone, f * (0.7 + k))
          }
        }
      }
      if (l === 1) {
        blast(x - s * 20, y, z, t, 6, f, high ? 32 : 12)
        blast(x - s * 17, y + 8, z, t - 0.56, 4, f, 16)
      } else ships(l === 2 ? 11 : 5, false, l === 2 ? 1.54 : -0.34)
    } else if (stage === 1) {
      // Piezoelectric spires, suspended storm and avalanche. Segments share
      // exact endpoints even as the flash crawls between the two electrodes.
      if (l === 1) world(16, true)
      const count = high ? 34 : 20
      for (let i = 0; i < count; i++) {
        const k = i / count,
          b = i % 2 ? 1 : -1,
          a = i * 2.4 + t * 0.12
        const d = l === 1 ? 19 : 12
        const wave = ease((t + 2 - 2 * k) / 1.35)
        const X = x + cos(a) * d * (l === 2 ? 0.65 : 1),
          Z = z + sin(a) * d
        const Y = y + b * (l === 1 ? 13 + sin(a) * 4 : 20 - 6 * wave) + (l === 2 ? -1.83 * h * h : 0)
        const w = 1.3 + 1.2 * sin(i * 38) ** 2,
          H = 6 + 8 * k
        put(
          shard,
          i % 4 ? violet : tone,
          X,
          Y,
          Z,
          w,
          H,
          w,
          0.14 * sin(a),
          a,
          l === 1 ? -cos(a) * b : l === 2 ? 0.48 + s * 0.24 * h : cos(a) * 0.28,
        )
        if (i % 2) flare(X, Y - b * H * 0.73, Z + 2, 4, 5, i % 3 ? violet : tone, f * (0.38 + 0.42 * kick))
      }
      for (let line = 0; line < (high ? 5 : 3); line++) {
        const pulse = 0.22 + 0.78 * ease(1 - abs(t - line * 0.26) * 2.8)
        let X = x,
          Y = y + 15,
          Z = z + 12
        for (let j = 1; j <= 19; j++) {
          const k = j / 19
          const xx = x + sin(k * PI) * (sin(line * 4 + j * 13 + t * 21) * 2 + 4 * (line - 2))
          const yy = y + 15 - k * 30,
            zz = z + 12 + sin(j * 3.51) * 2
          beam(X, Y, Z, xx, yy, zz, 0.12 + 0.16 * pulse, line % 2 ? white : tone, f * pulse)
          X = xx
          Y = yy
          Z = zz
        }
      }
      nova(x, y, z + 14, 4.8, kick * 1.3)
    } else if (stage === 2) {
      // Ring shadow, tidal eruption and a moonlet crossing the terminator.
      world(l === 2 ? 24 : 20, l !== 1)
      const X = x - s * 5,
        Y = y + 5,
        Z = z + 1
      if (l === 2) {
        const b = 8.6
        put(moon, gold, X - s * 1.42 * t, Y + 13 - t * .6, Z + 14, b, b, b, 0.55, t * 0.18, 0)
      }
      if (!l) ships(7, false, -1.58)
      else
        for (let i = 0; i < (high ? 54 : 25); i++) {
          const a = i * 2.4,
            u = (t + 12 + i * 0.71) % 4
          const r = (0.56 + 0.44 * cos(i * 31) ** 2) * f * ease(u * 3) * ease(4 - u)
          const xx = X + s * u * (4 * cos(a) - 3),
            yy = Y + u * (9 + 6 * sin(a)) - u * u * 4,
            zz = Z + u * (4 + sin(a))
          put(rock, i % 4 ? 0x59382d : lava, xx, yy, zz, r, r * 1.4, r, a, u, a)
          beam(
            xx,
            yy,
            zz,
            xx - s * (cos(a) * 4 - 3) * 0.23,
            yy - (9 + 6 * sin(a) - 8 * u) * 0.23,
            zz - 0.98,
            r * 0.32,
            gold,
            r,
          )
        }
      blast(X, Y, Z, t, 6.9, f, high ? 36 : 14)
      nova(X, Y, Z + 5, 9, 0.39 + kick)
    } else if (stage === 3) {
      // Sun mirrors furl one by one. The second array refocuses onto the
      // carrier, then the returning flotilla is backlit by a failed mirror.
      for (let i = 0; i < 10; i++) {
        const a = (i * PI) / 5 + 0.055 * t,
          m = ease((t + 2 - i * 0.21) / 2.38)
        const rho = 6 + 3 * m + l
        for (let j = 0; j < 6; j++) {
          const d = rho + j * 2.45,
            X = x + cos(a) * d,
            Y = y + sin(a) * d,
            Z = z + j * (l === 1 ? 1.3 : -0.89)
          const w = 1 + j * 0.86
          put(deck, i % 3 ? gold : white, X, Y, Z, w, 2.35, 0.8, l === 2 ? 0.4 * m : 0, m * 1.05, a - PI / 2)
          beam(X, Y, Z + 0.65, X + 2.32 * cos(a), Y + 2.32 * sin(a), Z + 0.65, 0.16, gold, f)
        }
        if (l === 1) beam(x + cos(a) * rho, y + sin(a) * rho, z, x, y, z + 16, 0.21, gold, f * (0.25 + kick))
      }
      // The focal point sits just above the mirror, so the escort crosses
      // in front of the corona. Keep its disk small enough to read the sails.
      nova(x, y, z + 6, 5.2, 0.58 + kick)
      for (let i = 0; i < 3; i++) {
        const r = (3.6 + i * 1.08 + 0.56 * sin(t * 2 + i)) * f
        put(
          wheel,
          i === 1 ? white : gold,
          x,
          y,
          z + 3 + i,
          r,
          r,
          r,
          0.35 * sin(t + i),
          0.24 * cos(t + i),
          t,
          f,
        )
      }
      if (high)
        for (let i = 0; i < 40; i++) {
          const a = 2.4 * i + 0.19 * t
          const q = (t * 0.41 + 6 + i * 0.382) % 1,
            d = 4 + q * q * 17
          const u = cos(a),
            v = sin(a),
            r = 0.13 * f * sin(q * PI)
          beam(x + u * d, y + v * d, z + 6, x + u * (d + q * 2.4), y + v * (d + q * 2.4), z + 6.1, r, gold, f)
        }
      if (l === 1) blast(x, y, z + 16, t, 5, f, 24)
      else ships(l === 2 ? 13 : 3, false, l === 2 ? -0.8 : 1.7)
    } else {
      // Recursive bridges fold through the same six-second interval.
      // The ships retrace their own trails. The orbital rings change handedness.
      if (collapse) {
        // Keep the fractal bridge behind the planet. Six streams accelerate
        // into the exposed throat, with the individual stones retaining mass.
        const X=x, Y=y+1, Z=z+4
        if(t<1.8) put(moon,0xb395ff,X,Y,Z,15,15,15,.16,t*.082,.21)
        const run=ease((t+1.6)/1.2)*ease((3.3-t)/1.35)
        for(let i=0;i<(high?96:48);i++){
          const u=(i*.61803399+8+t*.46)%1
          const a=i%6*PI/3+2.4*u*u+t*.55+.16*sin(i*4.2)
          const r=(1-u*u)*(12+4*sin(i*9.3))
          const xx=X+r*cos(a), yy=Y+r*sin(a), zz=Z+16.5+2.1*sin(a*3)
          const b=run*ease(u*6)*ease((1-u)*9)*(.17+.42*(1+sin(i*3.7)))
          if(b<.005)continue
          put(rock,i%4?0x746172:0xff8853,xx,yy,zz,b,b*.7,b*.88,a,i,t*2.4)
          if(i%2===0) beam(xx,yy,zz,xx+b*sin(a)*2,yy-b*cos(a)*2,zz-.6,b*.17,i%4?violet:gold,run*1.3)
        }
        nova(X,Y,Z+18,2.1,run*(.12+.6*kick))
        flare(X,Y,Z+18.1,28,.26,0xffdeaa,run*(kick+.44))
      }
      const loop = sin((t * PI) / 3)
      for (let i = 0; i < (high ? 10 : 6); i++) {
        const k = i * 0.51 + l,
          a = k + loop * (l === 1 ? -0.7 : 0.54)
        const r = (19 - i * 1.42) * (1 + 0.1 * sin(k + t))
        const count = 3 + l
        for (let j = 0; j < count; j++) {
          const theta = a + (2 * PI * j) / count,
            X = x + r * cos(theta),
            Y = y + r * sin(theta),
            Z = z - i * 3.5 - (collapse ? 17 : 0)
          put(
            deck,
            i % 2 ? blue : violet,
            X,
            Y,
            Z,
            r * 1.95 * Math.tan(PI / count),
            1.45,
            3,
            0,
            0,
            theta + PI / 2,
          )
          const half = r * 0.94 * Math.tan(PI / count)
          const dx = half * sin(theta),
            dy = half * cos(theta)
          beam(X - dx, Y + dy, Z + 1.54, X + dx, Y - dy, Z + 1.54, 0.18, i % 2 ? blue : violet, f * 0.74)
          if (i % 2 === 0) flare(X + dx, Y - dy, Z + 2, 5, 5, tone, 0.74 * f)
        }
      }
      if (l === 2)
        for (let i = 0; i < 12; i++) {
          const r = f * (3 + i * 0.59 + loop)
          put(
            wheel,
            i % 2 ? blue : violet,
            x,
            y,
            z + 3 - i,
            r,
            r,
            r,
            loop + i * 0.16,
            -loop,
            0.27 * i,
            f * 0.73,
          )
        }
      if (l !== 1) ships(9, true, 1.32)
      nova(x, y, z + 8, 5, kick)
    }
  }
}
