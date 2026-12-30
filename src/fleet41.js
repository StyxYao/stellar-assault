// Long shots of neighbouring lanes. All locations are analytic functions of
// local flight time, including fragments and guided ordnance during a seek.
import { Euler, Vector3 } from 'three'
import { Kit } from './models.js'
import { ease36 as ease } from './transit36.js'
const { sin, cos, exp, abs, max, min, PI } = Math
const cold = 0x64eaff,
  hot = 0xff793d,
  pearl = 0xffefc5,
  violet = 0xb29eff
const dark = 0x263449,
  china = 0xadbdd1,
  copper = 0xad6046

// Separated rail spines, exposed broadside magazines and a raised command island.
function keel() {
  const k = new Kit()
  k.chamfer = true
  k.shell(dark, [
    [-7, 0.43, 0, 0.35],
    [-2, 1.65, 0, 0.8],
    [4, 1.92, 0, 1.36],
    [7, 1.25, 0, 1.1],
  ])
  for (const s of [-1, 1]) {
    k.plate(
      copper,
      [
        [s * 0.6, -5],
        [s * 2.6, -9],
        [s * 3.4, 1],
        [s * 2.3, 5],
        [s * 0.8, 4],
      ],
      -0.41,
      0.78,
    )
    // Stepped heat vanes and a forked rail tip instead of a flat nose.
    for (let i = 0; i < 4; i++) {
      const x = s * (3.41 + 0.05 * i)
      const z = 0.2 + i * 1.2
      k.plate(
        i % 2 ? 0x607382 : dark,
        [
          [s * 2, z - 1.3],
          [x, z - 0.7],
          [x + s * (1 + i * 0.21), z + 1.3],
          [s * 2, z + 0.45],
        ],
        -0.25,
        0.55,
      )
      k.box(hot, x, 0.33, z + 0.48, 0.12, 0.06, 0.91, 0, true)
    }
    for (const d of [-1, 1]) {
      k.pipe(0x7d8ca7, s * 2.55, 0.2 + d * 0.31, -8.7, 0.18, 0.26, 2.96, false, 8)
      k.pipe(hot, s * 2.55, 0.2 + d * 0.31, -10.12, 0.15, 0.14, 0.2, true, 8)
    }
    k.box(dark, s * 2.5, 0.25, -1, 1.18, 1.14, 14)
    k.box(hot, s * 2.5, 0.87, -2, 0.22, 0.06, 12, 0, true)
    k.box(0x673934, s * 1.45, 0, 4.6, 1.1, 2.1, 4)
    for (let i = 0; i < 6; i++) {
      const z = -4.6 + i * 1.66
      k.box(i % 3 === 0 ? china : copper, s * 2.7, 0.08, z, 1.75, 1.53, 1.25)
      k.box(hot, s * 3.59, 0.17, z, 0.05, 0.37, 0.95, 0, true)
      k.pipe(0x677589, s * 1.4, 1.18, z, 0.25, 0.31, 2.25, false, 6)
    }
    k.pipe(dark, s * 1.46, 0.02, 6.77, 0.59, 0.72, 1.8)
    k.pipe(hot, s * 1.46, 0.02, 7.7, 0.49, 0.42, 0.15, true)
  }
  k.box(china, 0, 1.4, 2, 1.99, 1.2, 5.1)
  k.box(dark, 0, 2, 3, 1.52, 1.95, 1.6)
  k.box(pearl, 0, 2.76, 3, 1.76, 0.21, 1.85, 0, true)
  return k.done()
}

// Needle interceptor with split leading edges and paired ion nozzles.
function kite() {
  const k = new Kit()
  k.chamfer = true
  k.shell(china, [
    [-6, 0.06, 0, 0.05],
    [-1, 0.9, 0.2, 0.87],
    [2, 1.15, 0, 0.46],
    [4, 0.38, 0, 0.4],
  ])
  for (const s of [-1, 1]) {
    k.plate(
      0x52658e,
      [
        [s * 0.35, -3],
        [s * 6, 2.6],
        [s * 6.2, 4.5],
        [s * 1, 2.5],
      ],
      -0.17,
      0.34,
    )
    k.plate(
      cold,
      [
        [s * 0.72, -3.25],
        [s * 6.2, 2.5],
        [s * 6.01, 2.97],
        [s * 0.64, -2.66],
      ],
      0.17,
      0.08,
      true,
    )
    k.plate(
      china,
      [
        [s * 1.8, -0.65],
        [s * 5, 2.65],
        [s * 5.7, 4.16],
        [s * 4.3, 3.38],
      ],
      0.2,
      0.19,
    )
    k.plate(
      dark,
      [
        [s * 4.6, 2.3],
        [s * 6.2, 3.2],
        [s * 5.8, 5.7],
        [s * 5.15, 4.0],
      ],
      -0.2,
      0.29,
    )
    k.pipe(cold, s * 5.88, 0.01, 4.22, 0.078, 0.13, 1.8, true)
    k.pipe(dark, s * 1.38, 0.05, 1.67, 0.49, 0.37, 5.63, false, 7)
    k.pipe(cold, s * 1.38, 0.05, 4.58, 0.36, 0.28, 0.21, true)
    k.box(china, s * 1.96, 0.64, 3.26, 0.18, 1.78, 2.17, -s * 0.64)
  }
  return k.done()
}

// The reactor ring is mounted upright between the sail roots.
function toroid() {
  const k = new Kit()
  k.chamfer = true
  k.hoop(0x685995, 2.78, 0.51, 0, false, 24)
  k.hoop(violet, 2.31, 0.14, 0, true, 32)
  // A second hoop, split bus bars and recessed rails remain legible during the reversal.
  for (const sign of [-1,1]){
    k.hoop(dark,2.68,.23,sign*.53,false,32)
    k.hoop(0x5be6ff,2.51,.098,sign*.69,true,32)
    k.hoop(0xffb35b,2.96,.057,sign*.44,true,32)
  }
  for (const s of [-1, 1]) {
    // Conductive turbines catch the light as the sail turns edge-on.
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) * PI) / 6
      const x = s * 2.5 * sin(a),
        y = 2.5 * cos(a)
      k.box(china, x, y, 0, 0.41, 0.81, 1.22, -s * a)
      k.box(violet, x, y, -0.65, 0.15, 0.58, 0.21, -s * a, true)
    }
    k.pipe(dark, s * 2.7, 0, 0, 0.88, 0.55, 8, false, 8)
    k.pipe(violet, s * 2.7, 0, 4.1, 0.61, 0.56, 0.23, true)
    for (const b of [-1, 1]) {
      k.box(china, 2.99 * s, b * 2.22, 0, 0.65, 4.68, 2.85, -s * b * 0.31)
      for(let j=0;j<4;j++){
        const r=j*1.03, angle=-s*b*.31
        k.box(dark,s*(2.87+.31*r),b*(1.02+.96*r),0,.18,.91,2.95,angle)
        k.box(j===3?0xffb968:violet,s*(2.98+.31*r),b*(1.02+.96*r),0,.09,.18,2.96,angle,true)
      }
    }
  }
  return k.done()
}

export function fleet41({ batch, pose, beam, flare, blast, wheel, colour, plate }) {
  const gunship = batch(keel(), 16),
    swept = batch(kite(), 16),
    loop = batch(toroid(), 16)
  for (const [arr, name] of [
    [gunship, 'broadside'],
    [swept, 'kite'],
    [loop, 'toroid'],
  ])
    for (const mesh of arr) mesh.name = 'fleet41/' + name

  const pivot = new Euler(),
    mount = new Vector3()
  function muzzle(type, x, y, z, k, pitch, yaw, bank, d) {
    // Mirrored rail guns, interceptor under-wing pods and sail nacelles.
    const rail = type === gunship,
      sail = type === loop
    mount
      .set(d * (rail ? 2.55 : sail ? 2.7 : 1.38), rail ? 0.2 : 0, rail ? -10.22 : sail ? -4 : -1.2)
      .multiplyScalar(k)
      .applyEuler(pivot.set(pitch, yaw, bank))
    mount.x += x
    mount.y += y
    mount.z += z
    return mount
  }
  function trail(x, y, z, s, a, colour, glow, span) {
    const dx = sin(a),
      dz = cos(a)
    const X = x + dx * s,
      Y = y,
      Z = z + dz * s
    flare(X, Y, Z, (2.6 * s) / 4, (1.28 * s) / 4, colour, glow)
    beam(X, Y, Z, X + span * dx, Y, Z + span * dz, 0.037 * s, colour, glow * 0.74)
  }

  // A missile bends through an offset waypoint. Sample two positions of
  // the same parabola so the filament remains tangent at each endpoint.
  function fire(mode, ax, ay, az, x, y, z, p, sign, c, f, heavy, high) {
    if (p < 0 || p > 1 || f <= 0) return
    const dx = x - ax,
      dy = y - ay,
      dz = z - az
    if (p < 0.21) flare(ax, ay, az + 0.3, heavy ? 6 : 3, heavy ? 3 : 1.9, pearl, f * (1 - p / 0.21))
    if (mode === 1) {
      const rise = sign * (heavy ? 21 : 13)
      const r = max(0, p - 0.093)
      const Y = ay + dy * p + rise * 4 * p * (1 - p)
      beam(
        ax + dx * r,
        ay + dy * r + rise * 4 * r * (1 - r),
        az + dz * r,
        ax + dx * p,
        Y,
        az + dz * p,
        0.21,
        c,
        f * 0.9,
      )
      // Three progressively cooler sections describe the contrail.
      if (high)
        for (let i = 0; i < 3; i++) {
          const a = max(0, r - 0.07 * i),
            b = max(0, a - 0.07)
          if (a === b) break
          beam(
            ax + dx * a,
            ay + dy * a + rise * 4 * a * (1 - a),
            az + dz * a,
            ax + dx * b,
            ay + dy * b + rise * 4 * b * (1 - b),
            az + dz * b,
            0.22 + i * 0.12,
            c,
            f * (0.38 - 0.13 * i),
          )
        }
      flare(ax + dx * p, Y, az + dz * p, heavy ? 6 : 2.61, heavy ? 3.2 : 1.8, pearl, f)
    } else if (mode === 2) {
      const on = ease(p * 3),
        off = ease((p - 0.75) * 4)
      const w = heavy ? 0.48 : 0.19
      beam(
        ax + dx * off,
        ay + dy * off,
        az + dz * off,
        ax + dx * on,
        ay + dy * on,
        az + dz * on,
        w * 2,
        c,
        0.36 * f,
      )
      beam(ax + dx * off, ay + dy * off, az + dz * off, ax + dx * on, ay + dy * on, az + dz * on, w, pearl, f)
      // A short white packet races down the beam during its hold.
      if (high && on === 1 && off === 0) {
        const m = (p - 1 / 3) * 2.4
        flare(ax + dx * m, ay + dy * m, az + dz * m, 5, 1.7, pearl, f)
      }
      if (on === 1) flare(x, y, z + 1, 5, 2, c, f * (1 - off))
    } else if (mode === 3) {
      let X = ax,
        Y = ay,
        Z = az
      const w = sin(PI * p)
      if (heavy && high) {
        // Counter-wound arcs contract into a single central discharge.
        for (const s of [-1, 1]) {
          let A = ax,
            B = ay,
            C = az
          for (let i = 1; i <= 13; i++) {
            const q = i / 13,
              h = s * sin(q * PI) * w * 5,
              a = q * PI * 4 + sign * 10 * p
            const D = ax + dx * q,
              E = ay + dy * q + h * cos(a),
              F = az + dz * q + h * sin(a)
            beam(A, B, C, D, E, F, 0.19, pearl, w * f * 0.78)
            A = D
            B = E
            C = F
          }
        }
      }
      for (let i = 1; i <= 7; i++) {
        const q = i / 7,
          h = sin(q * PI) * 2.1 * w
        const xx = ax + dx * q,
          yy = ay + dy * q + h * sin(i * 7.9 + p * 12),
          zz = az + dz * q + h * cos(14 * p + 3 * i)
        beam(X, Y, Z, xx, yy, zz, heavy ? 0.36 : 0.23, c, w * f)
        X = xx
        Y = yy
        Z = zz
      }
    } else {
      for (let i = 0; i < (heavy ? 1 : 3); i++) {
        const a = max(0, p * (heavy ? 1 : 1.3) - i * 0.16 - 0.13),
          b = min(1, p * (heavy ? 1 : 1.3) - i * 0.16)
        if (a >= b) continue
        beam(
          ax + dx * a,
          ay + dy * a,
          az + dz * a,
          ax + dx * b,
          ay + dy * b,
          az + dz * b,
          heavy ? 0.44 : 0.16,
          c,
          f,
        )
      }
    }
  }
  return function engage(cue, j, high, hull, ark, aspect, exposure = null) {
    const { index, t, fade, leg } = cue
    const act = Math.floor(t / 11.8),
      u = t - act * 11.8,
      hit = u - 6.68
    const side = (act + index) % 2 ? 1 : -1
    const stage = index % 5
    const rank = (index + act * 3 + (j.active ? leg * 2 : 2)) % 5
    const mode = (act + leg + stage + (j.active ? 0 : 2)) % 4
    // A last partial shot should show survivors leaving, never restart a
    // doomed convoy without enough time to see the impact.
    const left = j.active ? -j.exit - 4 : 17 - t
    const retreat = left + u < 7.65
    const egress = ease((u - 7.9) / 3.65)
    const arrive = 1 - ease(u / 3)
    // A truncated final flyby can peak inside the gate's fade-out.
    // Hold the hull in frame until its flash, then allow a shorter exit.
    const edge = left < 3 && !retreat ? 1 - ease(left / 1.38) : 1 - fade
    const out = 395 * max(arrive, egress, edge) ** 2
    const fit = min(1, max(0.53, aspect * 0.81 + 0.18))
    const fall = max(0, hit)
    const colourA = [cold, 0x90fbff, pearl, hot, violet][stage]
    const colourB = stage === 1 ? violet : stage === 3 ? cold : hot
    const victim = stage === 3
    const size = victim ? 3.17 : stage === 4 ? 1.96 : stage === 1 ? 1.79 : 1.39
    const victimHull = victim ? ark : stage === 4 ? loop : stage === 1 ? hull : gunship
    // Keep the combat plane clear of the glass, salvage and mirrored
    // ships. A raking pass approaches while a missile battery falls back.
    const floor = !j.active || victim ? 52 : stage === 4 ? 104 : 85
    const dive = ease((u - 0.84) / 6.1)
    const z = -floor - (mode === 1 ? 7 + dive * 19 : 6 + 31 * (1 - dive)) + 5 * egress
    const drift = 2.35 * sin(0.76 * u + index)
    const hurt = (stage + act + leg) % 4
    // An off-axis pilot can pan the point of impact beyond a tall phone.
    // Bring the target's whole flight path inward, keeping the opposing
    // formation spaced out. Never attach the fleet itself to the player.
    // On the second hit the route has turned, but the convoy must retrace
    // the same line. Centre both passes equally on tall displays.
    const targetFit = cue.reprise && victim
      ? min(fit, max(.18, aspect * .72 - .16 * (1-ease((aspect-.48)/.49))))
      : j.active && !victim
      ? min(fit, max(0.44, aspect * 0.96))
      : min(fit, max(0.28, aspect * 0.72))
    const clearance = (fit - targetFit) * 36
    const x = side * (targetFit * (32 + 4 * cos(0.56 * u)) + out + fall * fall * (hurt === 2 ? 4.7 : 0.7))
    const horizon = j.active ? 13 : 6.15 + (index===9 && cue.reprise ? 10.5 : 0)
    const y = horizon + drift + (rank - 2) * 1.67 - (hurt === 2 ? 1.2 : hurt === 3 ? -3.7 : 3.9) * fall * fall
    if (!retreat) {
      // Initial torque follows the broadside hit, then a slower tumble.
      const kick = sin(fall * 8) * exp(-fall * 3)
      const broadside45 = cue.reprise && index===9 ? 1.14*ease((u-1.5)/3.4)*(1-egress) : 0
      const yaw = side * (1.04 - broadside45 - 0.74 * egress + kick * 0.25)
      const pitch = -fall * 0.27 + 0.31 * kick
      const bank = side * (0.23 + fall * (hurt === 0 ? 0.26 : 1.24) + 0.41 * kick)
      // Reuse the same analytic victim and escort poses for an earlier
      // exposure. It must never spawn extra shots, debris or flashes.
      const ship = exposure || pose
      ship(victimHull, x, y, z, size, size, size, pitch, yaw, bank)
      if (!exposure && hit < 0 && broadside45>.01){
        for(const s of [-1,1]){
          mount.set(s*2.7*size,0,4.23*size).applyEuler(pivot.set(pitch,yaw,bank))
          flare(x+mount.x,y+mount.y,z+mount.z,4,4,cold,fade*1.4)
        }
      } else if (!exposure && hit < 0) trail(x, y, z, (victim ? 2.35 : stage === 4 ? 4.2 : 6) * size, yaw, colourB, fade, 9)
      if (!exposure && high && hit >= 0 && hit < 3.1) {
        // The ruptured turbine tumbles with the hull, shedding hot metal.
        mount
          .set(size, 0.35 * size, (victim ? 2 : stage === 4 ? 3.7 : 5) * size)
          .applyEuler(pivot.set(pitch, yaw, bank))
        const A = x + mount.x,
          B = y + mount.y,
          C = z + mount.z
        const heat = fade * (1 - ease(hit / 3.1))
        flare(A, B, C + 1.5, 7, 4, hurt === 3 ? violet : hot, heat * (1.8 + 0.5 * cos(26 * hit)))
        for (let i = 0; i < 7; i++) {
          const u = (hit * 1.55 + i * 0.347) % 1
          const a = i * 2.4 + hit * 1.7
          const dx = side * (10 + 4 * cos(a)),
            dy = 8 * sin(a) + hit * 4
          const v = max(0, u - 0.16)
          beam(
            A + dx * v,
            B + dy * v,
            C + 4 * v,
            A + dx * u,
            B + dy * u,
            C + 4 * u,
            0.14,
            i % 2 ? hot : pearl,
            heat * (1 - u),
          )
        }
      }
      // Ark escorts separate on different planes, peeling away from the breach.
      if (victim) {
        for (const s of [-1, 1]) {
          const bank = ease((hit + 1.2) / 3.5)
          const X = x + side * (s * 4 + 7 + 23 * bank)
          const Y = horizon + drift + s * (10 + 17 * bank) + egress * 49 * s
          const Z = z - 22 + 3 * s
          const a = side * (1.1 - bank * 2.23)
          ship(ark, X, Y, Z, 1.9, 1.9, 1.9, 0.24 * s, a, s * (0.11 + 0.76 * bank))
          if (!exposure) trail(X, Y, Z, 4.52, a, cold, fade, 6)
        }
      }
    }
    if (exposure) return
    const n = high ? [7, 5, 9, 4, 6][rank] : [4, 3, 5, 3, 4][rank]
    const scatter = ease((hit + 0.43) / 2.6)
    const q = retreat ? ease(u / 2.4) : scatter
    for (let i = 0; i < n; i++) {
      const d = i % 2 ? 1 : -1,
        r = Math.ceil(i / 2)
      const theta = (2 * PI * i) / n + u * 0.44
      const dx =
        rank === 0
          ? 5 * r
          : rank === 1
            ? cos(theta) * 10
            : rank === 2
              ? (i % 3) * 6
              : rank === 3
                ? i * 5
                : cos(theta) * 5
      const dy =
        rank === 0
          ? d * r * 6.2
          : rank === 1
            ? sin(theta) * 11
            : rank === 2
              ? (Math.floor(i / 3) - 1) * 11
              : rank === 3
                ? sin(u + i) * 7
                : sin(theta) * 13
      // Scatter within the same depth rank. Alternating by ship ID on
      // a 3x3 lattice would send two neighbouring rows through each other.
      const depth = rank === 0 ? r * 14 : rank === 2 ? (i % 3) * 14 : i * 14
      const peel =
        rank === 0 ? d * (7 + 3 * r) : rank === 2 ? dy * 1.46 : rank === 3 ? (i - 1.5) * 8 : dy * 1.22
      const depart = ease((u - 7.25 - i * 0.2) / 2.6)
      const X = -side * (clearance + fit * (29 + dx + 4 * cos(u * 0.75 + i * 0.18)) + max(out, depart * 100) + q * 9)
      const Y = horizon + 1 + dy + 4 * cos(u * 0.82) + q * peel
      const swoop = sin(PI * ease((u - 1.6) / 7.5))
      const Z = z - depth + 2 + (mode === 0 ? -22 * (1 - swoop) : mode === 2 ? -21 * swoop : -8 * q)
      const type = retreat
        ? swept
        : stage === 4 || mode === 3
          ? loop
          : i === 0 && rank === 3
            ? gunship
            : rank === 0 || mode === 1 || i % 3 !== 1
              ? swept
              : hull
      const k = type === gunship ? 0.85 : type === loop ? 0.74 : i === 0 ? 0.72 : 0.51
      const a = -side * (1.39 - 0.52 * arrive - q * 2.13)
      const pitch = 0.07 * sin(theta) + (0.14 * peel * q) / 20
      const bank = d * (0.19 + q * 0.8) + 0.31 * sin(u + theta)
      pose(type, X, Y, Z, k, k, k, pitch, a, bank)
      trail(
        X,
        Y,
        Z,
        (type === gunship ? 7.6 : type === swept ? 4.6 : type === loop ? 4 : 5.5) * k,
        a,
        colourA,
        fade,
        5 + q * 11,
      )
      if (retreat || u < 2.12 || hit >= 0) continue
      const last = i === 0 && hit >= -0.85
      const cadence = [1.47, 2.15, 2.45, 1.23][mode]
      const beat = (u - 2.12 - i * 0.14) % cadence
      const life = last ? 1 + hit / 0.85 : beat / [0.66, 1.37, 0.77, 0.42][mode]
      const gun = muzzle(type, X, Y, Z, k, pitch, a, bank, d)
      // The lead ship opens its capacitors before the final volley. Keep
      // the last strike on the shared 6.68s audio and combat mark.
      if (i === 0 && hit > -1.34 && hit < -0.85) {
        const charge = ease((hit + 1.34) / 0.49)
        flare(gun.x, gun.y, gun.z, 4 + 8 * charge, 2 + charge, colourA, fade * charge)
        flare(gun.x, gun.y, gun.z + 0.2, 3, 3, pearl, fade * charge)
      }
      if (last || hit < -0.85) fire(mode, gun.x, gun.y, gun.z, x, y, z, life, d, colourA, fade, last, high)
      if (high && !last && life > 0.92 && life < 1.16 && hit < -0.85) {
        // A surface glint registers the ranging shots before the kill.
        const g = fade * (1 - ease((life - 0.92) / 0.24))
        flare(x - side * 3, y + 1.45 * d, z + 4.5, 4.4, 2.6, colourA, g)
      }
      // Independently timed point defence, shooting back along the upper bank.
      if (i < 3 && hit < -1.2) {
        const salvo = (u - 2.93 - i * 0.68) / 0.91
        fire(mode === 0 ? 2 : 0, x, y + 1, z, X, Y, Z, salvo, -d, colourB, fade * 0.95, false, high)
        if (high && salvo > 0.91 && salvo < 1.31) {
          const glint = fade * (1 - ease((salvo - 0.91) / 0.4))
          flare(X, Y, Z + 2, 6, 2.4, colourB, glint)
          for (let b = 0; b < 4; b++) {
            const r = (salvo - 0.91) * 15,
              angle = b * 1.47 + i
            beam(X, Y, Z + 2, X + r * cos(angle), Y + r * sin(angle), Z + 2 + r, 0.09, pearl, glint)
          }
        }
      }
    }
    if (retreat || hit < 0) return
    // Four failures: a rolling engine fire, severed panels, a lancing exhaust
    // blowout, or an imploding temporal shell. The wreck leaves at full size.
    blast(x, y, z, hit, stage === 3 ? 7 : 5.5, fade, high ? 29 : 12)
    if (hurt === 0) {
      if (high) blast(x + side * 6, y + 2, z + 3, hit - 0.56, 4, fade, 16)
      blast(x - side * 5, y, z + 4, hit - 0.96, 3.8, fade, 12)
    } else if (hurt === 1) {
      for (let i = 0; i < (high ? 13 : 8); i++) {
        const a = i * 2.4
        const distance = hit * (9 + i * 0.79)
        const X = x + distance * cos(a),
          Y = y + distance * sin(a),
          Z = z + 4 + ((i % 4) - 1) * hit
        pose(plate, X, Y, Z, 1, 2, 3.4, hit * 1.35, a, hit * (1 + i * 0.2))
        colour(plate, i % 3 ? dark : copper)
        beam(X, Y, Z, X - cos(a) * 6, Y - sin(a) * 6, Z - 1, 0.17, hot, fade * exp(-hit))
      }
    } else if (hurt === 2) {
      const glow = fade * exp(-hit * 1.5)
      for (let d = -1; d <= 1; d += 2) {
        const L = d * min(41, hit * 56)
        beam(x, y, z, x + L, y + L * 0.31, z, 0.88, pearl, glow)
        flare(x + L, y + L * 0.31, z, 8, 4, hot, glow)
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const r = 3 + 16 * exp(-hit * (1.8 + i * 0.5))
        pose(wheel, x, y, z + 1, r, r, r, 0.3 + i * 0.6, hit * 1.86, i + 0.56)
        colour(wheel, violet, fade * exp(-hit * 1.17))
      }
    }
  }
}
