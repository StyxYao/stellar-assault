import { buildHeart, awaken, centreHeart, registration } from './heart.js'
import { animateShip, mechanize, equip } from './rig.js'
import { collectible, spin } from './loot.js'
import { wrecks } from './wreck.js'
import { projection } from './cinema.js'
import { sizes } from './capitals.js'
import { timelineCode } from './encounters.js'
import { crown } from './fold.js'
import { horizon, echo, riftShot } from './liminal.js'
import { obstacle, moveObstacle, ejecta } from './matter.js'
import { optics, wakes, shieldMesh, molten } from './optics.js'
import * as T from 'three'
import { lighting, normalMap } from './lighting.js'
import { flyby, fragments, disassemble, steadyRoll } from './director.js'
import {
  jet,
  drone,
  miniBoss,
  relay,
  arch,
  flagship,
  core,
  landscape,
  lifeboat,
  freighter,
  carrier,
} from './models.js'
import { chase, resetRig } from './chase.js'
import { scaleAt, colours, wingCount, wingOffset } from './sim.js'
import { forceShieldMax } from './arsenal.js'
import { miniColour } from './miniboss.js'
import { createSceneState, resetScene, stepScene } from './scenes.js'
const tau = Math.PI * 2,
  R = Math.random,
  world = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.12, 440)
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('#view'),
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
})
renderer.setClearColor(0, 0)
world.environment = lighting(renderer)
world.environmentIntensity = 0.35
import { debrisField, hitPaint } from './response.js'
import { makeCorona } from './corona.js'
import { spectra } from './spectra.js'
import { atmosphere } from './atmosphere.js'
const air = atmosphere(world)
const signatures = spectra(world)
const debrisFX = debrisField(world)
let corona
let bay = false
world.fog = new T.FogExp2(0x253754, 0.0065)
const skies = Array.from({ length: 5 }, (_, i) => {
  let a = new Image()
  a.src = ASSETS[i]
  return a
})
const ambient = new T.HemisphereLight(0xedfaff, 0x4f6896, 1.48),
  sun = new T.DirectionalLight(0xfff1dc, 2.15),
  back = new T.DirectionalLight(0x72cfff, 2.9)
const edgeLight = new T.DirectionalLight(0xb9dbff, 0)
edgeLight.position.set(-7, 2, 1.25)
world.add(edgeLight)
sun.position.set(5, 8, 3)
back.position.set(-5, 2, -7)
world.add(ambient, sun, back)
const tex = document.createElement('canvas')
tex.width = tex.height = 128
let cx = tex.getContext('2d'),
  g = cx.createRadialGradient(64, 64, 0, 64, 64, 64)
for (let [r, a] of [
  [0, 1],
  [0.13, 0.88],
  [0.35, 0.25],
  [0.7, 0.05],
  [1, 0],
])
  g.addColorStop(r, 'rgba(255,255,255,' + a + ')')
cx.fillStyle = g
cx.fillRect(0, 0, 128, 128)
const glow = new T.CanvasTexture(tex),
  sprites = new Map()
function flare(col, size) {
  if (!sprites.has(col))
    sprites.set(
      col,
      new T.SpriteMaterial({
        map: glow,
        color: col,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    )
  const s = new T.Sprite(sprites.get(col))
  s.scale.setScalar(size)
  return s
}
// Fill the common targeting bracket without stretching the wide gunship.
const miniScale = [1.52, 1.4, 1.53, 1.44, 1.45, 1.48]
const blueprints = new Map()
import { articulate } from './foundry.js'
function model(name, create) {
  if (!blueprints.has(name)) blueprints.set(name, create())
  return blueprints.get(name).clone()
}
function ship(code) {
  return model('player' + code, () => makeShip(code))
}
// Player and clone ships get their own material instances so PHANTOM cloak and
// clone translucency can be animated without tinting every ship using the skin.
function ghostShip(code) {
  const m = ship(code)
  m.traverse((o) => {
    if (!o.material) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const mat of mats) {
      mat.userData.__transparent = !!mat.transparent
      mat.userData.__opacity = mat.opacity
    }
    o.material = Array.isArray(o.material) ? mats.map((mat) => mat.clone()) : mats[0].clone()
    for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
      mat.userData.__transparent = mat.userData.__transparent ?? false
      mat.userData.__opacity = mat.userData.__opacity ?? 1
    }
  })
  return m
}
function setOpacity(m, v) {
  m.traverse((o) => {
    if (!o.material) return
    for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
      const clear = v < 0.999 || !!mat.userData.__transparent
      if (mat.transparent !== clear) {
        mat.transparent = clear
        mat.needsUpdate = true
      }
      mat.opacity = v * (mat.userData.__opacity ?? 1)
    }
  })
}
function makeShip(code) {
  let a = jet(code),
    col = colours[Math.floor(code / 3)]
  for (let i of [-1, 1]) {
    let s = flare(col, 1.07)
    s.position.set(i * 0.65, 0, 1.76)
    a.add(s)
    const muzzle = flare(col, 0.08)
    muzzle.name = 'port'
    muzzle.position.set(0.65 * i, 0.08, -1.23)
    a.add(muzzle)
    let tail = new T.Mesh(
      new T.ConeGeometry(0.16, 1.7, 12),
      new T.ShaderMaterial({
        uniforms: { tint: { value: new T.Color(col) } },
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        vertexShader:
          'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 v;uniform vec3 tint;void main(){gl_FragColor=vec4(mix(tint,vec3(1.),pow(1.-v.y,8.)),.87*pow(1.-v.y,2.6));
      #include <colorspace_fragment>
      }`,
      }),
    )
    tail.rotation.x = Math.PI * 0.5
    tail.position.set(i * 0.65, 0, 2.43)
    a.add(tail)
  }
  equip(a, flare, col)
  return a
}
let yawOffset = 0,
  pitchOffset = 0,
  lastInspect = 0
export function rotateJet(dx, dy) {
  yawOffset += dx * 8
  pitchOffset = T.MathUtils.clamp(pitchOffset + dy * 3, -1.28, 0.54)
  lastInspect = performance.now()
}
const hangar = new T.Group(),
  play = new T.Group(),
  field = new T.Group()
world.add(hangar, play, field)
const beyond = horizon(),
  plume = ejecta(world)
world.add(beyond.mesh)
function old(i) {
  return model('a' + (4 + i), () => flagship(i))
}
function monster() {
  return buildHeart(() => model('fractal', crown), flare)
}
const wreck = wrecks(world, (k) =>
  model('unit' + (k % 4) + '-' + Math.floor(k / 4), () => drone(k % 4, Math.floor(k / 4))),
)
const stuff = new Map(),
  active = new Set()
function entity(key, create) {
  active.add(key)
  if (!stuff.has(key)) {
    let m = create()
    stuff.set(key, m)
    play.add(m)
  }
  return stuff.get(key)
}
const grainGeo = new T.BufferGeometry(),
  specks = new Float32Array(1800 * 3)
for (let i = 0; i < specks.length; i += 3) {
  specks[i] = (R() - 0.5) * 350
  specks[i + 1] = (R() - 0.5) * 195
  specks[i + 2] = -R() * 260
}
grainGeo.setAttribute('position', new T.BufferAttribute(specks, 3))
const stars = new T.Points(
  grainGeo,
  new T.PointsMaterial({ color: 0xe5faff, opacity: 0.74, transparent: true, size: 0.19 }),
)
world.add(stars)
function rockGeometry() {
  const g = new T.IcosahedronGeometry(1, 4),
    p = g.attributes.position,
    c = []
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const v =
      0.88 +
      0.14 * Math.sin(5 * x + 3 * y) * Math.cos(z * 5) +
      0.08 * Math.cos(12 * y - 5 * z) * Math.sin(9 * x) +
      0.048 * Math.cos(x * 28 + z * 34)
    p.setXYZ(i, x * v, y * v * 0.77, z * v * 1.16)
    const b = 0.11 + (v - 0.64) * 1.51 + 0.12 * R()
    c.push(b, b, b * 1.13)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  g.computeVertexNormals()
  return g
}
function regolith() {
  const data = new Uint8Array(256 * 256 * 4)
  let seed = 237
  for (let i = 0; i < 256 * 256; i++) {
    const x = ((i % 256) * tau) / 256,
      y = ((i >> 8) * tau) / 256
    let v = 0
    for (let f = 1; f < 100; f *= 2) {
      const ridge = Math.abs(Math.sin(f * (x + Math.sin(y))) + 0.54 * Math.cos(3 * f * y + Math.cos(x) * 2))
      v += (ridge - 0.57) / f ** 0.38
    }
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const h = Math.min(255, Math.max(20, 125 + v * 56 + (seed / 4294967296) * 45))
    data.set([h, h, h, 255], i * 4)
  }
  const map = new T.DataTexture(data, 256, 256)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(5, 3)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
const stone = regolith()
const rocks = new T.InstancedMesh(
  rockGeometry(),
  new T.MeshStandardMaterial({
    map: stone,
    bumpMap: stone,
    bumpScale: 0.08,
    vertexColors: true,
    color: 0x8b8485,
    flatShading: true,
    roughness: 0.91,
  }),
  130,
)
rocks.frustumCulled = false
world.add(rocks)
const debris = Array.from({ length: 130 }, (_, i) => {
  let a = R() * tau,
    r = 14 + R() * 60
  return [Math.cos(a) * r, Math.sin(a) * r, R() * 310, 0.25 + R() ** 3 * Math.min(5, r / 6)]
})
const dummy = new T.Object3D()
const streaks = new T.BufferGeometry(),
  sv = new Float32Array(160 * 6)
streaks.setAttribute('position', new T.BufferAttribute(sv, 3))
const lines = new T.LineSegments(
  streaks,
  new T.LineBasicMaterial({
    color: 0xb5eaff,
    transparent: true,
    opacity: 0.33,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
)
lines.frustumCulled = false
world.add(lines)
let sector = -1,
  terrain = [],
  gates = [],
  lastCode = -1,
  hero,
  shaking = 0,
  w = 1,
  h = 1,
  quality = -1
const scene = createSceneState()
const clip = new T.Vector3()
import { adjust, rosette, ringError } from './rosette.js'
export function project(x, y, z, echo) {
  let f = scaleAt(z)
  adjust(clip.set(x * f, y * f, -z), echo).project(camera)
  return [((clip.x + 1) * w) / 2, ((1 - clip.y) * h) / 2]
}
const shells = [
  0x3eeaff, 0xffc954, 0xec97ff, 0xff3246, 0xff8230, 0xff38a2, 0xff4e30, 0xff9a33, 0xf53185, 0xff4343,
  0xffbb52,
].map((col, j) => {
  let m = new T.Group(),
    shot = new T.Mesh(
      j < 3
        ? new T.CylinderGeometry(0.084, 0.04, 2.7, 6)
        : [
            () => new T.SphereGeometry(1, 10, 8),
            () => new T.IcosahedronGeometry(1.27, 0),
            () => new T.OctahedronGeometry(1.23),
            () => new T.TorusGeometry(1.56, 0.29, 5, 20),
            () => new T.ConeGeometry(0.9, 4, 5).rotateX(Math.PI / 2),
            () => new T.TorusGeometry(1.41, 0.24, 5, 4),
            () => new T.DodecahedronGeometry(1.23),
            () => new T.TorusGeometry(1.65, 0.21, 6, 6),
          ][j - 3](),
      new T.MeshBasicMaterial({ color: j >= 3 ? 0xfff4ad : 0xe3ffff }),
    )
  if (j >= 3) {
    shot.scale.setScalar(0.19)
    if (j >= 4) {
      const collar = new T.Mesh(
        new T.TorusGeometry(0.38, 0.036, 5, j === 4 ? 16 : 3 + (j % 5)),
        new T.MeshBasicMaterial({ color: col }),
      )
      collar.rotation.z = j * 0.71
      m.add(collar)
    }
    const tracer = new T.Mesh(
      new T.ConeGeometry(0.12, 1.65, 8),
      new T.MeshBasicMaterial({
        color: col,
        transparent: true,
        blending: T.AdditiveBlending,
        opacity: 0.63,
        depthWrite: false,
      }),
    )
    tracer.rotation.x = -Math.PI / 2
    tracer.position.z = -0.825
    m.add(tracer)
  } else shot.rotation.x = -Math.PI / 2
  m.add(shot)
  let s = flare(col, j >= 3 ? 1.6 : 1.02)
  s.position.z = 0.1
  m.add(s)
  return m
})
const shield = shieldMesh(),
  pass = optics(renderer),
  tails = wakes(world)
const rimFlash = new T.PointLight(0xff9e60, 0, 32)
const deck = new T.Mesh(
  new T.PlaneGeometry(40, 185),
  new T.MeshStandardMaterial({
    color: 0x202c3a,
    metalness: 0.82,
    roughness: 0.16,
    normalMap,
    normalScale: new T.Vector2(0.16, 0.16),
  }),
)
const deckSolid = deck.material,
  // Stage 1's deck is an energy track: translucent so the sky remains readable.
  deckTrack = new T.MeshStandardMaterial({
    color: 0x103342,
    metalness: 0.55,
    roughness: 0.32,
    normalMap,
    normalScale: new T.Vector2(0.12, 0.12),
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    emissive: 0x0a5570,
    emissiveIntensity: 0.6,
  }),
  railPositions = []
for (const x of [-18.2, -12.1, 12.1, 18.2])
  for (let y = -92; y < 92; y += 4) railPositions.push(x, y, 0.05, x, y + 2.2, 0.05)
for (let y = -88; y < 92; y += 12) railPositions.push(-18.2, y, 0.05, 18.2, y, 0.05)
const rails = new T.LineSegments(
  new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(railPositions, 3)),
  new T.LineBasicMaterial({
    color: 0x62eaff,
    transparent: true,
    opacity: 0.5,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
)
rails.renderOrder = 1
rails.visible = false
deck.add(rails)
deck.geometry.attributes.uv.array.forEach((v, i, a) => (a[i] *= i % 2 ? 20 : 5))
deck.rotation.x = -Math.PI / 2
deck.position.set(0, -10.2, -72)
world.add(deck)
const trackBase = new T.Color(0x103342),
  trackWorn = new T.Color(0x2d211f),
  glowBase = new T.Color(0x0a5570),
  glowWorn = new T.Color(0x7a2c0e),
  railBase = new T.Color(0x62eaff),
  railWorn = new T.Color(0xff8a3c),
  railCount = rails.geometry.attributes.position.count
// Applies the lightweight scenery pose without touching combat, camera or sky4.
function applyScene(pose, stage) {
  const tilt = pose.tilt,
    slide = pose.slide
  field.rotation.z = tilt * 0.085
  field.position.x = slide * 4.2
  stars.position.x = -slide * 10
  stars.rotation.z = tilt * 0.055
  lines.position.x = -slide * 7
  lines.rotation.z = tilt * 0.035
  rocks.position.x = -slide * 6
  rocks.rotation.z = tilt * 0.03
  if (stage === 0) {
    deck.position.x = slide * 1.6
    deck.rotation.z = tilt * 0.035
    deckTrack.color.copy(trackBase).lerp(trackWorn, pose.wear)
    deckTrack.emissive.copy(glowBase).lerp(glowWorn, pose.wear)
    deckTrack.opacity = 0.3 - 0.15 * pose.wear
    deckTrack.emissiveIntensity = 0.6 - 0.42 * pose.wear
    rails.material.color.copy(railBase).lerp(railWorn, pose.wear)
    rails.material.opacity = 0.5 - 0.32 * pose.wear
    rails.geometry.setDrawRange(0, Math.max(2, Math.floor(railCount * (1 - 0.32 * pose.wear))))
  } else {
    deck.position.x = 0
    deck.rotation.z = 0
    deckTrack.color.copy(trackBase)
    deckTrack.emissive.copy(glowBase)
    deckTrack.opacity = 0.3
    deckTrack.emissiveIntensity = 0.6
    rails.material.color.copy(railBase)
    rails.material.opacity = 0.5
    rails.geometry.setDrawRange(0, railCount)
  }
}
function resetSceneVisuals() {
  field.rotation.z = field.position.x = 0
  stars.position.x = stars.rotation.z = 0
  lines.position.x = lines.rotation.z = 0
  rocks.position.x = rocks.rotation.z = 0
  deck.position.x = deck.rotation.z = 0
  deckTrack.color.copy(trackBase)
  deckTrack.emissive.copy(glowBase)
  deckTrack.opacity = 0.3
  deckTrack.emissiveIntensity = 0.6
  rails.material.color.copy(railBase)
  rails.material.opacity = 0.5
  rails.geometry.setDrawRange(0, railCount)
}
const floor = molten()
world.add(rimFlash, floor)
const wire = new T.Mesh(
  new T.CylinderGeometry(0.046, 0.046, 1, 8),
  new T.MeshBasicMaterial({
    color: 0x47f5ff,
    transparent: true,
    opacity: 0.76,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
)
const axisY = new T.Vector3(0, 1, 0),
  delta = new T.Vector3()
let fx = []
// Round boundaries can happen without an intervening menu frame (restart, simulator, LAN).
export function clearTransient() {
  for (const f of fx) {
    for (const mesh of [f.ring, f.sparks])
      if (mesh) {
        world.remove(mesh)
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    world.remove(f.light)
  }
  fx.length = 0
  wreck.draw(0, true)
  kick = 0
  rimFlash.intensity = shaking = 0
  signatures.draw(null)
  plume.tick(0, innerHeight, true)
  debrisFX.draw(0, camera, true)
  resetRig()
  resetScene(scene)
  resetSceneVisuals()
}
let kick = 0,
  hitX = 0.5,
  hitY = 0.5
export function impulse(k, o, settings) {
  if (o.orbit) return
  if (o.echo !== undefined && (k === 'impact' || k === 'explode')) {
    const f = scaleAt(o.z),
      v = adjust(new T.Vector3(o.x * f, o.y * f, -o.z), o.echo)
    o = { ...o, x: v.x / f, y: v.y / f }
  }
  if (k === 'detonate') {
    const debris = { ...o, hp: 0, heavy: true }
    plume.burst('explode', debris, settings.calm ? 0 : settings.quality)
    debrisFX.add('explode', debris, settings)
    if (settings.shake && !settings.calm) shaking = Math.max(shaking, 0.091)
  }
  if (
    (k === 'hurt' || k === 'shieldHit' || k === 'impact' || k === 'explode') &&
    settings.shake &&
    !settings.calm
  ) {
    const strength =
      k === 'hurt'
        ? 0.95
        : k === 'shieldHit'
          ? 0.42
          : k === 'explode'
            ? o.big
              ? 1
              : 0.33
            : o.critical
              ? 0.19
              : 0.068
    if (strength >= kick) {
      const [px, py] = project(o.x || 0, o.y || 0, o.z || 0)
      hitX = Math.min(1, Math.max(0, px / w))
      hitY = 1 - Math.min(1, Math.max(0, py / h))
      kick = strength
    }
    shaking = Math.max(shaking, strength * 0.172)
  }
  signatures.launch(k, o)
  debrisFX.add(k, o, settings)
  if (k === 'explode') wreck.add(o, settings)
  if (['impact', 'explode', 'perfect', 'pickup', 'bomb', 'force', 'phase', 'dash', 'pass'].includes(k))
    plume.burst(k, o.z === undefined ? { ...o, z: 0 } : o, settings.calm ? 0 : settings.quality)
  if (k === 'hurt' || k === 'roll' || k === 'bomb' || k === 'force' || k === 'phase' || k === 'explode')
    shaking = Math.max(
      shaking,
      settings.shake && !settings.calm
        ? k === 'hurt' || o.big
          ? 0.34
          : k === 'explode'
            ? 0.055
            : 0.16
        : 0,
    )
  if (
    k === 'explode' ||
    k === 'bomb' ||
    k === 'force' ||
    k === 'phase' ||
    k === 'lance' ||
    k === 'pickup'
  ) {
    let power = o.big
        ? 3
        : o.mini
          ? 1.85
          : k === 'bomb'
          ? 2.3
          : k === 'force'
            ? 2
            : k === 'phase'
              ? 1.6
              : 0.85,
      z = o.z || 0,
      f = scaleAt(z)
    const pos = new T.Vector3(o.x * f, o.y * f, -z)
    const col =
      k === 'explode'
        ? 0xff7418
        : k === 'pickup'
          ? 0x47ffca
          : k === 'force'
            ? 0x74f4ff
            : k === 'phase'
              ? 0xd28bff
              : colours[o.type]
    let light = flare(col, 1)
    light.position.copy(pos)
    world.add(light)
    let ring = new T.Mesh(
      new T.RingGeometry(0.95, 1, 48),
      new T.MeshBasicMaterial({
        color: col,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    ring.position.copy(pos)
    world.add(ring)
    if (k === 'lance') {
      ring.geometry.dispose()
      ring.geometry = new T.CylinderGeometry(1.6, 0.22, 90, 12)
      ring.rotation.x = -Math.PI / 2
      ring.position.z = -45 - z
      ring.position.x = o.x * scaleAt(z + 45)
      ring.position.y = o.y * scaleAt(z + 45)
      ring.rotation.z = Math.atan(o.x * 0.023)
      ring.rotation.x += Math.atan(o.y * 0.023)
    }
    let sparks
    if (k === 'explode') {
      const n = o.big ? 190 : o.mini ? 110 : 48,
        buf = new Float32Array(n * 6),
        hues = new Float32Array(n * 6),
        geo = new T.BufferGeometry()
      for (let i = 0; i < n; i++) {
        const a = tau * R(),
          r = 0.3 + R() * 4,
          d = (R() - 0.32) * 6,
          v = Math.cos(a) * r,
          w = Math.sin(a) * r
        buf.set([v, w, d, v * 0.76, w * 0.76, d * 0.76], i * 6)
        hues.set([1, 0.56 + R() * 0.44, 0.33, 0.75, 0.09, 0.01], i * 6)
      }
      geo.setAttribute('position', new T.BufferAttribute(buf, 3))
      geo.setAttribute('color', new T.BufferAttribute(hues, 3))
      sparks = new T.LineSegments(
        geo,
        new T.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      )
      sparks.position.copy(pos)
      world.add(sparks)
    }
    fx.push({ light, ring, power, t: 0, f, k, sparks })
  }
}
const sky = document.querySelector('#sky')
// Normalised position of the painted black hole in art/sky4.png.
const SKY4_HOLE = [0.5012, 0.4264]
// Shift/zoom only the Stage-5 backdrop so its painted hole sits on the given
// NDC point (the corridor vanishing point in flight, or the 3D collapse hole).
function alignSky4(focus) {
  const img = skies[4]
  const iw = img.naturalWidth || 1672,
    ih = img.naturalHeight || 941,
    W = w,
    H = h,
    cover = Math.max(W / iw, H / ih),
    dw = iw * cover,
    dh = ih * cover,
    hx = (W - dw) / 2 + SKY4_HOLE[0] * dw - W / 2,
    hy = (H - dh) / 2 + SKY4_HOLE[1] * dh - H / 2,
    tx = (focus.x * W) / 2,
    ty = (-focus.y * H) / 2,
    den = [hx + W / 2, W / 2 - hx, hy + H / 2, H / 2 - hy]
  if (den.some((d) => d <= 0.001)) return false
  const scale = Math.max(
    1.09,
    (tx + W / 2) / den[0],
    (W / 2 - tx) / den[1],
    (ty + H / 2) / den[2],
    (H / 2 - ty) / den[3],
  )
  const dx = tx / scale - hx,
    dy = ty / scale - hy
  sky.style.transform =
    'scale(' +
    scale.toFixed(4) +
    ') translate(' +
    ((dx / W) * 100).toFixed(3) +
    '%,' +
    ((dy / H) * 100).toFixed(3) +
    '%)'
  return true
}
function setStage(stage) {
  sector = stage
  deck.material = stage === 0 ? deckTrack : deckSolid
  deck.scale.x = stage === 0 ? 0.66 : 1
  rails.visible = stage === 0
  if (!bay) sky.src = skies[stage].src
  world.fog.color.set([0x263951, 0x372052, 0x522115, 0x8c775d, 0x241945][stage])
  back.color.set([0x69caff, 0xc464ff, 0xff5826, 0xffd069, 0x468eff][stage])
  field.clear()
  gates = []
  terrain = []
  let land = model('land' + sector, () => landscape(sector))
  for (let i = 0; i < 5; i++) {
    const m = land.clone()
    terrain.push(m)
    field.add(m)
  }
  let base = model('gate' + sector, () => arch(sector))
  for (let i = 0; i < 4; i++) {
    let gate = base.clone()
    gates.push(gate)
    field.add(gate)
  }
}

function scenery(t, travel, menu, rolling, capital) {
  deck.visible = !menu && (sector === 0 || sector === 1) && !capital

  floor.visible = !menu && sector === 2
  floor.material.uniforms.travel.value = travel
  floor.material.uniforms.time.value = t
  field.visible = !menu
  for (let [i, m] of terrain.entries()) {
    m.visible = !(capital && (sector === 0 || sector === 3) && i % 2 === 1)
    const apron = capital ? (sector === 2 ? 2.28 : 1.68) : 1
    m.scale.set(apron, capital ? 1.38 : 1, 1)
    m.position.z = 42 - ((i * 60 + 64 - (travel % 300) + 300) % 300)
    m.rotation.z = sector === 4 ? t * 0.12 : sector === 1 ? Math.sin(i + t * 0.15) * 0.24 : 0
  }
  for (let [i, m] of gates.entries()) {
    m.scale.setScalar(capital ? 2.05 : 1)
    m.position.z = 24 - ((i * 84 + 64 - (travel % 336) + 336) % 336)
    m.rotation.z = t * (i % 2 ? 0.07 : -0.05) + i * 0.22
    m.rotation.y = 0.09 * Math.sin(i + t * 0.18)
    m.visible =
      !menu && ((sector === 0 && !capital) || (sector === 3 && i % 2 === 0) || (sector === 4 && i === 0))
  }
  for (let [i, [x, y, d, size]] of debris.entries()) {
    dummy.position.set(x, y, (menu ? -55 : 17) - ((d - (travel % 310) + 310) % 310))
    if (capital) {
      dummy.position.x *= 1.65
      dummy.position.y *= 1.52
    }
    dummy.rotation.set(i + t * 0.09, i * 5, t * 0.12 + i)
    dummy.scale.setScalar(menu ? size * 0.65 : sector === 0 || sector === 2 ? size : size * 0.39)
    dummy.updateMatrix()
    rocks.setMatrixAt(i, dummy.matrix)
  }
  rocks.count = quality === 0 ? 72 : 130
  rocks.instanceMatrix.needsUpdate = true
  stars.position.z = (travel * 0.28) % 65
  for (let i = 0; i < 160; i++) {
    let a = i * 17.17,
      r = 6 + (i % 32),
      j = i * 6,
      z = 9 - ((i * 19.63 - (travel % 130) + 130) % 130)
    sv[j] = sv[j + 3] = r * Math.cos(a)
    sv[j + 1] = sv[j + 4] = r * Math.sin(a)
    sv[j + 2] = z
    sv[j + 5] = z - (rolling ? 12 : menu ? 0.35 : 1.36)
  }
  streaks.attributes.position.needsUpdate = true
}
let movieRenderer
export function cinema(cut, store) {
  movieRenderer ??= projection(renderer, pass, world.environment, ship, flare, skies)
  movieRenderer(cut, store)
  quality = -1
}
let pose
export function render({ state, game, code, t, dt, settings, stage, previous = null, fraction = 1 }) {
  pose = null
  const menu = !game
  const capital = game?.boss && !game.beyond && game.phase !== 'rift'
  edgeLight.intensity = capital ? 1.45 : 0
  sun.intensity = menu ? 1.87 : capital ? 2.94 : 2.15
  let q = settings.quality
  if (q) camera.layers.enable(1)
  else camera.layers.disable(1)
  world.environmentIntensity = menu ? 0.48 : capital ? 0.56 : 0.37
  wreck.draw(dt, menu || game?.orbit || game?.phase === 'rift' || settings.calm || !q)
  air(game, settings, t)
  if (menu || game?.orbit) {
    rosette(camera, null)
    signatures.draw(game, t, dt, settings)
  }
  plume.tick(dt, innerHeight, menu)
  if (w !== innerWidth || h !== innerHeight || quality !== q) {
    w = innerWidth
    h = innerHeight
    quality = q
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, [0.8, 1.35, 2][q], 2300 / w, Math.sqrt(3500000 / (w * h))),
    )
    renderer.setSize(w, h, false)
    camera.aspect = w / h
  }
  if (menu !== bay) {
    bay = menu
    sky.src = menu ? ASSETS.bay : skies[stage].src
    rocks.visible = lines.visible = stars.visible = !menu
    ambient.intensity = menu ? 0.66 : 1.22
    sun.intensity = menu ? 1.87 : 2.13
    sun.position.set(menu ? -4 : 5, 8, menu ? -4 : 3)
    back.position.set(menu ? 6 : -5, 2, menu ? 2 : -7)
  }
  if (sector !== stage) setStage(stage)
  tails.reset()
  hangar.visible = menu
  play.visible = !menu
  const lead = game?.team.find((p) => p.hp > 0) || game?.team[0],
    roll = !menu && lead?.roll > 0
  if (corona) corona.zone.visible = false
  if (game?.orbit) {
    corona ??= makeCorona(world, ship, drone, arch, flare, carrier, rocks.geometry)
    deck.visible = false
    beyond.mesh.visible = false
    field.visible = play.visible = rocks.visible = stars.visible = lines.visible = floor.visible = false
    world.fog.density = 0.0028
    back.color.set(0xffc480)
    back.intensity = 3.46
    debrisFX.draw(dt, camera, true)
    corona.draw(game, camera, settings)
    pass.draw(world, camera, q, settings.calm ? 0 : game.orbit.drive, false, settings.calm)
    return
  }
  const scenePose = stepScene(scene, {
    game,
    menu,
    stage,
    dt,
    settings,
    progress:
      game && Number.isFinite(game.spawnTime) && game.spawnTime > 0 ? game.timer / game.spawnTime : 0,
  })
  applyScene(scenePose, stage)
  world.fog.density = 0.0065
  if (!menu) stars.visible = true
  scenery(t, menu ? t * 2.5 : game.travel, menu, roll || lead?.dash > 0.85, capital)
  if (menu) {
    resetRig()
    if (lastCode !== code) {
      hangar.clear()
      yawOffset = pitchOffset = 0
      hero = ship(code)
      lastCode = code
      hangar.add(hero)
    }
    const narrow = camera.aspect < 1.06
    camera.fov = 42
    camera.position.set(0, 0, 9)
    camera.lookAt(0, 0, 0)
    hero.position.set(
      narrow ? -camera.aspect * 0.76 : camera.aspect * 1.38,
      narrow ? 1.35 : 1.01 + Math.sin(t * 0.8) * 0.11,
      0,
    )
    if (performance.now() - lastInspect > 2400) {
      yawOffset = Math.atan2(Math.sin(yawOffset), Math.cos(yawOffset)) * Math.exp(-dt * 3)
      pitchOffset *= Math.exp(-dt * 3)
    }
    hero.rotation.set(
      pitchOffset + 0.38 + 0.068 * Math.sin(t * 0.41),
      yawOffset + 1.33 + 0.165 * Math.sin(t * 0.31),
      0.795 + 0.053 * Math.cos(t * 0.53),
      'YXZ',
    )
    hero.scale.setScalar(narrow ? 0.66 * camera.aspect : Math.min(1.08, 0.542 * camera.aspect))
    sky.style.transform = 'scale(1.08) translate(' + Math.sin(t * 0.15) * 1.7 + '%,0)'
  } else {
    const [x, y] = chase(
      camera,
      game,
      dt,
      settings.calm ? { ...settings, shake: false } : settings,
      settings.calm ? 0 : shaking,
    )
    if (stage === 4)
      // Stage 5 keeps its focused black-hole transform untouched; alignSky4 owns it.
      sky.style.transform = 'scale(1.09) translate(' + -x * 0.94 + '%,' + y + '%)'
    else
      sky.style.transform =
        'scale(1.09) translate(' +
        (-x * 0.94 - scenePose.slide * 1.8) +
        '%,' +
        (y + scenePose.tilt * 0.6) +
        '%)' +
        (Math.abs(scenePose.tilt) > 0.002
          ? ' rotate(' + (scenePose.tilt * 0.55).toFixed(3) + 'deg)'
          : '')
    if (game.entry > 0) flyby(camera, game)
    rosette(camera, game)
    signatures.draw(game, t, dt, settings)
    active.clear()
    if (q && !settings.calm) {
      if (scenePose.crash) {
        const c = scenePose.crash
        const m = entity('sceneArk' + stage, () => {
          const g = model('ark', carrier)
          const hit = flare(0xffb45a, 1)
          hit.name = 'sceneHit'
          g.add(hit)
          return g
        })
        m.position.set(c.x, c.y, c.z)
        m.rotation.set(0.24 + c.u * 1.35, 0.85 + c.u * 0.9, c.side * (0.35 + c.u * 2.5))
        m.scale.setScalar(0.21 * (1 - 0.22 * c.u))
        const hit = m.getObjectByName('sceneHit')
        if (hit) hit.scale.setScalar(Math.max(0.0001, 38 * c.flash))
      }
      for (const ev of scenePose.events) {
        if (ev === 'crashHit' && scenePose.crash) {
          const c = scenePose.crash,
            depth = -c.z,
            f = scaleAt(depth),
            o = { x: c.x / f, y: c.y / f, z: depth }
          plume.burst('explode', o, q)
          wreck.add(
            { ...o, kind: 0, typeId: stage % 4, vx: -c.side * 2, vy: -4, vz: 9, id: 8100 + stage, t: 0 },
            settings,
          )
        }
        if (ev === 'clearSpark') {
          const depth = 64,
            f = scaleAt(depth),
            s = scenePose.direction,
            o = { x: (s * 24) / f, y: 6 / f, z: depth }
          plume.burst('explode', o, q)
          wreck.add(
            { ...o, kind: 0, typeId: (stage + 1) % 4, vx: -s * 1.5, vy: -2.5, vz: 12, id: 8200 + stage, t: 0 },
            settings,
          )
        }
      }
    }
    if ((stage === 0 || stage === 3) && !game.boss) {
      const ark = entity('carrier', () => model('ark', carrier))
      const s = stage === 3 ? -1 : 1
      ark.position.set(
        s * (34 + Math.sin(game.timer * 0.2) * 3),
        12 + Math.sin(game.timer * 0.23) * 3,
        55 - ((game.travel * 0.32 + 185) % 315),
      )
      ark.rotation.set(0.15, -0.06 * s, 0.17 * s)
    }
    if (!game.boss && !game.opts.mode && !game.opts.range && !game.lesson && !game.orbit) {
      const age = game.timer - game.spawnTime * 0.647
      if (age > 0 && age < 5) {
        for (let j = 0; j <= stage; j++) {
          const u = (age - j * 0.17) / 4.18
          if (u < 0 || u > 1) continue
          const echo = entity('omen' + stage + '-' + j, () => ship(timelineCode(game.team[0].code, j)))
          echo.position.set(
            -5.8 - 2.1 * j + u * 14,
            1.1 + Math.sin(u * 3.14) * 3 + j * 0.7,
            -2 - 97 * u * u,
          )
          echo.rotation.set(0.2, -0.24, 0.75 * Math.sin(u * 5 - j))
          echo.scale.setScalar(0.72 * Math.min(1, 8 * u, 7 * (1 - u)))
        }
      }
    }
    if (game.convoy) {
      const c = game.convoy,
        f = scaleAt(c.z)
      const m = entity('convoy', () => model('transport', freighter))
      m.position.set(c.x * f, c.y * f, -c.z)
      m.scale.setScalar(0.9 * f)
      m.rotation.z = Math.sin(game.timer * 1.35) * 0.18 + c.flash * 0.61
    }
    if (game.phase === 'rift') riftShot(game, camera, entity, old, monster, flare, settings)
    if (
      (game.phase === 'exit' || (game.phase === 'rift' && !game.merging && game.warp < 2.1)) &&
      game.boss
    ) {
      const b = game.boss,
        age = game.phase === 'rift' ? game.warp : 2.2 - game.outro
      const broken = entity('break' + b.id, () =>
        fragments(b, b.fractal ? model('fractal', crown) : old(b.kind - 4)),
      )
      broken.rotation.set(0.16 * Math.sin(b.t), 0.14 * Math.sin(b.t * 2), steadyRoll(b))
      disassemble(b, broken, age)
      for (let i = 0; i < 8; i++) {
        const u = age - 0.1 * i - 0.13
        if (u <= 0 || u >= 0.56) continue
        const v = entity('flash' + i, () => flare(i % 2 ? 0xffc542 : 0xff6037, 1))
        v.position
          .copy(broken.position)
          .addScaledVector(
            new T.Vector3(Math.cos(i * 2.38), Math.sin(i * 2.38), 1.15),
            scaleAt(b.z) * (2.5 + u * 5),
          )
        v.scale.setScalar(13 * Math.sin((u * Math.PI) / 0.56))
      }
    }
    for (let p of game.team) {
      if (game.entry > 0) continue
      if (p.hp <= 0) continue
      const shipAt = (key, dx, sc) => {
        let m = entity(key, () => ghostShip(p.code))
        const f = scaleAt(p.z)
        m.position.set(
          (p.x + dx) * f,
          p.y * f,
          -p.z - (game.phase === 'exit' ? Math.pow(2.2 - game.outro, 3) * 5 : 0),
        )
        if (game.phase === 'rift') {
          const u = Math.min(1, game.warp / 3.25),
            v = Math.max(0, (game.warp - 8.7) / 1.3)
          m.position.multiplyScalar(1 - u)
          m.position.z -= u * u * 79 * (1 - v)
          m.position.x += Math.sin(u * 6.28) * 3 * (1 - v)
          m.position.y += Math.sin(u * 3.14) * 2.35
          m.visible = game.warp < 3.25 || v > 0
        } else m.visible = true
        m.scale.setScalar(sc)
        m.rotation.set(
          0.03 + p.vy * 0.013,
          -p.vx * 0.009,
          -p.vx * 0.037 + (p.roll ? (p.dir * tau * p.roll) / 0.41 : 0),
          'YXZ',
        )
        for (let o of m.children) {
          if (o.name === 'port')
            o.scale.setScalar(
              settings.calm
                ? 0.05
                : Math.min(1.6, 0.095 + Math.max(0, p.fire - (p.odT > 0 ? 0.05 : 0.095)) * 12),
            )
          if (o.name === 'foil')
            o.rotation.x = 0.11 + Math.min(0.46, Math.abs(p.vy) * 0.028) + o.position.x * p.vx * 0.013
        }
        for (let o of m.children)
          if (o.geometry?.type === 'ConeGeometry') {
            o.scale.y = (p.dash > 0.84 ? 1.35 : p.roll ? 1.1 : 0.69) + 0.15 * Math.sin(t * 42)
            o.position.z = 1.62 + 0.85 * o.scale.y
          }
        animateShip(m, p, t, settings)
        setOpacity(m, p.cloak > 0 ? 0.35 : 1)
        if (game.phase === 'rift') m.rotation.z += Math.PI * 2 * Math.min(1, game.warp / 3.25)
        if (dx === 0 && game.phase !== 'rift') {
          m.updateMatrix()
          for (let j = 0; j < 2; j++) tails.follow(p.slot * 2 + j, p, m, game, camera, dt)
        }
        if (game.timer > 2.1 && p.grace > 0 && !p.cloak && !p.roll)
          m.scale.multiplyScalar(0.94 + 0.06 * Math.sin(t * 34))
      }
      shipAt('player' + p.slot + '-' + p.code, 0, game.team.length > 1 ? 0.68 : 0.88)
      if (game.phase === 'rift') continue
      const count = wingCount(p)
      for (let j = 0; j < count; j++)
        shipAt('copy' + p.slot + '-' + p.code + '-' + j, wingOffset(j), p.type === 2 ? 0.38 : 0.26)
      const forceUp = p.type === 1 && p.force !== 'broken' && p.shield > 0
      if (forceUp) {
        const s = entity(
          p.force === 'attached' ? 'shield' + p.slot : 'force' + p.slot,
          () => shield.clone(),
        )
        if (p.force === 'attached') {
          s.position.set(p.x * scaleAt(p.z), p.y * scaleAt(p.z), -p.z)
          s.scale.setScalar(0.76 + 0.22 * Math.min(1, p.shield / forceShieldMax(p)))
        } else {
          const fz = scaleAt(p.forceZ || p.z)
          s.position.set(p.forceX * fz, p.forceY * fz, -(p.forceZ || p.z))
          s.scale.setScalar(0.9)
        }
        s.rotation.y = t * 1.6
      } else if (p.roll > 0 || (p.grace > 0 && !p.cloak && game.timer > 2.1)) {
        let s = entity('shield' + p.slot, () => shield.clone())
        s.position.set(p.x * scaleAt(p.z), p.y * scaleAt(p.z), -p.z)
        s.rotation.y = t * 1.6
      }
      for (const c of p.clones || []) {
        const m = entity('clone' + p.slot + '-' + c.id, () => ghostShip(p.code))
        const f = scaleAt(c.z)
        m.position.set(c.x * f, c.y * f, -c.z)
        m.rotation.set(0.04, -0.05 * c.x, 0.04 * Math.sin(t * 2 + c.id))
        m.scale.setScalar(f * (c.od ? 0.66 : 0.52))
        setOpacity(m, c.od ? 0.84 : 0.72)
        const aura = entity('cloneAura' + p.slot + '-' + c.id, () => flare(c.od ? 0xffd36b : 0x8ff4ff, 1))
        aura.position.copy(m.position)
        aura.scale.setScalar((c.od ? 4.2 : 1.7) * f)
      }
    }
    for (const ally of game.allies || []) {
      const m = entity('alt' + ally.echo + '-' + ally.code, () => ship(ally.code)),
        f = scaleAt(ally.z)
      m.position.set(ally.x * f, ally.y * f, -ally.z)
      m.rotation.set(
        0.04,
        0.045 * ally.x,
        ally.bank + (settings.calm ? 0 : Math.PI * 2 * Math.max(0, 1 - ally.age)),
      )
      m.scale.setScalar(f * (0.49 + 0.1 * Math.min(1, ally.age)))
      const trail = entity('trail' + ally.echo, () => flare(0x73fff4, 1))
      trail.position.copy(m.position)
      trail.scale.setScalar(0.94 + Math.max(0, 1 - ally.age) * 7)
      if (ally.block > 2.39 && ally.intercept) {
        const v = ally.intercept,
          d = scaleAt(v.z)
        const ribbon = entity('cover' + ally.echo, () => wire.clone())
        delta.set(v.x * d, v.y * d, -v.z).sub(m.position)
        ribbon.position.copy(m.position).addScaledVector(delta, 0.5)
        ribbon.scale.set(2, delta.length(), 2)
        ribbon.quaternion.setFromUnitVectors(axisY, delta.normalize())
        const spark = entity('parry' + ally.echo, () => flare(0xbffffa, 1))
        spark.position.set(v.x * d, v.y * d, -v.z)
        spark.scale.setScalar(11 * (ally.block - 2.39))
      }
    }
    for (let a of game.actors) {
      if (
        previous &&
        a === game.boss &&
        !a.fractal &&
        game.phase === 'run' &&
        !game.entry &&
        Math.abs(a.t - previous.t) < 0.06
      ) {
        a = { ...a }
        for (const k in previous) a[k] = previous[k] + (a[k] - previous[k]) * fraction
      }
      const m = entity(a.fractal ? 'axisMundi' : a.big ? game.boss : a, () => {
        if (a.fractal) return monster()
        if (a.echo !== undefined) {
          const g = model('echo' + a.echo, () => echo(a.echo, old(a.echo)))
          const s = flare([0xff3030, 0xbb44ff, 0xff7400, 0xffdd66, 0x11cfff][a.echo], 1.6)
          s.position.z = 0.84
          g.add(s)
          return g
        }
        if (a.mini) {
          const g = model('mini' + a.miniType, () => miniBoss(a.miniType))
          const s = flare(miniColour(a.miniType), 3.8)
          s.position.z = a.miniType === 10 ? 1.43 : 1.15
          const streak = flare(miniColour(a.miniType), 1)
          streak.position.z = s.position.z
          g.add(s, streak)
          return g
        }
        const g = model(a.typeId === undefined ? 'a' + a.kind : 'unit' + a.kind + '-' + a.typeId, () =>
          a.node ? relay() : a.big ? flagship(a.kind - 4) : drone(a.kind, a.typeId),
        )
        if (a.big) {
          articulate(g, a.kind - 4)
          if (a.kind === 8) g.add(model('core' + a.kind, () => core(a.kind - 4)))
        }
        let s = flare(a.node ? 0x54eeff : a.big ? 0xff566a : 0xff1c15, a.big ? 5 : 1.8)
        s.position.z = a.big ? (a.kind === 8 ? 2.54 : -0.48) : 0.94
        g.add(s)
        return g
      })
      const f = scaleAt(a.z)
      m.position.set(a.x * f, a.y * f, -a.z)
      m.scale.setScalar(
        f * (a.mini ? miniScale[a.miniType - 9] : a.big ? (a.fractal ? 1.08 : sizes[a.kind - 4]) : a.kind === 2 ? 1.21 : 0.83),
      )
      m.rotation.set(
        a.big ? 0.084 * Math.sin(a.t * 0.78) : 0.15,
        a.flank
          ? Math.PI * (1 - Math.min(1, a.t / 1.47)) * a.flank
          : a.big
            ? 0.14 * Math.sin(a.t * 0.57)
            : 0.14 * Math.sin(a.t * 2),
        a.node ? a.t * 1.3 : a.big ? steadyRoll(a) : (a.bank ?? Math.sin(a.t * 2 + a.seed) * 0.52),
      )
      if (a.big) {
        if (a.fractal) {
          centreHeart(m, camera)
          awaken(m, game, a, game.timer - game.anchorTime, settings)
          continue
        }
        pose = [a.x, mechanize(m, a, game, settings, flare, dt)]
        if (a.kind === 8) {
          const engine = m.children.at(-2),
            u = engine.getObjectByName('reactor').material.uniforms
          const clock = a.t + (game.entry ? 2.65 - game.entry : 2.65)
          u.t.value = clock
          u.heat.value = a.stun ? 0 : a.rage ? 1 : 0
          engine.rotation.z =
            clock * (a.kind === 6 ? 0.38 : a.kind === 8 ? -0.39 : 1.12) +
            Math.max(0, a.t - (a.enrageTime ?? a.t)) * 0.93
        } else {
          const face = m.children.at(-2)
          face.rotation.y = 0.135 * Math.sin(a.t * 1.5)
          face.rotation.x = (a.kind === 5 ? -0.69 : 0) + 0.064 * Math.sin(a.t * 1.8)
        }
      }
      if (a.echo !== undefined) {
        adjust(m.position, a.echo)
        m.rotation.z = a.t * (a.echo % 2 ? -0.38 : 0.29)
        m.scale.setScalar(f * (a.glow ? 1.16 : 1))
      }
      if (a.mini) {
        // Read the simulation clock instead of accumulating animation time.
        const [, , right, left, light, streak] = m.children
        const calm = settings.calm
        const special = ((a.miniAtk ?? 0) + 1) % (a.rage ? 2 : 3) === 0
        const charge = Math.max(0, 1 - (a.fire ?? 2) / (special ? 0.86 : 0.48))
        const kick = calm ? 0 : Math.max(0, ((a.miniSkillT ?? 0) - 0.78) / 0.22)
        const entry = calm ? 0 : Math.max(0, 1 - a.t / 1.7) ** 2
        const wear = Math.max(0, 1 - 2 * a.hp / a.max)
        const gap = (a.rage ? 0.085 : 0) + charge * (special ? 0.19 : 0.07) - kick * 0.07
        const fold = 0.96 * entry + kick * 0.21 - gap * 0.68
        right.position.x = gap
        left.position.x = -gap
        const rotor = a.miniType === 11 || a.miniType === 13
        right.rotation.y = fold
        left.rotation.y = -fold - wear * 0.76
        left.rotation.x = wear * 0.42
        left.children[1].visible = wear < 0.52
        // Cue the shape of the next barrage. Mirror slits unfold, scythes wind
        // backwards, and the gunship aims along its alternating fan axis.
        if (rotor && !calm) {
          const spin = a.miniType === 11 ? -1 : 1
          m.rotation.z += a.t * (spin < 0 ? -0.51 : 0.88) - spin * (special ? 0.67 : 0.23) * charge
        } else if (a.miniType === 14 || a.miniType === 10) {
          const spread = charge * (a.miniType === 14 ? -0.32 : a.volley % 2 ? -0.22 : 0.55)
          right.rotation.z = spread
          left.rotation.z = -spread
        }
        streak.visible = special && charge > 0 && !calm && !!q
        if (streak.visible) streak.scale.set(8.4 * charge, 0.19 + 0.28 * charge, 1)
        light.scale.setScalar(1.48 + charge * (special ? 3.1 : 1.62) + kick * 2.7 + (a.rage ? 0.5 : 0))
        hitPaint(m, a, calm)
        right.children[0].material = left.children[0].material = m.children[0].material
        continue
      }
      hitPaint(m, a, settings.calm)
      if (a.node && game.boss?.hp > 0) {
        const b = game.boss,
          bf = scaleAt(b.z)
        const line = entity('wire' + a.id, () => wire.clone())
        delta.set(b.x * bf, b.y * bf, -b.z + bf).sub(m.position)
        line.position.copy(m.position).addScaledVector(delta, 0.5)
        line.scale.set(1, delta.length(), 1)
        line.quaternion.setFromUnitVectors(axisY, delta.normalize())
      }
      if (a.big && a.guard && !a.fractal) {
        const bubble = entity('guard', () => shield.clone())
        bubble.position.copy(m.position)
        bubble.scale.setScalar(f * 1.58)
      }
      m.children
        .at(-1)
        .scale.setScalar(
          (a.big ? (a.flash ? 2.77 : 0.65) : a.glow ? 3.64 : 1.8) *
            (a.flash ? 1.48 : 1),
        )
    }
    for (let a of game.shots) {
      if (!a.hostile) continue
      let m = entity(a, () => shells[a.hostile ? 3 + a.kind : a.kind].clone()),
        f = scaleAt(a.z)
      m.position.set(a.x * f, a.y * f, -a.z)
      m.scale.setScalar(
        f * (a.hostile ? (a.kind === 1 ? 1.43 : a.kind ? 1.14 : 1.13) : a.charged ? 1.08 : 0.77),
      )
      m.rotation.set(
        Math.atan(0.023 * a.y + (f * a.vy) / a.vz),
        -Math.atan(0.023 * a.x + (f * a.vx) / a.vz),
        0,
      )
    }
    for (let a of game.drops) {
      let m = entity(a, () => {
        return model('supply-' + a.kind, () => collectible(a.kind, flare))
      })
      const f = scaleAt(a.z)
      m.position.set(a.x * f, a.y * f, -a.z)
      m.scale.setScalar(f)
      spin(m, a, settings.calm ? 0 : t, camera)
    }
    for (let b of game.beams) {
      const m = entity(b, () => model('hazard' + b.type, () => obstacle(b.type, rocks.geometry, flare)))
      moveObstacle(b, m)
    }
    for (let [key, m] of stuff)
      if (!active.has(key)) {
        play.remove(m)
        if (key?.axis !== undefined)
          m.traverse((o) => {
            o.geometry?.dispose()
            o.material?.dispose()
          })
        stuff.delete(key)
      }
  }
  if ((game?.entry > 0 || game?.beyond || (game?.phase === 'rift' && game.warp > 0.73)) && !menu) {
    deck.visible = false
    field.visible = floor.visible = rocks.visible = lines.visible = false
  } else if (!menu) rocks.visible = lines.visible = true
  if (game?.beyond || game?.phase === 'rift') {
    back.color.set(0xff9d64)
    world.environmentIntensity = 0.68
  } else world.environmentIntensity = menu ? 0.48 : capital ? 0.56 : 0.37
  kick *= Math.exp(-12 * dt)
  shaking *= Math.exp(-13 * dt)
  fx = fx.filter((f) => {
    f.t += dt
    let u = f.t / (f.power > 2 ? 0.92 : 0.46)
    if (f.sparks) {
      f.sparks.scale.setScalar(f.f * f.power * Math.sqrt(u))
      f.sparks.material.opacity = 1 - u * u
      if (menu || u >= 1) {
        world.remove(f.sparks)
        f.sparks.geometry.dispose()
        f.sparks.material.dispose()
      }
    }
    if (menu || u >= 1) {
      world.remove(f.ring, f.light)
      f.ring.geometry.dispose()
      f.ring.material.dispose()
      return false
    }
    f.light.scale.setScalar((['bomb', 'force', 'phase'].includes(f.k) ? 4 : 9) * f.f * f.power * (1 - u) ** 2)
    f.ring.material.opacity =
      (1 - u) ** 2 * (f.k === 'explode' ? 0.13 : ['bomb', 'force', 'phase'].includes(f.k) ? 0.32 : 1)
    if (f.k !== 'lance') f.ring.scale.setScalar(f.f * f.power * 4 * Math.sqrt(u))
    return true
  })
  debrisFX.draw(dt, camera, menu)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const focus = beyond.tick(game, camera, q)
  if (stage === 4 && game && focus) alignSky4(focus)
  const flash = fx.findLast(
    (f) => f.k === 'explode' || ['bomb', 'force', 'phase'].includes(f.k) || f.k === 'lance',
  )
  if (game?.team.some((p) => p.odT > 0) && game.phase === 'run' && !game.slow) {
    back.color.set(0xff9d28)
    back.intensity = 4.5
  } else if (game?.slow > 0 && !menu) {
    back.color.set(0x925aff)
    back.intensity = 5.6
  } else {
    back.color.set([0x69caff, 0xc464ff, 0xff5826, 0xffd069, 0x468eff][stage])
    back.intensity = menu ? 1.45 : 2.9
    if (game?.beyond || game?.phase === 'rift') {
      back.color.set(0xff9959)
      back.intensity = 4.8
    }
  }
  if (flash) {
    rimFlash.position.copy(flash.light.position)
    rimFlash.position.z += 3
    rimFlash.color.copy(flash.light.material.color)
    rimFlash.intensity = 125 * flash.power * Math.exp(-9 * flash.t)
  } else rimFlash.intensity = 0
  pass.draw(
    world,
    camera,
    q,
    menu || settings.calm ? 0 : Math.max(...game.team.map((p) => (p.dash > 0.85 || p.perfect ? 1 : 0))),
    !!game?.entry || game?.phase === 'rift',
    settings.calm,
    {
      time: t,
      kick: menu || !settings.shake ? 0 : kick,
      x: hitX,
      y: hitY,
      tint: [0x7aacff, 0xbb7fff, 0xff8134, 0xffd893, 0x7996ff][stage],
      cut: menu ? 'bay' : stage + game.phase + !!game.entry,
    },
  )
}
export function diagnostics() {
  return {
    pose,
    alignment: registration(camera, w, h),
    nodes: ringError(camera, w, h),
    ...pass.info(),
    geometries: renderer.info.memory.geometries,
  }
}
