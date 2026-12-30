// The same gap coordinates used by encounter collision are projected into
// the HUD. The centre remains hollow so a hostile shot can still be read.
const TAU = 2 * Math.PI
const sat = (x) => Math.max(0, Math.min(1, x))
const ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
const tint = (side) => (side < 0 ? '#57edff' : '#ffbb47')
const fraction = (x) => x - Math.floor(x)

function arc(c, x, y, r, a, b, width, colour, opacity = 1) {
  if (opacity <= 0 || !(r > 0)) return
  c.globalAlpha = sat(opacity)
  c.beginPath()
  c.arc(x, y, r, a, b)
  c.lineWidth = width
  c.strokeStyle = colour
  c.stroke()
}

// A narrow curved caustic divides into particles, each curling away at the
// receiving aperture. Keep this well below the luminance of a weapon.
function stream(c, start, end, side, r, t, open, power, s, quality, calm) {
  const dx = end[0] - start[0],
    dy = end[1] - start[1],
    length = Math.hypot(dx, dy)
  if (length < r * 1.8 || power < 0.015) return
  const startD = Math.max(26 * s, Math.min(length * 0.3, 56 * s)),
    span = length - startD - r * 0.84
  if (span < 12 * s) return
  c.save()
  c.translate(start[0], start[1])
  c.rotate(Math.atan2(dy, dx))
  c.translate(startD, 0)
  const bow = side * Math.min(142 * s, 0.56 * span)
  const wave = calm ? 0 : Math.sin(t * 2.6 + side) * 0.15
  const colour = tint(side)
  const n = quality === 2 && !calm ? 3 : 1
  c.lineCap = 'round'
  // Back the filaments with coloured refraction. Otherwise the cut facets
  // intermittently erase the connection between crystal and aperture.
  c.globalCompositeOperation = 'source-over'
  c.strokeStyle = side < 0 ? '#002458' : '#4c180b'
  c.lineWidth = 16 * s
  c.globalAlpha = 0.26 * power
  c.beginPath()
  c.moveTo(0, 0)
  c.bezierCurveTo(0.24 * span, bow * (1.2 + wave), 0.72 * span, -0.03 * bow, span, 0)
  c.stroke()
  c.strokeStyle = colour
  c.globalCompositeOperation = 'lighter'

  for (let j = 0; j < n; j++) {
    const spread = 1 + wave + 0.21 * j
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(0.24 * span, bow * spread, 0.72 * span, bow * (0.19 - 0.22 * j), span, 0)
    c.globalAlpha = power * (j ? 0.43 : 0.19)
    c.lineWidth = j ? Math.max(1.2, s * 1.73) : 9 * s
    c.stroke()
  }
  if (!calm) {
    // A compact packet travels from the leaking facet to the pilot plane.
    // Its luminous tail is curved, so it cannot read as a hostile laser.
    const u = fraction(t * 1.26 + side * 0.15),
      v = 1 - u
    const head = span * (0.72 * u * v * v + 2.16 * u * u * v + u * u * u)
    const drift = 3 * u * v * bow * ((1.21 + wave) * v - 0.03 * u)
    const size = s * (14 + 12 * u)
    const flare = c.createRadialGradient(head, drift, 0, head, drift, size)
    flare.addColorStop(0, '#fffef3')
    flare.addColorStop(0.18, colour + 'ed')
    flare.addColorStop(0.44, colour + '6d')
    flare.addColorStop(1, colour + '00')
    c.globalAlpha = power * ease((open - u) * 5) * Math.sin(Math.PI * u)
    c.fillStyle = flare
    c.fillRect(head - size, drift - size, size * 2, size * 2)
    const count = quality === 2 ? 56 : 23
    for (let n = 0; n < count; n++) {
      const seed = fraction(n * 0.75487767)
      const u = fraction(t * (0.51 + 0.32 * seed) + n * 0.6180339)
      const v = 1 - u
      const energy = Math.sin(Math.PI * u) * ease((open - u) * 6)
      if (energy < 0.034) continue
      const spread = 1 + wave + seed * 0.42
      const bend = bow * (0.19 - 0.44 * seed)
      const x = span * (0.72 * u * v * v + 2.16 * u * u * v + u * u * u)
      const y =
        3 * u * v * (bow * spread * v + bend * u) + energy * s * (4 + 6 * u) * Math.sin(n * 5.13 + t * 3.4)
      const slope = (3 * (bow * spread * v * (1 - 3 * u) + bend * u * (2 - 3 * u))) / span
      const tail = Math.min(x, s * (2 + 14 * seed * seed))
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x - tail, y - slope * tail)
      c.lineWidth = s * (1.12 + seed * 1.95)
      c.globalAlpha = energy * power * (0.48 + 0.43 * seed)
      c.strokeStyle = n % 4 ? colour : '#ffffef'
      c.stroke()
    }
  }
  c.restore()
}
function aperture(c, x, y, r, side, t, age, u, occupied, used, progress, outgoing, s, settings, from) {
  const calm = settings.calm
  const colour = tint(side)
  const a = calm ? 0 : t * side * 0.73
  const attack = ease(age / (outgoing ? 0.33 : 0.28))
  const alpha = (outgoing ? 1 - attack : 1) * (used ? 0.34 : 1)
  const heat = (1 - attack) * (calm ? 0.09 : 0.77) + (occupied && !used ? 0.24 : 0)
  const motion = calm ? 0 : t
  const r2 = r * (outgoing ? 1 + 0.13 * attack : 1)
  c.save()
  c.translate(x, y)
  // HDR emission comes from the flight plane. Only keep point glints and
  // the charge indicator here, above the barrage and free from TAA smear.
  c.shadowBlur = 0
  const speed = side < 0 ? 1.72 : 1.03
  const breath = calm ? 0.45 : 0.5 + 0.5 * Math.sin(t * (side < 0 ? 5.6 : 3.8) + side)
  function knot(theta, dist, size, brightness) {
    const x = dist * Math.cos(theta),
      y = dist * Math.sin(theta)
    const glow = c.createRadialGradient(x, y, 0, x, y, size)
    glow.addColorStop(0, '#fffefb')
    glow.addColorStop(0.084, '#fffefaed')
    glow.addColorStop(0.24, colour + 'b4')
    glow.addColorStop(0.57, colour + '45')
    glow.addColorStop(1, colour + '00')
    c.globalAlpha = sat(alpha * brightness)
    c.fillStyle = glow
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  knot(-from + motion * speed * side, r2, r2 * (0.55 + 0.3 * breath + progress * 0.49), 0.95)
  knot(Math.PI - from - motion * speed * side * 0.61, r2, r2 * (0.64 - 0.13 * breath), 0.82)
  if (!outgoing && !used) {
    // Three very short inward-moving flecks show time to impact. A
    // partial arc is reserved for the pilot's own dwell time.
    for (let j = 0; j < 3; j++) {
      const start = a + (j * TAU) / 3
      const ring = r * (1 + 0.33 * u)
      for (let k = 0; k < 5; k++) {
        const h = start + side * 0.067 * k
        arc(
          c,
          0,
          0,
          ring,
          h,
          h + 0.075,
          Math.max(0.9, s * (1.1 + 0.32 * k)),
          colour,
          alpha * (0.1 + k * 0.112),
        )
      }
    }
    if (progress > 0) {
      arc(c, 0, 0, r * 0.84, -TAU * 0.25, TAU * (progress - 0.25), 6 * s, colour)
      arc(c, 0, 0, r * 0.84, -TAU * 0.25, TAU * (progress - 0.25), 1.8 * s, '#fff')
    }
  }
  const count = calm ? 9 : settings.quality === 2 ? 48 : 24
  for (let i = 0; i < count; i++) {
    const seed = fraction(i * 0.61803399),
      life = fraction(seed + motion * (0.32 + 0.08 * (i % 7)))
    const angle = i * 2.39996 + side * life * (i % 2 ? 1 : -1)
    const spread = (outgoing ? attack * attack : -((1 - attack) ** 2)) * (0.21 + seed * 0.54)
    const distance = r2 * (0.96 + 0.35 * life * life + spread)
    const dx = Math.cos(angle),
      dy = Math.sin(angle)
    const glow = Math.sin(Math.PI * life)
    const tail = s * (1 + seed * 2.6) + r * heat * 0.22
    c.globalAlpha = alpha * (0.16 + 0.78 * glow)
    c.beginPath()
    c.moveTo(distance * dx, distance * dy)
    c.lineTo(
      distance * dx - tail * dy + dx * heat * r * 0.14,
      distance * dy + tail * dx + dy * heat * r * 0.14,
    )
    c.lineWidth = s * (0.67 + 1.86 * seed)
    c.strokeStyle = i % 4 ? colour : '#fff'
    c.stroke()
  }
  c.restore()
}
export function drawPair37(c, g, points, project, current, age, u, outgoing, s, settings) {
  const b = g.boss
  const origin = project(b.x, b.y, b.z)
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.shadowBlur = 0
  for (let i = 0; i < 2; i++) {
    const q = points[i],
      side = i ? 1 : -1
    const centre = project(q.x, q.y, 0)
    const px = project(q.x + 1.12, q.y, 0),
      py = project(q.x, q.y - 1.12, 0)
    const xx = px[0] - centre[0],
      xy = px[1] - centre[1],
      yx = py[0] - centre[0],
      yy = py[1] - centre[1]
    const radius = Math.hypot(xx, xy)
    if (!(radius > 0) || !Number.isFinite(radius)) continue
    let progress = 0,
      occupied = false
    const used = g.team.every((p) => p.hp <= 0 || !!current?.taken37?.[p.slot])
    for (const p of g.team) {
      if (p.hp <= 0 || p.z >= 1.5 || current?.taken37?.[p.slot]) continue
      if (Math.hypot(p.x - q.x, p.y - q.y) >= 1.12) continue
      occupied = true
      progress = Math.max(progress, sat((current?.hold37?.[p.slot] || 0) / 0.38))
    }
    if (!outgoing && !used) {
      const open = ease(age / 0.36)
      const power = (current ? 0.93 : 1) * (0.66 + 0.34 * u) * open
      stream(c, origin, centre, side, radius, g.timer, open, power, s, settings.quality, settings.calm)
    }
    c.save()
    c.translate(...centre)
    c.transform(xx / radius, xy / radius, yx / radius, yy / radius, 0, 0)
    aperture(
      c,
      0,
      0,
      radius,
      side,
      g.timer,
      age,
      u,
      occupied,
      used,
      progress,
      outgoing,
      s,
      settings,
      Math.atan2(-q.y, -q.x),
    )
    c.restore()
  }
  c.restore()
}

export function uptake37(c, g, core, s, settings) {
  for (const p of g.team) {
    const last = p.resonance37
    if (!last || p.hp <= 0) continue
    const age = g.timer - last.at
    if (!(age >= 0 && age < 0.94)) continue
    const [x, y] = core(p)
    const colour = tint(last.side),
      u = age / 0.94,
      calm = settings.calm
    c.save()
    c.translate(x, y)
    c.globalCompositeOperation = 'lighter'
    const pulse = (1 - u) ** 2
    const spread = calm ? 46 : 32 + 106 * ease(age / 0.59)
    c.shadowBlur = 0
    const reach = spread * s
    const wash = c.createRadialGradient(0, 0, 0, 0, 0, reach * 1.4)
    wash.addColorStop(0, colour + '00')
    wash.addColorStop(0.38, colour + '0a')
    wash.addColorStop(0.59, colour + '5c')
    wash.addColorStop(0.7, '#fff9ebc5')
    wash.addColorStop(0.75, colour + '98')
    wash.addColorStop(1, colour + '00')
    c.fillStyle = wash
    c.globalAlpha = pulse * 0.84
    c.fillRect(-1.4 * reach, -1.4 * reach, 2.8 * reach, 2.8 * reach)
    if (!calm) {
      for (let n = 0; n < 42; n++) {
        const a = n * 2.39996 + age * last.side
        const life = sat((age - (0.15 * (n % 7)) / 7) / 0.46)
        const distance = s * (20 + ((n % 5) * 12 + 62) * (1 - life) ** 2)
        const length = s * (2 + 15 * life)
        c.globalAlpha = Math.sin(life * Math.PI) * 0.87
        c.strokeStyle = n % 4 ? colour : '#fff'
        c.lineWidth = s * (1 + (n % 3) * 0.53)
        c.beginPath()
        c.moveTo(Math.cos(a) * distance, Math.sin(a) * distance)
        c.lineTo(Math.cos(a) * (distance + length), Math.sin(a) * (distance + length))
        c.stroke()
      }
    }
    // Aegis-like enclosing arcs for gold, climbing chevrons for cyan.
    if (last.side > 0) {
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + (calm ? 0 : age * 0.8)
        arc(c, 0, 0, s * (56 + 4 * pulse), a, a + 0.94, 3 * s, colour, 1 - u)
      }
    } else {
      c.strokeStyle = colour
      c.lineWidth = 2.7 * s
      for (let i = 0; i < 3; i++) {
        const y = -s * (34 + 9 * i + (calm ? 0 : 48 * u))
        c.globalAlpha = (1 - u) * (1 - i * 0.19)
        c.beginPath()
        c.moveTo(-13 * s, y + 7 * s)
        c.lineTo(0, y)
        c.lineTo(13 * s, y + 7 * s)
        c.stroke()
      }
    }
    c.restore()
  }
}
