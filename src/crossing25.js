import * as T from 'three'
import { Kit, lifeboat, freighter, jet } from './models.js'

// The insert is shot beside the live level, outside the chase camera's far plane.
// Seek from the replicated countdown only, including late joins and skipped frames.
const origin = 1100,
  cut = 0.48,
  duration = 4.5,
  tau = Math.PI * 2
const notes = [
  ['救生频道', '陆遥', '听。求救信号里，夹着敲舱壁的声音。', 0x62ffca],
  ['晶体中继', '沈砚', '我松手了。看得见那把扳手吗？', 0xc59aff],
  ['飞行记录', '零七', '这五架飞机，怎么全是我的尾号？', 0xff9d51],
  ['救援编队', '陆遥', '救援艇到了。请确认航道安全。', 0x8aefff],
  ['循环尽头', '零七', '里面还有两道封锁。我听到了钟声。', 0xffda89],
]
function ease(x) {
  const t = T.MathUtils.clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}
function place(parent, o, x = 0, y = 0, z = 0) {
  parent.add(o)
  o.position.set(x, y, z)
  return o
}
const steel = 0x798ca5,
  dark = 0x22324a,
  gold = 0xffaa32
function rings(r, col, n) {
  const k = new Kit()
  k.chamfer = true
  k.hoop(dark, r, 0.075 * r, 0)
  k.hoop(steel, r * 0.945, 0.023 * r, 0.04 * r)
  k.hoop(col, r * 0.917, 0.006 * r, 0.04 * r, true)
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n,
      x = r * Math.cos(a),
      y = r * Math.sin(a)
    const major = i % 4 === 0
    if (major) {
      for (const j of [-1, 1]) {
        const angle = a + (j * 1.65) / n
        k.box(
          gold,
          r * 1.066 * Math.cos(angle),
          r * 1.066 * Math.sin(angle),
          r * 0.118,
          r * 0.129,
          (r * 0.33) / n,
          r * 0.042,
          angle,
        )
        k.pipe(dark, x * 0.98 - (j * y) / n, y * 0.98 + (j * x) / n, r * 0.12, r * 0.016, r * 0.016, r * 0.02)
      }
    }
    k.box(major ? steel : dark, x, y, 0, major ? r * 0.31 : r * 0.2, (r * 3.8) / n, r * 0.22, a)
    k.box(col, x * 0.92, y * 0.92, r * 0.12, major ? r * 0.15 : r * 0.034, (r * 0.68) / n, 0.05, a, true)
  }
  return k.done()
}

function beacon(root, flare, col) {
  const pod = place(root, lifeboat()),
    led = place(pod, flare(col, 1), 0, 0, 0.65)
  const frame = new Kit()
  for (const z of [-0.54, -0.41, 0.41, 0.54]) frame.hoop(dark, 0.354, 0.023, z)
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12
    const x = Math.cos(a),
      y = Math.sin(a)
    frame.pipe(j % 3 ? steel : gold, 0.31 * x, 0.31 * y, 0.613, 0.021, 0.021, 0.035)
    frame.box(j % 3 ? dark : gold, 0.37 * x, 0.37 * y, -0.47, 0.04, 0.103, 0.065, a)
  }
  frame.hoop(steel, 0.223, 0.025, 0.626)
  frame.hoop(col, 0.179, 0.009, 0.64, true)
  place(pod, frame.done())
  const pings = [0, 1].map(() => {
    const m = new T.Mesh(
      new T.RingGeometry(0.987, 1, 80),
      new T.MeshBasicMaterial({
        color: col,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      }),
    )
    return place(pod, m, 0, 0, 0.6)
  })
  const wreck = place(root, rings(9, 0xff5526, 32), 4, -5, -10)
  wreck.rotation.set(-0.25, -0.78, 0.16)
  return (u, view) => {
    pod.rotation.set(0.38 - u * 0.7, -1.1 + 1.27 * u, u * 1.6)
    pod.position.set(0.85 - u * 1.64, u * 0.52 - 0.28, 0)
    let flash = 0
    pings.forEach((p, i) => {
      const age = (u - 0.22 - i * 0.24) * 2.5
      p.visible = age >= 0 && age < 1
      if (!p.visible) return
      p.scale.setScalar(0.27 + age * 2)
      p.material.opacity = (1 - age) ** 2
      flash += Math.exp(-age * 10)
    })
    led.scale.setScalar(0.58 + flash * 1.55)
    view(0.85 - u, 0.3, 4.9 - u * 2.42, 0, 0, -0.14 + 0.24 * u)
  }
}

function relay(root, flare, col) {
  // Open jaw and box end cut from a single chrome blank.
  const k = new Kit(),
    jaw = new T.Shape()
  jaw.moveTo(-0.16, 0.92)
  jaw.bezierCurveTo(-0.56, 1.08, -0.48, 1.55, -0.219, 1.63)
  for (const [x, y] of [
    [-0.219, 1.26],
    [0, 1.14],
    [0.219, 1.26],
    [0.219, 1.63],
  ])
    jaw.lineTo(x, y)
  jaw.bezierCurveTo(0.48, 1.55, 0.56, 1.08, 0.16, 0.92)
  jaw.lineTo(0.11, -1.12)
  jaw.lineTo(-0.11, -1.12)
  jaw.closePath()
  k.add(
    new T.ExtrudeGeometry(jaw, { depth: 0.11, bevelSize: 0.025, bevelThickness: 0.022, bevelSegments: 3 }),
    0xe9f3ff,
    0,
    0,
    -0.055,
  )
  k.add(new T.TorusGeometry(0.238, 0.085, 10, 32), steel, 0, -1.29, 0)
  k.chamfer = true
  k.box(gold, 0, -0.12, 0, 0.19, 1.44, 0.19)
  for (let j = 0; j < 7; j++) k.box(dark, 0, -0.69 + 0.08 * j, 0, 0.206, 0.044, 0.21)
  const tool = place(root, k.done())
  const relay = place(root, rings(5.6, gold, 24), 0, 0, -6)
  relay.rotation.y = 0.55
  const sparks = []
  for (let side of [-1, 1]) {
    const spire = new Kit()
    for (let i = 0; i < 6; i++)
      spire.add(
        new T.OctahedronGeometry(0.6).scale(1, 3 + i * 0.53, 1),
        i % 2 ? 0x795bb8 : 0xd1baff,
        side * (3 + i * 0.61),
        i % 2 ? 2 : -2,
        -2 - i,
        0,
        0.47,
        side * 0.32,
      )
    place(root, spire.done())
    const pts = []
    for (let j = 0; j < 25; j++)
      pts.push(
        new T.Vector3(
          (j - 12) * 0.39,
          side * 1.32 + 0.6 * Math.sin(j * 31.47 + side),
          -3 + Math.cos(j * 12.13),
        ),
      )
    const arc = place(
      root,
      new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(pts), 64, 0.024, 4, false),
        new T.MeshBasicMaterial({ color: col }),
      ),
    )
    sparks.push([arc, place(root, flare(col, 3), 3 * side, 1.2 * side, -2)])
  }
  return (u, view) => {
    const t = Math.sin(u * Math.PI)
    tool.rotation.set(0.2 * t, 0.46 * Math.sin(tau * u), -1.22 + u * 2.33)
    tool.position.set(1.2 - 2.4 * u, -0.46 + 0.74 * t, 0)
    relay.rotation.z = u * 0.38
    sparks.forEach(([bolt, light], i) => {
      const p = Math.exp(-((u - 0.31 - 0.35 * i) ** 2) * 410)
      bolt.visible = p > 0.16
      light.scale.setScalar(1.15 + p * 6)
    })
    view(-2.3 + u * 4.8, 1.5 - u * 2.7, 6.8 - 0.36 * t, 0, 0, 0.18 - 0.4 * u)
  }
}

function recorder(root, flare, col) {
  const k = new Kit()
  k.chamfer = true
  k.box(0xe55910, 0, 0, 0, 1.52, 0.84, 0.86)
  for (const side of [-1, 1]) {
    k.box(steel, side * 0.56, 0, 0, 0.15, 0.89, 0.9)
    k.box(dark, side * 0.71, 0, 0, 0.08, 0.89, 0.9)
    for (let i = 0; i < 4; i++) k.pipe(steel, side * 0.56, 0.31 - i * 0.2, 0.46, 0.032, 0.03, 0.028)
  }
  k.box(dark, 0, 0, 0.442, 0.87, 0.58, 0.024)
  for (let i = 0; i < 8; i++)
    k.box(col, -0.33 + i * 0.092, 0, 0.462, 0.031, 0.16 + 0.18 * Math.sin(i * 1.2) ** 2, 0.02, 0, true)
  const box = place(root, k.done())
  const model = jet(0)
  const echoes = Array.from({ length: 5 }, (_, i) => {
    const ship = place(root, model.clone())
    place(ship, flare(col, 2), 0, 0, 1.4)
    return ship
  })
  return (u, view) => {
    box.position.set(-1.15 + u * 2, 0.02 - u * 0.92, u * 1.25)
    box.rotation.set(-0.4 + 0.47 * u, -0.6 + u * 1.43, -0.32 + u * 1.16)
    echoes.forEach((ship, i) => {
      const j = i - 2,
        flight = u - 0.046 * Math.abs(j)
      ship.position.set(j * (1.38 + flight * 3.68), 0.91 + 0.29 * Math.abs(j), -4 - flight * 14)
      ship.rotation.set(0.18, -0.07 * j, 0.29 * j)
      ship.scale.setScalar(0.48 + 0.44 * flight)
    })
    view(-1 + u * 1.8, 0.65 + u * 0.42, 4.65 + u * 3.4, 0, 0.2 + 0.22 * u, -0.18 + 0.34 * u)
  }
}

function convoy(root, flare, col) {
  const craft = freighter()
  if (craft.name !== 'Ark26') {
  const parts = new Kit()
  parts.chamfer = true
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6,
      x = Math.cos(a),
      y = Math.sin(a)
    for (let i = 1; i < 5; i++) {
      const z = -1.65 + i * 0.72
      parts.box(dark, x * 0.96, y * 0.96, z - 0.138, 0.058, 0.51, 0.085, a)
      parts.box(i % 2 ? steel : gold, x * 0.962, y * 0.962, z + 0.166, 0.04, 0.29, 0.041, a)
    }
    parts.box(dark, 0.735 * x, 0.735 * y, 1.84, 0.12, 0.23, 1.04, a)
    parts.box(gold, 0.739 * x, 0.739 * y, 2.27, 0.126, 0.237, 0.068, a)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      parts.add(
        new T.TorusGeometry(0.363, 0.023, 5, 16),
        i % 2 ? dark : steel,
        side * 1.64,
        0,
        i * 0.122 + 0.77,
      )
  }
  place(craft, parts.done())
  }
  const ships = [0, -1, 1].map((side, i) => {
    const boat = place(root, craft.clone())
    for (const x of [-1.64, 0, 1.64]) place(boat, flare(col, 1.83), x, 0, x ? 1.56 : 2.36)
    return boat
  })
  const tracers = new Kit()
  for (let i = 0; i < 18; i++)
    tracers.box(0xff6733, ((i * 17) % 31) - 15, 3 + (i % 6), -10 - i, 0.043, 12, 0.045, -1.12, true)
  const burst = place(root, tracers.done())
  return (u, view) => {
    ships.forEach((ship, i) => {
      const side = [0, -1, 1][i],
        t = u - i * 0.14
      ship.position.set(side * 4.25 - 1.9 * Math.sin(t * 3), side * 0.95 - 0.83 + 1.55 * t, -17 * t + 3)
      ship.rotation.set(0.13, 0.24 * Math.cos(t * 3), -0.36 * Math.cos(t * 3))
    })
    burst.position.set(44 * u - 22, 17 * u - 12, 0)
    view(4 - 7 * u, 0.9 + 2.4 * u, 13 - 7 * u, -1, 0.05, -0.34 + 0.55 * u, -11 * u)
  }
}

function clock(root, flare, col) {
  const locks = [0, 1, 2].map((i) => place(root, rings(5, col, 48), 0, 0, -i * 11))
  const hands = []
  for (let i = 0; i < 3; i++) {
    const k = new Kit()
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4
      k.box(steel, 2.36 * Math.cos(a), 2.36 * Math.sin(a), 0, 4.2, 0.31, 0.46, a)
      k.box(col, 2.36 * Math.cos(a), 2.36 * Math.sin(a), 0.24, 4, 0.053, 0.07, a, true)
    }
    k.pipe(dark, 0, 0, 0, 0.87, 0.65, 0.74)
    k.hoop(col, 0.48, 0.047, 0.39, true)
    hands.push(place(locks[i], k.done()))
  }
  const sun = place(root, flare(col, 6), 0, 0, -21.4)
  return (u, view) => {
    hands[0].position.y = 14 * ease((u - 0.06) / 0.44)
    locks.forEach((l, i) => {
      l.rotation.z = (i === 1 ? -1 : 1) * u * 0.45
      const beat = u * 4
      hands[i].rotation.z = i * 0.27 + ((Math.floor(beat) + ease((beat % 1) * 4)) * Math.PI) / 16
    })
    sun.scale.setScalar(5 + 1.8 * Math.cos(u * tau * 4))
    view(3 * (1 - u) ** 2, -1 + u, 14 - 19 * ease(u), 0, 0, 0.48 * (1 - u) ** 2, -16)
  }
}

export function crossing25(world, flare) {
  const sets = [],
    target = new T.Vector3()
  let active
  return (camera, game, settings, quality) => {
    if (active) active.visible = false
    if (!(game?.cross25 > 0)) return
    const t = duration - game.cross25,
      edge = Math.min(t, game.cross25)
    if (edge <= cut) {
      const f = ease(edge / cut) * (settings.calm ? 0.12 : 1)
      camera.fov += 6 * f
      camera.rotateZ(0.077 * f * (t < cut ? 1 : -1))
      return
    }
    const id = game.stage
    if (!sets[id]) {
      const root = place(world, new T.Group(), origin)
      const col = notes[id][3]
      const animate = [beacon, relay, recorder, convoy, clock][id](root, flare, col)
      place(root, new T.PointLight(col, 31, 20), -3, 4, -1)
      place(root, new T.PointLight(0xd9eaff, 21, 20), 4, 2, 4)
      const stars = []
      for (let i = 0; i < 360; i++)
        stars.push(28 * Math.sin(i * 8.47), 15 * Math.sin(i * 53.21), -39 + (35 * (i % 71)) / 71)
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(stars, 3))
      const dust = place(
        root,
        new T.Points(geo, new T.PointsMaterial({ color: col, size: 0.048, depthWrite: false })),
      )
      sets[id] = { root, animate, dust }
    }
    const { root, animate, dust } = sets[id]
    active = root
    root.visible = true
    const u = (t - cut) / (duration - cut * 2)
    dust.visible = quality !== 0
    dust.position.z = u * (settings.calm ? 0.8 : 6)
    animate(settings.calm ? 0.42 + 0.16 * u : u, (x, y, z, tx, ty, roll, tz = 0) => {
      camera.position.set(origin + x, y, z)
      camera.fov = 46 + Math.max(0, 1 - camera.aspect) * 38
      camera.lookAt(target.set(origin + tx, ty, tz))
      camera.rotateZ(settings.calm ? 0 : roll)
    })
  }
}

export function crossingHud25(c, w, h, game, s, allowSkip = true) {
  if (!(game?.cross25 > 0)) return
  const edge = Math.min(game.cross25, duration - game.cross25)
  const [channel, speaker, line, col] = notes[game.stage]
  const mask = ease(1 - Math.max(0, Math.abs(edge - cut) - 0.055) / 0.18)
  const alpha = ease((edge - cut - 0.045) / 0.24)
  const size = Math.min(w / 22, Math.max(14, 22 * s), h / 14)
  const bar = Math.max(h * 0.105, size * 2.08) * ease(edge / cut)
  c.save()
  c.fillStyle = '#030710'
  c.fillRect(0, 0, w, bar)
  c.fillRect(0, h - bar, w, bar)
  c.globalAlpha = mask
  c.fillRect(0, 0, w, h)
  c.textBaseline = 'middle'
  c.globalAlpha = alpha
  c.fillStyle = '#' + col.toString(16).padStart(6, '0')
  c.font = 'bold ' + size * 0.72 + 'px sans-serif'
  c.textAlign = 'left'
  c.fillText('0' + (game.stage + 1) + '   /   ' + channel, w * 0.044, bar * 0.52)
  if (allowSkip) {
    c.textAlign = 'right'
    c.fillStyle = '#abbad2'
    c.fillText(globalThis.navigator?.maxTouchPoints ? '轻触跳过' : 'ENTER    跳过', w * 0.96 - Math.max(68, 58*s), bar * 0.52)
  }
  c.textAlign = 'center'
  c.fillStyle = '#f4f8ff'
  c.font = 'bold ' + size + 'px sans-serif'
  c.fillText(speaker + '   ' + line, w * 0.5, h - bar * 0.5, w * 0.94)
  c.restore()
}
