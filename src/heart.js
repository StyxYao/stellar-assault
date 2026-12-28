import { crystal34 } from './crystal34.js'
import {shard30,petal30} from './rosette30.js'
import * as T from 'three'
import { voices } from './chorus29.js'
import { tell } from './encounters.js'
import { lattice } from './prism.js'
import { iris27, eventHorizon } from './iris27.js'
import { fold } from './fold.js'
const tau = Math.PI * 2,
  sat = (x) => Math.min(1, Math.max(0, x)),
  ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
const order = [3, 2, 1, 4, 0]
const tmp = new T.Object3D()
const tint29 = new T.Color()
// Twelve travelling highlights reveal overlapping generations. Keep the
// quieter branches in shade so the actual five seals stay readable.
function petalLight(mesh,index,light,depth) {
  const k = light*(depth===2?1.21:depth===1?.71:.48)
  mesh.setColorAt(index,tint29.setRGB(k*(.81+.28*light),k*(.87+.16*light),k*(1.07-.19*light)))
}
const loader = new T.TextureLoader()
const pages = Array.from({ length: 6 }, (_, i) => {
  const tex = loader.load(ASSETS['petal' + i])
  tex.colorSpace = T.SRGBColorSpace
  return tex
})
const beats = (t) => {
  const x = t - Math.floor(t)
  return Math.exp(-250 * (x - 0.16) ** 2) + 0.62 * Math.exp(-350 * (x - 0.37) ** 2)
}
// Only one heart is ever on screen. Share its instance buffers between the two cuts and battle.
let heart
export function buildHeart(crown, flare) {
  if (heart) return heart
  const root = new T.Group(),
    glass = crown()
  root.add(glass)
  const card = new T.PlaneGeometry(1, 1)
  const facets=shard30()
  for (let i = 0; i < 6; i++) {
    const ring = new T.InstancedMesh(
      card,
      petal30(pages[i],i),
      i === 5 ? 1 : (14 + 6 * order[i]) * 7,
    )
    ring.userData.flat30=card
    ring.userData.facets30=facets
    ring.frustumCulled = false
    root.add(ring)
  }
  const gem = crystal34()
  root.add(gem, flare(0xffcf8c, 4), lattice(), iris27(), eventHorizon())
  return (heart = root)
}
export function awaken(m, g, b, time, opts, merging = false) {
  const calm = opts.calm,
    age = g.phase === 'exit' ? Math.max(0, 2.2 - g.outro) : 0,
    phase = g.phase === 'rift',
    t = (phase ? time - 10 : time) * (calm ? 0.22 : 1),
    crystal = phase ? !merging : b.crystal
  const pulse = beats(time * (b.rage ? 1.52 : 1.05)) * (calm ? 0.13 : 1)
  const heat = phase || age ? 0 : tell(b),
    channel = phase || crystal ? [] : voices(g,b)
  const [glass, ...parts] = m.children,
    gem = parts[6],
    glow = parts[7]
  const dark = crystal ? 0 : merging ? ease((time - 2) / 5) : 1
  parts[8].userData.update(t, crystal, dark, heat, pulse, opts.quality)
  const exposed = !phase && !crystal && !b.guard ? ease((g.timer - Math.max(...b.released)) / 1.4) : 0
  parts[9].userData.update(t, dark, heat, pulse, opts, exposed, merging ? time : -1, age)
  // Preserve the physical core and the five damage targets. Only fold back
  // the outer gears in portrait. Never accumulate scale across frames.
  const fit = .69 + .31 * (m.userData.aperture28 ?? 1)
  // Light the seed first, then open the blades and the surrounding lattice.
  // All reveal offsets vanish before the camera returns to combat.
  const arrival = phase && crystal
  const open = arrival ? ease((time - 2.53) / 2.57) : 1
  const veil = arrival ? ease((time - 2.92) / 2.63) : 1
  parts[9].visible = open > 0
  parts[9].scale.setScalar(fit * (.12 + .88 * open))
  parts[9].rotation.z = calm ? 0 : (1 - open) * 1.86
  const collapse = 1 - ease((age - 0.25) / 0.77)
  parts[10].userData.update(age ? (age - 0.39) / 1.39 : merging ? (time - 6.36) / 1.27 : -1, !!age, calm)
  parts[8].visible = age < 0.53 && veil > 0
  parts[8].scale.setScalar(Math.max(0.001, collapse) * fit * (.17 + .83 * veil))
  glass.visible = dark > 0.01 && collapse > 0
  if (glass.visible) {
    fold(glass, phase ? time - 10 : time, merging ? 5 : b.guard, b.rage, b.flash, opts)
    glass.scale.setScalar((0.48 + 0.025 * pulse + 0.07 * heat) * dark * collapse)
    glass.position.z = -1.45
    glass.rotation.z = -t * 0.14
  }
  const clock = merging ? (time - 10) * (calm ? 0.22 : 1) : t
  for (let i = 0; i < 5; i++) {
    const ring = parts[i],
      lost = b.released?.[i]
    const dissolve = lost == null || merging ? 0 : ease((g.timer - lost) / 1.15)
    ring.scale.setScalar(.42 + .58 * fit)
    ring.visible = !crystal && dissolve < 1
    if (!ring.visible) continue
    const level = order[i],
      n = 14 + level * 6,
      dir = i % 2 ? -1 : 1
    const charge = channel.includes(i) ? heat : 0,
      strength = beats(time * 1.1 - i * 0.063) * (calm ? 0.13 : 1)
    const radius =
      (2.45 + level * 1.18) *
      (0.99 + (i % 2 ? 0.092 : 0.031) * Math.sin(t * 1.75 - i * 0.9) + 0.055 * strength - 0.14 * charge)
    const orange = charge ** 2
    ring.geometry=opts.quality===2 ? ring.userData.facets30 : ring.userData.flat30
    const w=ring.material.userData.wave.value
    w.set(dir*t*.91-i*1.14,calm?-2:((t*3.54)%12+12)%12-1,orange)
    ring.material.color
      .setRGB(1 + orange * 2, 0.94 - orange * 0.72, 0.98 - orange * 0.81)
      .multiplyScalar((i === 3 ? 0.49 : 0.65) * (phase ? 0.75 : 0.44) + 0.23 * strength)
    let count = 0
    // Each seed splits into two daughter arcs, each of which branches again.
    for (let j = 0; j < n; j++) {
      const spoke = j % (n / 2)
      const u = merging ? ease((time - 2.15 - level * 0.59 - (spoke % 3) * 0.17) / 3.6) : 1
      if (!u) continue
      const entry = 1 - u,
        a =
          (j * tau) / n + dir * (clock * (i === 1 ? 0.038 : 0.37 - i * 0.048) + entry * 5.58) + 0.25 * i
      // Use an even harmonic so opposite petals share a radius and depth.
      // Pull echoes outwards without moving any damageable seal.
      const curl=Math.cos((level%2?10:6)*a-dir*t*.68+i*.76)
      const lift=(.125+.13*level)*curl*u
      const r = radius + lift + entry * (12 + 6 * Math.sin(spoke * 12.3)) + dissolve * 3
      const z = 1.05 + lift*.69 - level * 0.57 + 0.39 * Math.cos(4 * a + t) + entry * (j % 2 ? 7 : -16)
      const size =
        (2.13 + level * 0.15) *
        (0.82 + 0.18 * u + 0.09 * strength + 0.22 * charge) *
        (1 - dissolve) *
        ease(u * 4)
      const spec = .58+.93*Math.pow(.5+.5*Math.cos(6*a-dir*t*1.52+level*.65),3)
      const maxDepth=opts.quality===0 ? 1 : 2
      function branch(x, y, z, ang, size, depth) {
        tmp.position.set(x, y, z)
        tmp.rotation.set(
          0.21 * Math.sin(t + a * 3) + entry * 2.5,
          0.17 * Math.cos(t * 0.6 + a) + 0.36 * dissolve,
          ang - Math.PI / 2,
          'ZXY',
        )
        tmp.scale.set(size * (i === 3 ? 0.72 : 0.95), size * (i === 3 ? 1.37 : 1.02), size)
        tmp.updateMatrix()
        petalLight(ring,count,spec,depth+2-maxDepth)
        ring.setMatrixAt(count++, tmp.matrix)
        if (depth > 0)
          for (const s of [-1, 1]) {
            const next = ang + s * (0.68 + 0.2 * Math.sin(t + 2 * i)),
              rad = size * 0.48
            branch(
              x + rad * Math.cos(next),
              y + rad * Math.sin(next),
              z + .18,
              next,
              size * 0.594,
              depth - 1,
            )
          }
      }
      branch(
        Math.cos(a) * r,
        Math.sin(a) * r,
        z,
        a + 0.13 * Math.sin(t + i),
        size,
        maxDepth,
      )
    }
    if(ring.instanceColor) ring.instanceColor.needsUpdate=true
    ring.count = count
    ring.instanceMatrix.needsUpdate = true
  }
  const halo = parts[5]
  halo.visible = age < 0.42 && !crystal
  tmp.rotation.set(0, 0, t * 0.21)
  halo.material.color.setScalar(0.08)
  tmp.position.set(0, 0, -2.3)
  tmp.scale.setScalar(
    (crystal ? 7.55 : merging ? 7.55 - 2.93 * ease(time / 3.7) : 4.62) + 0.4 * pulse - 0.46 * heat,
  )
  tmp.updateMatrix()
  halo.setMatrixAt(0, tmp.matrix)
  halo.instanceMatrix.needsUpdate = true
  const pilot = g.team.find((p) => p.hp > 0) || g.team[0],
    u = gem.material.uniforms
  // Seat the cut behind the leading iris blades, inside the crown.
  gem.position.z = .18
  gem.rotation.set(0.21 * Math.sin(t * 0.9), t * 0.51, crystal ? .29 * Math.sin(t * .81) : t * .23)
  gem.scale.setScalar(1.51 - 0.12 * dark + 0.13 * exposed)
  gem.visible = age < 0.94
  gem.scale.multiplyScalar(Math.max(0.001, collapse))
  gem.scale.y *= 1.1
  u.time.value = t
  u.heart.value = pulse
  u.look.value.set(phase ? 0 : 0.009 * (pilot.x - b.x), phase ? 0 : 0.012 * (pilot.y - b.y))
  u.heat.value = Math.min(1, 0.68 * dark + 0.3 * heat + (b.flash && !calm ? 0.12 : 0))
  glow.visible = age < 0.94
  glow.position.z = -0.59
  glow.scale.setScalar(3.7 + 1.8 * pulse + 2.2 * heat)
}

// A tilted chase camera projects parallel layers at different pixel coordinates.
// Shear the depth axis along the actual viewing ray through the boss. All layer
// centres then share a screen position without flattening the relief of the crown.
const sight = new T.Vector3(),
  shear = new T.Matrix4()
// Enlarge only the two image-plane axes. Keeping depth unchanged preserves
// the five seals' foreground plane and the depth of the central event horizon.
// Callers set an absolute base scale each frame, including during dissolution.
export function centreHeart(root, camera, magnification = 1) {
  camera.updateMatrixWorld()
  sight.copy(root.position).applyMatrix4(camera.matrixWorldInverse)
  const z = Math.min(-0.05, sight.z)
  root.scale.x *= magnification
  root.scale.y *= magnification
  const depth = z * magnification
  shear.set(1, 0, sight.x / depth, 0, 0, 1, sight.y / depth, 0, 0, 0, 1, 0, 0, 0, 0, 1)
  root.userData.aperture28 = T.MathUtils.smoothstep(camera.aspect, .42, .90)
  root.matrixAutoUpdate = false
  root.matrix.compose(root.position, camera.quaternion, root.scale).multiply(shear)
  root.matrixWorldNeedsUpdate = true
}
export function registration(camera, w, h) {
  if (!heart?.parent) return null
  const local = new T.Matrix4()
  function screen(v) {
    const p = v.applyMatrix4(heart.matrixWorld).project(camera)
    return [((1 + p.x) * w) / 2, ((1 - p.y) * h) / 2]
  }
  const centre = screen(heart.children[7].position.clone()),
    errors = []
  for (const layer of heart.children.slice(1, 6)) {
    if (!layer.visible || !layer.count) continue
    const sum = [0, 0]
    for (let j = 0; j < layer.count; j++) {
      layer.getMatrixAt(j, local)
      const p = screen(new T.Vector3().setFromMatrixPosition(local))
      for (let d = 0; d < 2; d++) sum[d] += p[d] / layer.count
    }
    errors.push(Math.hypot(sum[0] - centre[0], sum[1] - centre[1]))
  }
  return { centre, errors }
}
