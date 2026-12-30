import { distance33, tangent33 } from './corridor33.js'
import { normalMap, wear } from './lighting.js'
import * as T from 'three'
const { sin, cos, PI } = Math
const sat = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
export { course } from './sim.js'
export function arc(m, p, z) {
  const d = Math.max(0, -z), w = distance33(d), k = tangent33(d)
  m.position.set(w * p.yaw, w * p.rise, z)
  m.rotation.set(Math.atan2(p.rise*k, Math.hypot(1,p.yaw*k)), -Math.atan(p.yaw*k), p.bank, 'YXZ')
}
const colors = [0x42dafa, 0xcc91ff, 0xff691c, 0xffcc5c, 0x76f9ff]
const metals = [0x527493, 0x524772, 0x5b3535, 0x79633e, 0x1c4c68]
// Baked once at load. UV markings follow each panel as it rolls and detaches.
function deckPaint() {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 512
  const c = sheet.getContext('2d')
  function patch(x, y, w, h, ink) {
    c.fillStyle = ink
    c.fillRect(x, y, w, h)
  }
  patch(0, 0, 512, 512, '#3b4659')
  patch(6, 6, 500, 500, '#bdcee2')
  patch(10, 10, 492, 492, '#859cb0')
  for (const x of [16, 405]) {
    patch(x, 9, 91, 494, '#222a36')
    for (let j = 0; j < 24; j++) {
      patch(x + 7, 14 + j * 20, 77, 12, '#8993a0')
      patch(x + 10, 15 + j * 20, 72, 3, '#cfdeeb')
    }
    for (const y of [64, 414]) {
      patch(x, y, 91, 40, '#d2a352')
      patch(x + 11, y + 4, 68, 32, '#4e6178')
    }
  }
  patch(126, 0, 5, 512, '#e2edf1')
  patch(381, 0, 5, 512, '#e2edf1')
  for (const y of [25, 265]) {
    patch(150, y, 212, 221, '#273548')
    patch(154, y + 4, 204, 213, '#9baebe')
    patch(160, y + 6, 192, 208, '#758a9e')
    for (const x of [167, 338]) for (const dy of [12, 204]) patch(x, y + dy, 7, 5, '#171e29')
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = i === 0 ? '#fff2cf' : '#bdced8'
      c.lineWidth = i === 0 ? 12 : 6
      c.beginPath()
      c.moveTo(202, y + 118 + i * 24)
      c.lineTo(256, y + 74 + i * 24)
      c.lineTo(310, y + 118 + i * 24)
      c.stroke()
    }
  }
  const tex = new T.CanvasTexture(sheet)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function track(world, escort, flare) {
  const root = new T.Group(),
    anchor = new T.Object3D(),
    piece = new T.Object3D()
  root.name = 'Transit'
  world.add(root)
  const box = new T.BoxGeometry()
  function batch(mat, cap) {
    const m = new T.InstancedMesh(box, mat, cap)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.frustumCulled = false
    m.count = 0
    root.add(m)
    return m
  }
  const plate = batch(
    new T.MeshStandardMaterial({
      metalness: 0.58,
      roughness: 0.64,
      map: deckPaint(),
      roughnessMap: wear,
      normalMap,
      normalScale: new T.Vector2(0.41, 0.41),
    }),
    512,
  )
  const lights = batch(new T.MeshBasicMaterial({ toneMapped: false }), 512)
  const wreckage = batch(new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0.5 }), 192)
  const team = []
  function bar(m, x, y, z, w, h, l, angle = 0, yaw = 0, roll = 0) {
    if (m.count >= m.instanceMatrix.count) return
    piece.position.set(x, y, z)
    piece.scale.set(w, h, l)
    piece.rotation.set(angle, yaw, roll)
    piece.updateMatrix()
    piece.matrix.premultiply(anchor.matrix)
    m.setMatrixAt(m.count++, piece.matrix)
  }
  function draw(p, travel, stage, t, q, aperture=0) {
    root.visible = p.active
    if (!root.visible) return
    plate.material.color.set(metals[stage])
    lights.material.color.set(colors[stage]).multiplyScalar(1.35)
    wreckage.material.color.set(metals[stage]).multiplyScalar(0.65)
    plate.count = lights.count = wreckage.count = 0
    const pitch = 9,
      base = Math.floor(travel / pitch)
    for (let j = -2; j < (q ? 24 : 15); j++) {
      const z = (travel % pitch) - j * pitch,
        n = base + j
      arc(anchor, p, z)
      // Sections yaw with the route, then peel away outwards from the fracture front.
      const front = 36 + 28 * p.split
      const drop = p.split * ease((z + front) / 48)
      const roll = stage === 4 ? 0.34 * sin(n * 0.15) : stage === 1 ? 0.11 * cos(n * 0.27) : 0
      anchor.rotation.z += roll
      anchor.updateMatrix()
      for (const s of [-1, 1]) {
        const broken = drop * (0.81 + 0.19 * sin(n * 38 + s)),
          twist = -s * broken * 1.18
        const width = [6, 3.4, 4.6, 3.3, 2.1][stage]
        const x = s * ([4.9, 10, 9, 7.4, 10.5][stage] + broken * 9)
        // Lower the articulated span before the foreground crosses a planet.
        const lower = aperture * ease((z+124)/66) * (stage===4 ? 21 : 9)
        const y = [-10.2, -7.5, -9.8, -9, -6.4][stage] - broken * 8 - lower
        const off = 0.47 * width * s
        bar(plate, x, y, 0, width, 0.58, 8.81, 0.42 * broken, 0, twist)
        bar(plate, x - s * width * 0.16, y - 0.71, 0, width * 0.38, 0.96, 8.55, 0, 0, twist)
        bar(lights, x - off, y + 0.32 - off * sin(twist), 0, 0.128, 0.11, 8.64, 0.42 * broken, 0, twist)
        bar(lights, x + off, y + 0.33 + off * sin(twist), -2.1, 0.29, 0.12, 3.25, 0.42 * broken, 0, twist)
        if (q) {
          bar(plate, x, y + 0.32, 0, width * 0.57, 0.095, 7.68, 0.42 * broken, 0, twist)
          bar(lights, x, y + 0.39, 3.45, width * 0.51, 0.055, 0.105, 0.42 * broken, 0, twist)
          for (const side of [-1, 1]) {
            const edge = width * 0.304 * side
            bar(
              lights,
              x + edge,
              y + 0.35 + edge * sin(twist),
              0,
              0.052,
              0.052,
              7.32,
              0.42 * broken,
              0,
              twist,
            )
          }
        }
        if (stage === 3) {
          if (q && n % 3 === 0) {
            const a = s * (-.65 - .22 * p.sprint) + twist
            const base = x + s * width * .41, h = 4.7 + 2.05 * cos(n * .19)
            // Pivot vanes on the rail, even while the deck is breaking away.
            const y0 = y + s * width * .41 * sin(twist)
            bar(plate,base,y0,0,.86,1.05,2.08,0,0,twist)
            for (let j=0; j<3; j++) {
              const a0=a+s*.088*j, height=h*(1.-j*.186)
              const dx=sin(a0), dy=cos(a0), z=.51-.51*j
              bar(plate,base-dx*height*.5,y0+dy*height*.5,z,.36,height,.45,0,0,a0)
              bar(lights,base-dx*height*.81,y0+dy*height*.81,z+.23,.065,height*.32,.048,0,0,a0)
            }
          }
        } else if (stage === 1 || stage === 4) {
          const height = stage === 4 ? 6.5 : 4 + 3 * cos(0.63 * n)
          const a = s * (stage === 4 ? -0.45 : -0.2) + twist
          const outer = x + s * (width * 0.5 + 1.8) - sin(a) * height * 0.5
          bar(plate, outer, y + height * 0.38, 0, 1, height, 1.3, 0, 0, a)
          bar(lights, outer - s * 0.5, y + height * 0.38, 0.66, 0.14, height * 0.94, 0.06, 0, 0, a)
        } else if (n % 3 === 0) {
          bar(plate, x + s * width * 0.35, y + 1, 0, 0.9, 2.8, 1.15, 0, 0, twist)
          bar(lights, x + s * width * 0.35, y + 2.46, 0, 0.93, 0.19, 1.21, 0, 0, twist)
        }
        if (drop > 0.015) {
          for (let k = 0; k < (q ? 6 : 2); k++) {
            const seed = n * 51 + k * 6.93 + s
            const r = 0.13 + 0.29 * (1 + sin(seed))
            const dx = s * (4 + Math.abs(8 * cos(seed)) + drop * 8)
            const dy = -9 + sin(k * 2.45 + seed) * 4 * drop
            bar(wreckage, dx, dy, k - 3, r, r * 0.6, r * 2.7, seed + t, drop * 5, seed)
            bar(lights, dx + s * 0.8, dy + 0.5, k - 3, 0.038, 0.038, 0.38 + drop, seed, drop, seed)
          }
        }
      }
    }
    // A pursuit crosses the outside of the bend and dives through the opened deck.
    // These silhouettes stay outside the collision corridor.
    if (q && p.run > 0.001 && !team.length) {
      for (let i = 0; i < 3; i++) {
        const craft = escort(i),
          jet = flare(i === 0 ? 0xff992a : 0x72ebff, 2.3)
        jet.position.z = 1
        craft.add(jet)
        team.push(craft)
        root.add(craft)
      }
    }
    for (const [i, m] of team.entries()) {
      m.visible = q > 0 && p.run > 0.001
      if (!m.visible) continue
      const u = p.phase - i * 0.046,
        z = 11 - 128 * ease(u),
        s = stage % 2 ? -1 : 1
      arc(m, p, z)
      m.position.x += s * (13.5 - 4.3 * sin(u * PI) + i * 0.81)
      m.position.y += 1.8 + 4.9 * sin(u * 6.28) - i * 1.52
      m.rotation.y += PI + 0.21 * s * cos(u * PI)
      m.rotation.z += s * 0.74 * cos(u * 6.28)
      m.scale.setScalar((i ? 1.03 : 1.68) * Math.min(1, p.run * 4))
      anchor.position.copy(m.position)
      anchor.rotation.set(0, m.rotation.y - PI, 0)
      anchor.updateMatrix()
      bar(lights, 0, 0, 4, 0.055, 0.065, 6.5 * p.run)
    }
    for (const m of [plate, lights, wreckage]) {
      m.instanceMatrix.clearUpdateRanges()
      if (m.count) m.instanceMatrix.addUpdateRange(0, m.count * 16)
      m.instanceMatrix.needsUpdate = m.count > 0
    }
  }
  return {
    panels431: root,
    conceal36(){root.visible=false},
    draw,
    info: () => ({
      visible: root.visible,
      panels: plate.count,
      shards: wreckage.count,
      pursuit: team.filter((x) => x.visible).length,
    }),
  }
}
