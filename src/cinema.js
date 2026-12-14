import { endings } from './story.js'
import { coverage } from './coverage.js'
import { shotAt, travel } from './edits.js'
import { coronaArc, plasma } from './current.js'
import * as T from 'three'
import { factory, dress, random, accents, truss, instrument } from './production.js'
import { ashField } from './ash.js'
import { carrier, freighter, lifeboat } from './models.js'
import { molten } from './optics.js'
import { timelineCode } from './encounters.js'
import { chapters, sectors, colours } from './sim.js'
const clamp = (x) => Math.max(0, Math.min(1, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const reels = [
  ['离港', '陆遥', '零七，最后一班船已经走了。', '零七', '还有人没上船。'],
  ['明日来电', '陆遥', '舱压正常。乘员数……零。', '零七', '把声音放大。听。'],
  ['门外', '零七', '我熄了引擎。敲击声还在。', '陆遥', '信号来自整片星云。'],
  ['逆流', '未知信号', '每次你追过来，门都会关上。', '零七', '那就让它一直开着。'],
  ['地火', '陆遥', '地幔在解体。你只有一次机会。', '零七', '找到那艘船了。跟紧我。'],
  ['五份遗言', '零七', '五只黑匣子。编号怎么会一样？', '陆遥', '零七……每一只里都是你的声音。'],
  ['缄默号', '舰长', '城里最后一盏灯灭了。', '零七', '我给你们带路。'],
  ['断桥', '舰长', '桥断了。我们过来了。', '零七', '收到。把钟送到门口。'],
  ['倒数', '陆遥', '零七，仪表上快了一秒。', '零七', '那一秒，借我用一下。'],
  ['第六声', '零七', '这次，换我来敲门。', '姐姐', '听见了。六下。我们一个也没落下。'],
]
export const runtime = (i) => (i === 9 ? 15 : 12)
const pi = Math.PI
export function projection(renderer, pass, environment, ship, flare, skies) {
  const stage = new T.Scene(),
    camera = new T.PerspectiveCamera(44, 1, 0.05, 580)
  stage.environment = environment
  stage.environmentIntensity = 0.29
  const sun = new T.DirectionalLight(0xffebc9, 3.8),
    rim = new T.DirectionalLight(0x5fbcff, 4.8),
    ambient = new T.HemisphereLight(0xdbeaff, 0x66422b, 0.66),
    flash = new T.PointLight(0xff8833, 0, 70, 1.5)
  stage.add(sun, rim, ambient, flash)
  const cover = coverage(stage, camera, flare)
  const arc = coronaArc(stage),
    batch = factory(),
    sets = [],
    props = new Map(),
    cloud = ashField(stage, 78),
    lava = molten()
  stage.add(lava)
  const tex = skies.map((im) => {
    const m = new T.Texture(im)
    m.colorSpace = T.SRGBColorSpace
    if (im.complete && im.naturalWidth) m.needsUpdate = true
    else im.addEventListener('load', () => (m.needsUpdate = true), { once: true })
    return m
  })
  const blueprints = {
    liner: carrier,
    boat: lifeboat,
    cargo: freighter,
    box: () => instrument(batch),
    bridge: () => truss(batch),
  }
  const masters = {}
  function put(tag, name, x, y, z, scale = 1, ax = 0, ay = 0, az = 0) {
    const id = name + ':' + tag
    if (!props.has(id)) {
      let a
      if (typeof name === 'number') {
        a = ship(name)
        for (let k of [-1, 1]) {
          const exhaust = plasma(colours[Math.floor(name / 3)])
          exhaust.position.x = 0.65 * k
          exhaust.name = 'stream'
          a.add(exhaust)
          const glow = flare(colours[Math.floor(name / 3)], 1)
          glow.scale.set(2.5, 0.32, 1)
          glow.position.set(0.65 * k, 0, 1.84)
          a.add(glow)
          const jet = flare(colours[Math.floor(name / 3)], 1)
          jet.position.set(0.65 * k, 0, 2.16)
          jet.scale.setScalar(0.78)
          a.add(jet)
        }
      } else if (name === 'spark' || name === 'ice') a = flare(name === 'ice' ? 0x55ceff : 0xff8f38, 1)
      else {
        masters[name] ??= blueprints[name]()
        a = masters[name].clone()
        if (name === 'liner')
          a.add(
            batch((box) => {
              let r = random(779)
              for (let k of [-1, 1])
                for (let j = 0; j < 620; j++) {
                  const z = r() * 55 - 21,
                    y = r() * 4 - 1.8
                  box(
                    j % 3 ? 0x4a5a72 : 0x91a1b7,
                    k * 11.23,
                    y,
                    z,
                    0.13 + 0.85 * r(),
                    r() * 0.4,
                    0.25 + 1.2 * r(),
                  )
                  box(
                    j % 5 ? 0x7ecefa : 0xff9039,
                    k * 11.58,
                    y,
                    z,
                    0.1,
                    0.032,
                    0.07 + r() * 0.16,
                    0,
                    0,
                    0,
                    1,
                  )
                }
            }),
          )
        if (name === 'cargo') {
          for (let dx of [-1.64, 0, 1.64]) {
            let fire = flare(0x4fffd5, dx ? 1.67 : 2.26)
            fire.position.set(dx, 0, dx ? 1.72 : 2.52)
            a.add(fire)
          }
          a.add(
            batch((box) => {
              for (let k of [-1, 1])
                for (let j = 0; j < 13; j++) {
                  box(0x464d61, k * 0.92, 0.22, j * 0.286 - 1.9, 0.36, 0.27, 0.23)
                  box(0x6f8c9b, k * 1.56, 0.31, j * 0.21 - 1.31, 0.63, 0.088, 0.178)
                  box(0xffaa50, k * 1.56, 0.36, j * 0.21 - 1.31, 0.27, 0.023, 0.037, 0, 0, 0, 1)
                }
            }),
          )
        }
        if (name === 'boat')
          a.add(
            batch((box) => {
              for (let j = 0; j < 24; j++) {
                let a = (j * pi) / 12,
                  x = Math.sin(a),
                  y = Math.cos(a)
                for (let z of [-0.46, 0.46]) {
                  box(0xb45b15, x * 0.46, y * 0.46, z, 0.118, 0.057, 0.11, 0, 0, -a)
                  box(0xff9457, x * 0.485, y * 0.485, z, 0.047, 0.023, 0.043, 0, 0, -a, 1)
                }
                box(0x607182, x * 0.38, y * 0.38, 0, 0.056, 0.133, 0.76, 0, 0, -a)
              }
            }),
          )
      }
      stage.add(a)
      props.set(id, a)
    }
    const a = props.get(id)
    a.visible = true
    a.position.set(x, y, z)
    a.scale.setScalar(scale)
    a.rotation.set(ax, ay, az)
    return a
  }
  const dots = new T.BufferGeometry(),
    rand = random(712)
  const pos = new Float32Array(5100),
    color = new Float32Array(5100)
  for (let j = 0; j < pos.length; j += 3) {
    pos.set([rand() * 130 - 65, rand() * 80 - 40, rand() * 168 - 128], j)
    color.set(rand() > 0.37 ? [0.47, 0.69, 1] : [1, 0.51, 0.19], j)
  }
  dots.setAttribute('position', new T.BufferAttribute(pos, 3))
  dots.setAttribute('color', new T.BufferAttribute(color, 3))
  const dust = new T.Points(
    dots,
    new T.PointsMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.63,
      size: 0.078,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  stage.add(dust)
  const chips = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ color: 0x806958, metalness: 0.5, roughness: 0.48 }),
    280,
  )
  chips.frustumCulled = false
  stage.add(chips)
  const d = new T.Object3D()
  function rupture(x, y, z, t, index, size = 1) {
    if (t < 0 || t > 6) return
    const a = random(59 + index * 5)
    cloud.plume(x, y, z, size * 6, t * 0.56, index * 3.14, 0.95, 10)
    const energy = Math.exp(-t * 3.8)
    if (energy > 0.02) {
      put(index, 'spark', x, y, z + 2, energy * 22 * size)
      flash.intensity += 640 * energy
      flash.position.set(x, y + 1, z + 2)
    }
    for (let i = 0; i < 36 && chips.count < 280; i++) {
      const angle = a() * pi * 2,
        v = 2 + 11 * a(),
        drag = (1 - Math.exp(-t * 0.66)) * 1.51,
        k = a()
      d.position.set(
        x + Math.sin(angle) * v * drag,
        y + Math.cos(angle) * v * drag - 1.35 * t * t,
        z + (a() - 0.36) * 17 * drag,
      )
      d.rotation.set(k * t, angle + t * 2, a() * 6 + t * 4)
      d.scale.set(0.09 + 0.5 * k, 0.1 + k * 0.12, 0.17 + a() * 0.82)
      d.updateMatrix()
      chips.setMatrixAt(chips.count++, d.matrix)
    }
  }
  const layer = document.querySelector('#hud'),
    c = layer.getContext('2d')
  let gears = [],
    last = -1
  return function draw(cut, store) {
    const { i, t, codes, success, finale } = cut,
      s = i >> 1,
      end = i % 2,
      atHome = i === 9 && t >= 4,
      loc = atHome ? 0 : s,
      w = innerWidth,
      h = innerHeight,
      ratio = w / h,
      scale = Math.min(
        devicePixelRatio,
        [0.85, 1.35, 2][store.quality],
        2250 / w,
        Math.sqrt(3300000 / (w * h)),
      )
    if (
      renderer.domElement.width !== Math.floor(w * scale) ||
      renderer.domElement.height !== Math.floor(h * scale)
    ) {
      renderer.setPixelRatio(scale)
      renderer.setSize(w, h, false)
    }
    const shot = shotAt(i, t)
    const seg = Math.min(2, Math.floor(t / 4)),
      u = (t - 4 * seg) / (seg === 2 ? runtime(i) - 8 : 4),
      p = store.calm ? 0.25 + u * 0.5 : travel(i, seg, u),
      flightTime = 4 * seg + (seg === 2 ? runtime(i) - 8 : 4) * p,
      a = p * 0.62 + smooth(p) * 0.38,
      root = codes[0],
      side = codes[1] ?? (root + 3) % 9
    for (const x of props.values()) x.visible = false
    if (last !== loc) {
      for (let part of gears) {
        stage.remove(part)
        part.children.forEach((m) => m.dispose())
      }
      gears = []
      if (last >= 0) stage.remove(sets[last].field)
      sets[loc] ??= dress(batch, loc)
      stage.add(sets[loc].field)
      for (let j = 0; j < 6; j++) {
        let obj = sets[loc].ring.clone()
        gears.push(obj)
        stage.add(obj)
      }
      last = loc
    }
    gears.forEach((g) => (g.visible = false))
    const field = sets[loc].field
    field.visible = true
    field.position.set(0, 0, 0)
    field.rotation.set(0, 0, 0)
    let fog = [0x244775, 0x422678, 0x491d14, 0x824730, 0x211932][loc]
    stage.fog = new T.FogExp2(fog, [0.007, 0.008, 0.009, 0.009, 0.005][loc])
    flash.color.set(0xff8833)
    flash.intensity = 0
    chips.count = 0
    cloud.reset()
    const sky = tex[loc]
    stage.background = sky.image.naturalWidth ? sky : new T.Color(fog)
    const ar = sky.image.naturalWidth / sky.image.naturalHeight || 1.78
    const mag = seg === 1 ? 0.84 : 0.946
    sky.repeat.set(mag * Math.min(1, ratio / ar), mag * Math.min(1, ar / ratio))
    sky.offset.set((1 - sky.repeat.x) * (0.43 + a * 0.15), (1 - sky.repeat.y) * 0.55)
    sun.color.set([0xffd6ac, 0xffc1ea, 0xff9a48, 0xffcf8b, 0xffae87][loc])
    sun.position.set(loc === 2 ? -7 : 7, 4, -4)
    sun.intensity = 3.45
    rim.intensity = 2.47
    rim.color.set([0x7bd6ff, 0x559bff, 0x829eff, 0x619dc9, 0x629aff][loc])
    rim.position.set(-5, 3, 2)
    ambient.intensity = loc === 2 ? 0.84 : 0.52
    dust.position.z = store.calm ? t : 5 * flightTime
    lava.visible = loc === 2 && i === 4
    if (lava.visible) {
      lava.material.uniforms.time.value = t
      lava.material.uniforms.travel.value = store.calm ? 17 * t : 25 * flightTime
      lava.scale.x = 2.3
    }
    let boost = 0
    function lens(x, y, z, tx, ty, tz, fov = 37, roll = 0) {
      const sin = Math.sin(a * pi) * (store.calm ? 0 : 1),
        angle = (i % 2 ? -1 : 1) * sin * [0.099, -0.126, 0.049][seg]
      const dolly = 1 + sin * [0.027, -0.054, 0.074][seg]
      camera.position.set(
        tx + ((x - tx) * Math.cos(angle) + (z - tz) * Math.sin(angle)) * dolly,
        ty + (y - ty) * dolly + sin * 0.021 * Math.hypot(x - tx, z - tz),
        tz + ((z - tz) * Math.cos(angle) - (x - tx) * Math.sin(angle)) * dolly,
      )
      fov = (360 / pi) * Math.atan(Math.tan((fov * pi) / 360) / dolly)
      rim.intensity = 3.2 + 2.3 * sin
      rim.position.set(7 * Math.sin(t * 0.42 + i), 4 - 5 * sin, -6)
      stage.environmentRotation.y = 0.13 * i + 0.16 * a
      camera.lookAt(tx, ty, tz)
      camera.rotateZ(roll * (store.calm ? 0.19 : 1))
      camera.aspect = ratio
      camera.fov =
        (360 / pi) * Math.atan(Math.tan((fov * pi) / 360) * Math.min(2.3, Math.max(1, 1.33 / ratio)))
      camera.updateProjectionMatrix()
    }
    function gate(j, z, size = 1, spin = 0, tilt = 0, x = 0, y = 0) {
      const g = gears[j]
      g.visible = true
      g.position.set(x, y, z)
      g.scale.setScalar(size)
      g.rotation.set(0.08 * tilt, tilt, spin)
    }
    function wing(x, y, z, bank = 0, k = 1, tag = 0) {
      const o = put(
        tag,
        tag ? (i === 9 && tag <= 5 ? timelineCode(root, tag - 1) : side) : root,
        x,
        y + 0.11 * Math.sin(t * 2 + tag),
        z,
        k,
        0.045 * Math.cos(t + tag),
        -0.045 * Math.sin(t * 0.86),
        bank,
      )
      for (let m of o.children)
        if (m.name === 'stream') {
          m.scale.y =
            (seg === 2 ? 5.74 : 1.5) +
            (shot.fast && !store.calm ? 1.85 * Math.sin(Math.PI * shot.q) : 0) +
            0.24 * Math.sin(t * 25)
          m.position.z = 1.57 + m.scale.y / 2
        }
      return o
    }
    const f = p * 2 - 1
    if (i === 0) {
      if (seg === 0) {
        field.visible = false
        put(0, 'liner', -14 + 7 * a, 4, -24, 1, -0.14, -0.55, 0.16)
        for (let j = 0; j < 5; j++) put(j, 'cargo', -3 + j * 5, 1 + j * 0.8, -35 - j * 5, 0.49)
        lens(20 - 17 * a, 8 + 3 * a, 45 - 10 * a, 0, 0, -19, 33, 0.12 - 0.08 * a)
        wing(9 - 9 * a, -0.8 + 1.5 * a, 22 - 26 * a, -0.23, 1.4)
      } else if (seg === 1) {
        field.position.z = a * 36
        gate(0, -32 + 29 * a, 0.84, t * 0.08)
        wing(0, 0, 0, 0.15 * f)
        lens(-4.25 + a * 0.84, 1.43 - 0.52 * a, -3.2 + a * 5.6, 0, 0.16, -0.52, 34 + 0.8 * a, -0.17)
      } else {
        field.position.z = 62 * a
        wing(0, -0.8, a ** 3 * -18, -0.28 * Math.sin(a * pi))
        wing(-4.8, 1, 1 - 13 * a, 0.4, 1, 1)
        wing(5.5, 0.4, 3 - 19 * a, -0.4, 0.85, 2)
        gate(0, -36 + 53 * a, 1, t * 0.08)
        gate(1, -42 + 53 * a, 1.04, -t * 0.06)
        lens(2.8 - 3 * a, 1.5 + a, 12 + 2 * a, 0, 0, -3, 48, -0.14 + 0.22 * a)
        boost = a
      }
    }
    if (i === 1) {
      field.visible = false
      put(0, 'liner', -19, -5, -68, 0.85, -0.18, -1.27, -0.24)
      const k = seg === 1 ? 1.4 : 1
      put(0, 'boat', 0, 0, 0, k, 0.38, t * 0.21, t * 0.15)
      if (seg === 0) {
        wing(7 - 5 * a, 1, -10 + 4 * a, -0.32, 1.25)
        lens(-7 + a * 4, 0.6 + 2 * a, 11 - 4 * a, 1, 0, -1, 30, -0.1)
      }
      if (seg === 1) {
        lens(-2.2 + 3.7 * a, 0.4 - 0.47 * a, 4.4, 0, 0, 0, 34, 0.12)
        let pulse = 0
        for (let beat of beats) pulse += t < beat ? 0 : Math.exp(-12 * (t - beat))
        flash.color.set(0x90ffff)
        flash.intensity = 0.22 + 1.88 * pulse
        flash.position.set(0.8, 0, 1.2)
        put(0, 'ice', 0, 0, 0.94, 0.6 + pulse * 1.54)
      } else flash.color.set(0xff8833)
      if (seg === 2) {
        wing(3, -1, 0, -0.16)
        lens(1 - 6 * a, 1 + 3 * a, 8 + 15 * a, 1, 0, 0, 33, 0.25 * a)
        gate(0, -58, 1.8, t * 0.12, 0.65, 49, 12)
      }
    }
    if (i === 2 || i === 3) {
      field.position.z = 40 * a
      for (let j = 0; j < 4; j++)
        gate(
          j,
          -26 - 27 * j + (seg === 2 ? 58 * a : 9 * a),
          1 + 0.14 * j,
          t * (j % 2 ? -0.2 : 0.145),
          0.36 * Math.sin(j + t),
        )
      if (i === 2) {
        if (seg === 0) {
          wing(-7 + 10 * a, -1, -7 - 12 * a, -0.53)
          lens(-24 + 23 * a, 8, 27, -2, 0, -23, 42, 0.44 - 0.48 * a)
        }
        if (seg === 1) {
          wing(0, 0, 0, 0.22 - 0.56 * a)
          lens(4.5, 1.75, -3.8 + 8 * a, 0, 0, 0, 41, 0.14)
        }
        if (seg === 2) {
          wing(4 - 9 * a, -1, 1 - 4 * a, -0.82 * f)
          lens(-3 + 6 * a, 0.6, 11, 0, 0, -5, 54, 0.24 * f)
          boost = 0.56
        }
      } else {
        if (seg === 0) {
          gate(0, 0, 1, t * 0.2, 0.12)
          lens(12 - 7 * a, 2, 19 + a * 8, 7 - 8 * a, 1, 0, 40, 0.37)
          rupture(13.6, 2, 1, t - 0.81, 2)
          rupture(11, 8, 0, t - 1.2, 1)
        }
        if (seg === 1) {
          for (let j = 0; j < 4; j++) gate(j, -29 * j, 0.59 + j * 0.18, t * 0.12, j * 0.6 * f)
          lens(1, 1, 24 - 14 * a, 0, 0, -7, 42, 1.19 * f)
          put(0, 'ice', 0, 0, -21, 5 + 26 * a ** 3)
          for (let j = 0; j < 5; j++) gate(j, -15 * j, 0.53 + j * 0.055, t * 0.32, j * 0.63 * f)
        }
        if (seg === 2) {
          wing(0, 0.8, -18 * a, -0.56 + 0.55 * a)
          wing(4, -0.4, 3 - 28 * a, 0.29, 1, 1)
          lens(-2, 2 - a, 6 + 7 * a, 0, 0, -5, 50, -0.26)
          boost = a
        }
      }
    }
    if (i === 4) {
      field.position.z = a * 48
      put(0, 'liner', -11, 5, -54, 0.65, 0.24, -1.16, 0.12)
      if (seg === 0) {
        wing(1, -3, -3 - 22 * a, 0.3)
        lens(-14 + 23 * a, 13 - 9 * a, 23 - a * 9, 0, -2, -21, 50, 0.28 - 0.52 * a)
      }
      if (seg === 1) {
        wing(0, -5.3, 0, -0.44 + 0.76 * a)
        lens(5 - 3 * a, -6.1 + a * 2, -4 + 11 * a, 0, -5, -1, 44, 0.24)
        rupture(-5, -8, -7 + 13 * a, t - 4.32, 2, 1.7)
      }
      if (seg === 2) {
        wing(-2 + 5 * a, -4 + 6 * a, -11 * a, 0.58 - 0.91 * a)
        for (let j = 0; j < 4; j++) rupture(-7 + j * 5, 3 + j, -35, t - 8.36 - 0.39 * j, j, 1.77)
        lens(-4, 1, 10, 0, -1, -16, 44, 0.19 * f)
      }
    }
    if (i === 5) {
      field.position.z = t
      field.position.y = -19
      if (seg === 0) {
        for (let j = 0; j < 6; j++) rupture(-9 + 4 * j, 1, -13, t - j * 0.29, j, 1.35)
        put(0, 'box', 2 - 2 * a, -2 + 3 * a, -9 + 13 * a, 0.8, t * 0.56, t * 1.2, t * 0.32)
        lens(4 - 5 * a, 1, 12, 0, 0, 0, 31, 0.31)
      }
      if (seg === 1) {
        put(0, 'box', 0, 0, 0, 1, 0.28, t * 0.7, 0.2)
        lens(3 - 4 * a, 1 - 0.36 * a, 4.65, 0, 0, 0, 32, -0.29)
        flash.position.set(-1, 0, 1.6)
        flash.intensity = 6 + 3 * Math.sin(t * 9)
      }
      if (seg === 2) {
        for (let j = 0; j < 5; j++) {
          const phase = t * 0.19 + j * pi * 0.4,
            r = 4.8 * smooth(a * 1.8)
          put(
            j,
            'box',
            r * Math.sin(phase),
            r * 0.64 * Math.cos(phase),
            -j * 0.29,
            1,
            0.4,
            t * 0.78,
            0.12 * Math.sin(phase),
          )
        }
        lens(-2 + 4 * a, 2, 7 + 13 * a, 0, 0, 0, 34, 0.1)
        put(0, 'spark', 0, 0, -2, 10 * a)
      }
    }
    if (i === 6 || i === 7) {
      field.scale.x = 1.43
      field.position.z = 19 * a
      if (i === 6) {
        put(0, 'cargo', 0, 0, -7 * a, 3.5, 0.03, -0.11, 0.045)
        if (seg === 0) {
          lens(-18 + 12 * a, 15 - 6 * a, 43 - 8 * a, 0, 2, -20, 43, -0.22 + 0.32 * a)
          for (let j = 0; j < 8; j++)
            put(j + 1, 'cargo', (j % 2 ? 1 : -1) * (6 + j * 0.78), j * 0.73 - 5, -20 - j * 8, 0.9)
        }
        if (seg === 1) {
          wing(10, 1, 2 - 6 * a, 0.28)
          lens(16, 4 + a, 9 - 12 * a, 6.5, 1, -3, 48, -0.15)
        }
        if (seg === 2) {
          wing(-5, 0, 14 - 2 * a, 0.32)
          wing(4.8, -1, 14 - 8 * a, -0.29, 1, 1)
          lens(2 - 7 * a, 2, 23, 0, 0, -4, 46, 0.18 * f)
        }
      } else {
        for (let j = -6; j <= 6; j++) {
          const delay = 0.73 + 0.36 * Math.abs(j) + 0.06 * Math.sin(j),
            dt = Math.max(0, t - delay),
            fall = Math.min(120, dt * dt * 2.87)
          put(
            j,
            'bridge',
            j * 4 + Math.sin(j) * 0.67 * dt,
            -0.6 - fall,
            -10 + Math.sin(j * 3) * 2 * dt,
            1,
            0.37 * dt,
            Math.sin(j) * 0.33 * dt,
            0.44 * dt * Math.sign(j),
          )
          if (j % 2 === 0) rupture(j * 4, -1, -10, t - delay, j, 1.08)
        }
        if (seg === 0) lens(12 - 6 * a, 4.3 + 2 * a, 29 - a * 7, 0, -2, -11, 40, -0.16)
        if (seg === 1) {
          put(
            0,
            'cargo',
            0,
            success ? 1 : -2 - a * 10,
            4 - 21 * a,
            2,
            success ? 0.21 : -0.55,
            0,
            success ? -0.14 : a * 2,
          )
          if (!success) rupture(0, -1 - 9 * a, 4 - 21 * a, t - 4.3, 11, 1.28)
          wing(5.65, 1.52, 5 - 15 * a, 0.25)
          lens(6 + 4 * a, 3, 11, -0.8, success ? 0 : -4, 3 - 19 * a, 41, 0.09)
        }
        if (seg === 2) {
          if (success) put(0, 'cargo', 0, 2, -14 - 15 * a, 2)
          wing(-2, 0, -12 * a, 0.12)
          lens(-5, 1, 8 + a * 15, 0, 1, -5, 43, -0.16)
          gate(0, -53, 1.38, -t * 0.12, 0.12)
        }
      }
    }
    if (i === 8 || (i === 9 && !atHome)) {
      for (let j = 0; j < 6; j++) {
        const spin = t * (j % 2 ? 0.21 : -0.16) + j * 0.63
        gate(
          j,
          -j * 4,
          1 + j * 0.32,
          spin,
          (i === 9 ? 1.57 * a : seg === 1 ? 0.86 : 0.48) * Math.sin(j * 0.93 + t * 0.68),
        )
        if (i === 9) gears[j].position.z += a * a * (j % 2 ? 110 : -90)
      }
      if (i === 8) {
        if (seg === 0) {
          wing(9 - 16 * a, 1, 33 - 12 * a, -0.44)
          lens(31 - 26 * a, 12 - 9 * a, 56, 0, 0, -1, 42, -0.29 + 0.42 * a)
        }
        if (seg === 1) {
          lens(7 - 11 * a, 2.5, 19, 7, 1, -9, 46, 0.45 * f)
          put(0, 'spark', 0, 0, -3, 17)
        }
        if (seg === 2) {
          for (let j = -2; j <= 2; j++)
            wing(
              j * 5 * (1 - a),
              j * j * 0.68,
              7 - j * j - 16 * a,
              -j * 0.23,
              1,
              Math.abs(j) * 2 + (j < 0 ? 1 : 0),
            )
          lens(3, 2, 19 - 10 * a, 0, 0, -3, 51, -0.31 * a)
          boost = a * 0.87
        }
      } else {
        for (let j = 0; j < 6; j++)
          rupture(14 * Math.cos((j * pi) / 3), 14 * Math.sin((j * pi) / 3), 0, t - j * 0.41, j, 1.38)
        lens(0, 1, 42 - 37 * a, 0, 0, 0, 49, 0.79 * a)
        put(0, 'ice', 0, 0, -24, 7 + 110 * a ** 4)
        boost = a
      }
    }
    if (atHome) {
      field.visible = false
      if (seg === 1) {
        wing(0, 0, 0, 0.78 - 0.91 * a)
        lens(-2.4 - a * 3, 1, 3 + a * 4, 0, 0, -0.5, 33 + 0.8 * a, 0.34 - 0.27 * a)
      } else {
        if (success) put(0, 'cargo', -14 + 7 * a, 3, -26, 1.9, 0.11, -0.18, 0.08)
        put(0, 'liner', -28 - 14 * a, 6, -64, 0.92, 0.04, -1.21, -0.14)
        for (let j = 0; j < 5; j++) {
          const dir = j % 2 ? -1 : 1,
            lane = 1 + (j >> 1)
          wing(
            dir * lane * 3.5,
            (lane - 1) * 1.6,
            -13 + lane * 3.1 - 24 * a,
            -dir * lane * 0.065,
            0.8,
            j + 1,
          )
        }
        if (codes.length > 1) wing(-10.5, 3.2, -3.7 - 24 * a, 0.2, 0.8, 6)
        wing(0, -0.2, -32 * a, 0.34 - 0.26 * a)
        lens(-5 + 8 * a, 2 + a * 7, 8 + 19 * a, 0, 1, -15, 40, -0.12 + 0.18 * a)
      }
    }
    const change = cover(shot, { i, t, a, lens, wing, put, field, props, gears, root, rim, sun }, store)
    boost = Math.max(boost, change.boost)
    arc(t, s === 1 && !store.calm)
    chips.instanceMatrix.needsUpdate = true
    cloud.update()
    if (store.quality) camera.layers.enable(1)
    else camera.layers.disable(1)
    pass.draw(stage, camera, store.quality, store.calm ? 0 : boost * 0.56, true, store.calm, {
      time: t,
      cut: 'film' + i + '-' + shot.name,
      kick: change.amp * 0.35,
      side: i % 2 ? -1 : 1,
      tint: [0x8ccaff, 0xab71ef, 0xff7233, 0xffc85a, 0xaabbff][s],
    })
    const dpi = Math.min(devicePixelRatio, 1.75)
    if (layer.width !== Math.round(w * dpi) || layer.height !== Math.round(h * dpi)) {
      layer.width = Math.round(w * dpi)
      layer.height = Math.round(h * dpi)
    }
    c.save()
    c.setTransform(dpi, 0, 0, dpi, 0, 0)
    c.clearRect(0, 0, w, h)
    typography(c, w, h, cut, store)
    c.restore()
  }
}
export const beats = [4.32, 4.65, 4.98, 5.82, 6.15, 6.78]
function typography(c, w, h, { i, t, success, finale }, store) {
  const len = runtime(i),
    port = w < h,
    bar = Math.min(0.158 * h, Math.max(port ? 0.14 * h : 0.082 * h, (h - w / 2.38) * 0.5)),
    s = i >> 1
  const [name, from, line, to, reply] =
    i === 7 && !success ? ['断桥', '陆遥', '缄默号的信号断了。', '零七', '我记得航线。跟着我。'] : reels[i]
  c.fillStyle = '#020306'
  c.fillRect(0, 0, w, bar)
  c.fillRect(0, h - bar, w, bar)
  const font = Math.max(14, Math.min(w * 0.021, h * 0.039, 43)) * (store.large ? 1.13 : 1)
  c.shadowColor = 'transparent'
  c.shadowBlur = 0
  if (t < 3.95) {
    c.globalAlpha = smooth((t - 0.38) / 0.85) * smooth((3.92 - t) / 0.5)
    let x = w * 0.071 - 9 * (1 - smooth(t / 3.75)),
      y = h - bar - h * 0.092
    const size = Math.max(24, Math.min(w * 0.043, h * 0.085))
    const bg = c.createLinearGradient(0, y, w * 0.54, port ? y : 0)
    bg.addColorStop(0, '#020717cc')
    bg.addColorStop(1, '#02071700')
    c.fillStyle = bg
    c.fillRect(0, bar, w * 0.68, h - 2 * bar)
    c.fillStyle = '#9ee9ff'
    c.font = '600 ' + Math.max(10, size * 0.24) + 'px Orbit'
    c.fillText(
      '0' + (s + 1) + '     /     ' + chapters[s] + (i % 2 ? '     +     OUT' : '     +     IN'),
      x,
      y - size * 1.14,
    )
    c.font = '700 ' + size + 'px "PingFang SC","Microsoft Yahei",sans-serif'
    c.fillStyle = '#f3f6ff'
    c.fillText(i % 2 ? name : sectors[s], x, y)
    c.fillStyle = '#ffbd7f'
    c.fillRect(x, y + size * 0.31, size * 1.55 * smooth(t / 2), 2)
  }
  c.globalAlpha = 1
  if (t > 3.98) {
    const second = t >= 8,
      fade = smooth((t - (second ? 8 : 4)) / 0.32) * smooth(((second ? len : 8) - t) / 0.48)
    c.globalAlpha = fade
    c.textAlign = 'center'
    c.font = '600 ' + Math.max(11, font * 0.6) + 'px "PingFang SC",sans-serif'
    c.fillStyle = '#99deff'
    // Match the four route portraits in the results screen.
    const sender = i === 9 && finale ? ['姐姐', '陆遥', '舰长', '姐姐'][endings.indexOf(finale)] : to
    c.fillText(second ? sender || to : from, w * 0.5, h - bar * 0.65)
    c.font = '500 ' + font + 'px "PingFang SC","Microsoft Yahei",sans-serif'
    c.fillStyle = '#fff'
    c.fillText(second ? (i === 9 && finale ? finale : reply) : line, w * 0.5, h - bar * 0.23, w * 0.91)
  }
  if (!store.calm && ((i === 9 && t < 4.5 && t > 3.45) || (i === 3 && Math.abs(t - 8) < 0.22))) {
    c.globalAlpha =
      Math.pow(1 - Math.min(1, Math.abs(t - (i === 9 ? 4 : 8)) / (i === 9 ? 0.5 : 0.22)), 2) * 0.86
    c.fillStyle = '#def7ff'
    c.fillRect(0, bar, w, h - 2 * bar)
  }
  c.globalAlpha = 1 - smooth(Math.min(t / 0.52, (len - t) / 0.71))
  c.fillStyle = '#000'
  c.fillRect(0, 0, w, h)
}
