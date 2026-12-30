import {guides431,reflection431} from './guides431.js'
import {launchQueue431} from './launch431.js'
import {continuous43,tracking43} from './splice43.js'
import { at41 } from './witness41.js'
import { backdrops } from './backdrop42.js'
import {witnessRenderer} from './setpiece41.js'
import { echoes40 } from './afterimage40.js'
import { railBursts40 } from './rail40.js'
import { bounce39 } from './bounce39.js'
import { epoch40, transit36, campaign37 } from './transit36.js'
import { slipstream36 } from './slipstream36.js'
import { guardShell33, tuneGuard33 } from './aegis33.js'
import { bend33, curved33, setRoute33, faceRoute35, attitude33, orient33 } from './corridor33.js'
import { reveal30 } from './lens30.js'
import { illuminate30 } from './sun30.js'
import { strata30,directStrata30 } from './strata30.js'
import { spires26, directSpires26 } from './spire26.js'
import { engine26 } from './ark26.js'
import { crossing25 } from './crossing25.js'
import { shiftCamera } from './duel25.js'
import { introLength } from './ops.js'
let crossingView25
import { fitNozzles26 } from './nozzle26.js'
import { kilns } from './kiln24.js'
import { incoming } from './incoming24.js'
import {meridian} from './meridian22.js'
import {poseFleet} from './fleet22.js'
import { course, arc, track } from './route19.js'
import { omenTime } from './story.js'
import { burn, exhaust } from './thruster18.js'
import { pulse31, emitter31 } from './pulse31.js'
import { riposte31 } from './riposte31.js'
import { glowAlert29 } from './warning29.js'
import { energize } from './power20.js'
import { vectorBlast } from './blast.js'
import { buildHeart, awaken, centreHeart, registration } from './heart.js'
import { animateShip, mechanize, equip } from './rig.js'
import { collectible, spin } from './loot.js'
import { wrecks } from './wreck.js'
import { projection } from './cinema.js'
import { sizes } from './capitals.js'
import { timelineCode } from './encounters.js'
import { refractions36 } from './parallax36.js'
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
  emitter17,
  arch, collar431,
  flagship,
  core,
  landscape,
  lifeboat,
  freighter,
  carrier,
} from './models.js'
import { chase, resetRig } from './chase.js'
import { perfectGuard33, scaleAt, colours, wingCount, wingOffset } from './sim.js'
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
import { haloPair38 } from './corona38.js'
const halo38=haloPair38(world)
const shock = vectorBlast(world)
const air = atmosphere(world)
const jumpPass=slipstream36(world,camera)
const shutterPass = meridian(world)
const signatures = spectra(world)
const debrisFX = debrisField(world)
let corona
let bay = false
world.fog = new T.FogExp2(0x253754, 0.0065)
const sky = document.querySelector('#sky')
const backplate = backdrops(sky, ASSETS)
const skies = backplate.skies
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
const arrayLights = [0x54eeff, 0xffac54, 0xff472d].map(color => flare(color, 1).material)
// Fill the common targeting bracket without stretching the wide gunship.
const miniScale = [1.52, 1.4, 1.53, 1.44, 1.45, 1.48]
const blueprints = new Map()
import { articulate } from './foundry.js'
function model(name, create) {
  if (!blueprints.has(name)) blueprints.set(name, create())
  return blueprints.get(name).clone()
}
function ship(code) {
  const m=model('player' + code, () => makeShip(code))
  for (const child of m.children) if (child.name==='exhaust') child.material=child.material.clone()
  m.userData.ownedJets28=true
  return m
}
// Stage at most one missing airframe per frame. In a regular run the omens
// already populated most of the cache. The direct practice jump bypasses them.
function prepareEcho28(code) {
  for(let i=0;i<5;i++) {
    const next=timelineCode(code,i)
    const key='player'+next
    if(blueprints.has(key))continue
    blueprints.set(key,makeShip(next))
    break
  }
}
// Player and clone ships get their own material instances so PHANTOM cloak and
// clone translucency can be animated without tinting every ship using the skin.
function ghostShip(code) {
  const m = model('player' + code, () => makeShip(code))
  m.userData.privateMaterials=true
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
      if(o.name==="exhaust")mat.uniforms.alpha.value=v
      mat.opacity = v * (mat.userData.__opacity ?? 1)
    }
  })
}
function makeShip(code) {
  let a = jet(code),
    col = colours[Math.floor(code / 3)]
  for (let i of [-1, 1]) {
    let s = flare(col, 1.07)
    s.name='nozzleLight'
    s.position.set(i * 0.65, 0, 1.76)
    a.add(s)
    const muzzle = flare(col, 0.08)
    muzzle.name = 'port'
    muzzle.position.set(0.65 * i, 0.08, -1.23)
    a.add(muzzle)
    a.add(exhaust(col,i,a.name==='Vector18'))
  }
  if (a.name !== 'Vector18') equip(a, flare, col)
  else for (const side of [-1, 1]) {
    const s = flare(0xff732d,0)
    s.name = 'bleed'
    s.position.set(side * 0.42,0.325,0.85)
    a.add(s)
  }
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
import { strikeBank } from './strike27.js'
const armourHits = strikeBank(world)
const beyond = horizon(skies[4]),
  plume = ejecta(world)
world.add(beyond.mesh)
const refractions=refractions36(play)
const visitors40=echoes40(code=>model('player'+code,()=>makeShip(code)))
const rail40=railBursts40(world)
function old(i) {
  return model('a' + (4 + i), () => flagship(i))
}
function monster() {
  return buildHeart(() => model('fractal', crown), flare)
}
const wreck = wrecks(world, (k) =>
  model('unit' + (k % 4) + '-' + Math.floor(k / 4), () => drone(k % 4, Math.floor(k / 4))),
)
const rageRig = buildHerald()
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
let witnessView41
const prepared42 = new Set()
function primeInsert42(game,stage) {
  if (!game?.opts?.cinema || game.opts.mode || game.opts.practice || game.opts.training || game.album ||
      game.witness41 || prepared42.has(stage) || game.timer < at41[stage]-12 || game.timer >= at41[stage]-1) return
  prepared42.add(stage)
  const warm = () => {
    if (bay || sector!==stage || game.timer>=at41[stage]-1) {
      prepared42.delete(stage)
      return
    }
    witnessView41??=witnessRenderer(pass,world.environment,flare)
    witnessView41.prime(stage,world,camera,quality).catch(()=>prepared42.delete(stage))
  }
  if (window.requestIdleCallback) window.requestIdleCallback(warm,{timeout:490})
  else setTimeout(warm,160)
}
let sector = -1,
  terrain = [],
  gates = [],
  lastCode = -1,
  hero,
  nozzleDrive26,
  shaking = 0,
  w = 1,
  h = 1,
  quality = -1
const scene = createSceneState()
const clip = new T.Vector3()
import { buildHerald, herald } from './herald29.js'
import { seals } from './lock28.js'
import { adjust, rosette, ringError, releaseOrigin, firingPlane } from './rosette.js'
export function project(x, y, z, echo) {
  let f = scaleAt(z)
  bend33(clip.set(x * f, y * f, -z))
  if (echo === 'lane') firingPlane(clip)
  else adjust(clip, echo)
  clip.project(camera)
  return [((clip.x + 1) * w) / 2, ((1 - clip.y) * h) / 2]
}
export function coreProject31(p) {
  const m = stuff.get('player' + p.slot + '-' + p.code)
  if (!m || !emitter31(m,clip)) return project(p.x,p.y,p.z)
  clip.project(camera)
  return [((clip.x+1)*w)/2,((1-clip.y)*h)/2]
}
// Never apply the target's display shift to a liberated ship. Its departure
// uses the same short blend as the model, including the final release.
export function pilotProject28(a, up=0) {
  const m = stuff.get('alt' + a.echo + '-' + a.code)
  if (!m) return project(a.x,a.y+up,a.z)
  clip.copy(m.position)
  clip.y += up * scaleAt(a.z)
  clip.project(camera)
  return [((clip.x + 1)*w)/2, ((1-clip.y)*h)/2]
}
const threats = incoming(play)
const shields33=[guardShell33(),guardShell33()]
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
  rail40.reset()
  shock.reset()
  for (const f of fx) {
    if (f.ring) {
      world.remove(f.ring)
      f.ring.geometry.dispose()
      f.ring.material.dispose()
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
  if (o.echo !== undefined && (k === 'railBurst40' || k === 'impact' || k === 'explode')) {
    const f = scaleAt(o.z),
      v = adjust(new T.Vector3(o.x * f, o.y * f, -o.z), o.echo)
    o = { ...o, x: v.x / f, y: v.y / f }
  }
  // Persistent ribbons retain lane coordinates. Detached particles start in
  // world space and keep their momentum when the camera enters a new turn.
  if(k==='railBurst40')return rail40.add(o,settings,scaleAt(o.z))
  const laneEvent = o
  if (curved33 && Number.isFinite(o.x) && Number.isFinite(o.y) && Number.isFinite(o.z)) {
    const f = scaleAt(o.z), v = bend33(new T.Vector3(o.x*f,o.y*f,-o.z))
    o = { ...o, x:v.x/f, y:v.y/f }
  }
  if (k === 'bomb') {
    shock.launch(o, scaleAt(o.z || 0), stuff, settings)
    // The AoE queues one hit per target before this event. Clear their
    // accumulated camera kick too, keeping a single stable blast origin.
    shaking = kick = 0
    debrisFX.settle()
    return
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
      const [px, py] = project(laneEvent.x || 0, laneEvent.y || 0, laneEvent.z || 0)
      hitX = Math.min(1, Math.max(0, px / w))
      hitY = 1 - Math.min(1, Math.max(0, py / h))
      kick = strength
    }
    shaking = Math.max(shaking, strength * 0.172)
  }
  if(k==='lance'&&settings.shake&&!settings.calm){
    shaking=Math.max(shaking,.069)
  }
  signatures.launch(k, laneEvent)
  if (k === 'intercept')
    plume.burst(o.hp > 0 ? 'impact' : 'explode', { ...o, critical: true, missile: true }, settings.calm ? 0 : settings.quality)
  if (k === 'impact' && o.big && !settings.calm) armourHits.impact(o, scaleAt(o.z))
  if (k === 'impact' && o.ion) plume.burst(k, o, settings.calm ? 0 : settings.quality)
  if (!o.ion) debrisFX.add(k, o, settings)
  if (k === 'explode') wreck.add(o, settings)
  if (!o.ion && ['impact', 'explode', 'perfect', 'pickup', 'force', 'phase', 'dash', 'pass'].includes(k))
    plume.burst(k, o.z === undefined ? { ...o, z: 0 } : o, settings.calm ? 0 : settings.quality)
  if (k === 'hurt' || k === 'roll' || k === 'force' || k === 'phase' || k === 'explode')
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
    k === 'force' ||
    k === 'phase' ||
    k === 'lance' ||
    k === 'pickup'
  ) {
    let power = o.big
        ? 3
        : o.mini
          ? 1.85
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
            ? (o.repaired ? 0x74f4ff : 0xffc452)
            : k === 'phase'
              ? 0xd28bff
              : colours[o.type]
    let light = flare(col, 1)
    light.position.copy(pos)
    world.add(light)
    // Explosion fronts and incandescent shrapnel belong to debrisFX.
    let ring
    if (k !== 'explode') {
      ring = new T.Mesh(
        new T.RingGeometry(0.95, 1, 48),
        new T.MeshBasicMaterial({
          color: col, blending: T.AdditiveBlending, transparent: true, depthWrite: false,
        }),
      )
      ring.position.copy(pos)
      world.add(ring)
    }
    fx.push({ light, ring, power, t: 0, f, k, purge: k === 'force' ? o.radius : 0 })
  }
}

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
  world.fog.color.set([0x263951, 0x372052, 0x522115, 0x8c775d, 0x241945][stage])
  back.color.set([0x69caff, 0xc464ff, 0xff5826, 0xffd069, 0x468eff][stage])
  field.clear()
  gates = []
  terrain = []
  const choir = sector === 3 && ASSETS.spire26
  if (choir) field.add(spires26())
  const crystal = sector === 1 && ASSETS.strata30
  if (crystal) field.add(strata30())
  const land = choir || crystal ? null : model('land' + sector, () => landscape(sector))
  for (let i = 0; land && i < 5; i++) {
    const m = land.clone()
    terrain.push(m)
    field.add(m)
  }
  let base = model('gate' + sector, () => collar431(sector))
  for (let i = 0; i < 4; i++) {
    let gate = base.clone()
    gates.push(gate)
    field.add(gate)
  }
}

const guides=guides431(world)
const separators=kilns(field)
const runway=track(world,i=>model('pursuit'+i,()=>drone(i?0:2,i)),flare)
// The hangar and flight pass share the HDR output, sun and shadow settings.
// Use cached models only. No reparenting or rendering into temporal history.
const launch431 = launchQueue431(node => pass.prepare42(node,camera,world,quality))
renderer.domElement.addEventListener('webglcontextrestored', () => launch431.invalidate())
function flightMaterials431(stage,code,q) {
  const jobs = [
    () => field.children[0], // first terrain tile, quartz bank or spires
    () => runway.panels431,
    () => rocks, () => stars, () => lines,
  ]
  if (stage===1) jobs.push(()=>guides.root,()=>visitors40.get(code))
  if (stage===2) {
    jobs.unshift(() => floor)
    if (q===2) jobs.unshift(separators.prime431)
  }
  if (stage===0 || stage>=3) jobs.push(() => gates[0])
  if (stage===0 || stage===3) jobs.push(() => {
    const escort=stage===3 && ASSETS.ark26
    const id=escort?'transport':'ark'
    if(!blueprints.has(id)) blueprints.set(id,escort?freighter():carrier())
    return blueprints.get(id)
  })
  if (stage<=1) jobs.push(() => deck)
  if (Math.floor(code/3)===1) jobs.push(() => shield)
  return jobs
}
let route=course(null)
function scenery(t, travel, menu, rolling, capital, calm, beams, opening = 0, clearance = 0, limb44 = 0) {
  travel+=route.distance
  runway.draw(route,travel,sector,t,quality,limb44)
  deck.visible = !route.active && !menu && (sector === 0 || sector === 1) && !capital

  separators(route,travel,t,sector===2 && !menu && quality===2 && !capital,calm,opening)
  floor.visible = !menu && sector === 2
  floor.material.uniforms.travel.value = travel
  floor.material.uniforms.time.value = t
  floor.material.uniforms.full.value = quality === 2
  field.visible = !menu
  if (!menu && sector === 1 && ASSETS.strata30) directStrata30(route,travel,t,quality,capital,calm,beams,Math.max(opening,clearance*1.75))
  if (!menu && sector === 3 && ASSETS.spire26) directSpires26(route,travel,t,quality,capital,calm,opening,clearance)
  for (let [i, m] of terrain.entries()) {
    m.visible = !(capital && (sector === 0 || sector === 3) && i % 2 === 1)
    const apron = capital ? (sector === 2 ? 2.28 : 1.68) : 1 + (sector===4 ? 1.74 : .86)*opening
    m.scale.set(apron, capital ? 1.38 : sector===4 ? apron : 1, 1)
    m.position.z = 42 - ((i * 60 + 64 - (travel % 300) + 300) % 300)
    arc(m,route,m.position.z)
    m.rotation.z += sector === 4 ? t * 0.12 : sector === 1 ? Math.sin(i + t * 0.15) * 0.24 : 0
    if (sector===4) {
      const spread = clearance * T.MathUtils.smoothstep(m.position.z,-148,-58)*76
      for(const bank of m.children) {
        const [x,y]=bank.userData.rail431
        bank.position.set(x*spread,y*spread,0)
      }
    }
  }
  for (let [i, m] of gates.entries()) {
    m.scale.setScalar(capital ? 2.05 : 1 + .84*opening)
    m.position.z = 24 - ((i * 84 + 64 - (travel % 336) + 336) % 336)
    arc(m,route,m.position.z)
    m.rotation.z += t * (i % 2 ? 0.07 : -0.05) + i * 0.22
    m.rotation.y += 0.09 * Math.sin(i + t * 0.18)
    if (sector===0 || sector===3 || sector===4) {
      // Start opening well ahead of the pan. Keep the four rigid pieces
      // in flight, including during a skip, without changing their scale.
      const slide=clearance*T.MathUtils.smoothstep(m.position.z,-124,-43)*54
      for (let n=0;n<4;n++) {
        const a=(n+.5)*Math.PI/2-Math.PI/[32,12,16,8,24][sector]
        m.children[n].position.set(slide*Math.cos(a),slide*Math.sin(a),0)
      }
    }
    m.visible =
      !menu && ((sector === 0 && !capital) || (sector === 3 && i % 2 === 0) || (sector === 4 && i === 0))
  }
  for (let [i, [x, y, d, size]] of debris.entries()) {
    dummy.position.set(x,y,(menu ? -55 : 17) - ((d - (travel % 310) + 310) % 310))
    if(!menu && sector===0) clearLane45(dummy.position,size)
    bend33(dummy.position)
    if (capital) {
      dummy.position.x *= 1.65
      dummy.position.y *= 1.52
    }
    if (clearance) {
      const p=dummy.position
      const sweep=clearance*T.MathUtils.smoothstep(p.z,-138,-44)*T.MathUtils.smoothstep(p.y,-13,-4)
      p.x+=Math.sign(p.x||1)*sweep*Math.max(0,64-.5*Math.abs(p.x))
    }
    dummy.rotation.set(i + t * 0.09, i * 5, t * 0.12 + i)
    dummy.scale.setScalar(menu ? size * 0.65 : sector === 0 || sector === 2 ? size : size * 0.39)
    dummy.updateMatrix()
    rocks.setMatrixAt(i, dummy.matrix)
  }
  rocks.count = quality === 0 ? 72 : 130
  rocks.instanceMatrix.needsUpdate = true
  stars.position.z = (travel * 0.28) % 65
  const streakPoint = dummy.position
  for (let i = 0; i < 160; i++) {
    let a = i * 17.17,
      r = 6 + (i % 32),
      j = i * 6,
      z = 9 - ((i * 19.63 - (travel % 130) + 130) % 130)
    sv[j] = sv[j + 3] = r * Math.cos(a)
    sv[j + 1] = sv[j + 4] = r * Math.sin(a)
    sv[j + 2] = z
    sv[j + 5] = z - (rolling ? 12 : menu ? 0.35 : 1.36+route.sprint*6.5)
    if (curved33) for (let k=j;k<=j+3;k+=3)
      bend33(streakPoint.fromArray(sv,k)).toArray(sv,k)
  }
  streaks.attributes.position.needsUpdate = true
}
let pendingVisitor41 = false
function prepareVisitor41(code) {
  if (visitors40.ready() || pendingVisitor41 || !Number.isInteger(code)) return
  pendingVisitor41 = true
  const warm = () => {
    pendingVisitor41 = false
    if (sector !== 4 || !quality) return
    visitors40.prime(renderer, camera, world, timelineCode(code, 4))
  }
  if (window.requestIdleCallback) window.requestIdleCallback(warm, {timeout: 1200})
  else setTimeout(warm, 120)
}
let movieRenderer
export function cinema(cut, store) {
  movieRenderer ??= projection(renderer, pass, world.environment, ship, flare, skies)
  movieRenderer(cut, store)
  quality = -1
}
import {clearLane45,install45,position45,thrust45} from './carrier45.js'
import {hangarDirector} from './hangar45.js'
const frameHangar45=hangarDirector()
let pose
export function render({ state, view45=state, game, code, t, dt, settings, stage, previous = null, fraction = 1 }) {
  pose = null
  const menu = !game
  if (state!=='menu' && bay) launch431.reset()
  route=course(game,settings.calm)
  setRoute33(route)
  guides(game,route,settings.calm)
  const jump=transit36(game)
  jumpPass(jump,route,settings.calm,settings.quality,game)
  const capital = game?.boss && !game.beyond && game.phase !== 'rift'
  edgeLight.color.set(0xb9dbff)
  edgeLight.position.set(-7,2,1.25)
  edgeLight.intensity = capital ? 1.45 : 0
  sun.intensity = menu ? 1.87 : capital ? 2.94 : 2.15
  let q = settings.quality
  if (q) camera.layers.enable(1)
  else camera.layers.disable(1)
  world.environmentIntensity = menu ? 0.48 : capital ? 0.56 : 0.37
  wreck.draw(dt, menu || game?.orbit || game?.phase === 'rift' || settings.calm || !q)
  const clocks36=air(game, settings, t)
  if (menu || game?.orbit) {
    rosette(camera, null)
    signatures.draw(game, t, dt, settings)
  }
  shock.tick(dt, settings, menu || game?.orbit || game?.phase === 'rift')
  armourHits.tick(dt, menu || settings.calm || game?.phase !== 'run' || game?.entry || game?.shift25)
  rail40.tick(dt, menu || game?.orbit || game?.entry)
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
  if (menu !== bay || sector !== stage) backplate.select(menu ? 'bay' : stage)
  if (menu !== bay) {
    bay = menu
    rocks.visible = lines.visible = stars.visible = !menu
    ambient.intensity = menu ? 0.66 : 1.22
    sun.intensity = menu ? 1.87 : 2.13
    sun.position.set(menu ? -4 : 5, 8, menu ? -4 : 3)
    back.position.set(menu ? 6 : -5, 2, menu ? 2 : -7)
  }
  if (sector !== stage) setStage(stage)
  primeInsert42(game,stage)
  const live43=!menu && game?.witness41>0 && continuous43(stage) && !(game.album && (stage===1 || stage===4))
  if(!live43)witnessView41?.hide()
  if(!menu && game?.witness41>0&&!live43){
    witnessView41??=witnessRenderer(pass,world.environment,flare)
    sky.style.transform='scale(1.08)'
    witnessView41(game,settings,camera.aspect)
    return
  }
  // The first visible ghost comes on cycle 4 (24.51 s), not cycle 0.
  // Keep the first gameplay frame free even if the intro was skipped.
  if (stage === 4 && quality && !settings.calm && !game?.opts?.mode &&
      !game?.opts?.practice && (menu || game.timer > .55))
    prepareVisitor41(game?.team?.[0]?.code ?? code)
  tails.reset()
  hangar.visible = menu
  play.visible = !menu
  if (menu) threats.draw([], 0, q, true)
  const lead = game?.team.find((p) => p.hp > 0) || game?.team[0],
    roll = !menu && lead?.roll > 0
  if (corona) corona.zone.visible = false
  const gate=shutterPass(menu||jump.active?null:game,route,settings,edgeLight)
  const moving = !menu && route.active && !settings.calm && q>0
  const eclipse = moving && gate ? gate.glow * Math.exp(-(((gate.age-8.06)/.52)**2)) : 0
  if(!menu){
    // Let the practical rim take over briefly in the shadow of the docking arm.
    const yaw=moving ? route.yaw : 0
    sun.position.set(5-5.1*yaw,8,3+3.25*yaw)
    back.position.set(-5-4.3*yaw,2,-7+2*yaw)
    sun.intensity *= 1-.61*eclipse
    ambient.intensity=1.22-.23*eclipse
    world.environmentRotation.y=-yaw*.68
    world.environmentIntensity+=.22*eclipse
  }else{
    world.environmentRotation.y=0
  }
  if (game?.orbit) {
    runway.draw(route)
    corona ??= makeCorona(world, ship, drone, arch, flare, carrier, rocks.geometry, skies[1])
    deck.visible = false
    beyond.mesh.visible = false
    field.visible = play.visible = rocks.visible = stars.visible = lines.visible = floor.visible = false
    world.fog.density = 0.0028
    back.color.set(0xffc480)
    back.intensity = 3.46
    debrisFX.draw(dt, camera, true)
    sun.color.set(0xfff1dc)
    ambient.color.set(0xedfaff)
    ambient.groundColor.set(0x4f6896)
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
  const offset431 = menu ? Infinity : game.timer - (game.delay431 || at41[stage])
  const clearance431 = live43 ? 1 : !menu && continuous43(stage) && game.opts?.cinema && !game.opts.practice &&
    !game.opts.mode && !game.opts.training && !game.opts.range && !game.lesson && !game.orbit &&
    !(game.drill>=0) && game.spawnTime===360 && !game.boss
    ? T.MathUtils.smoothstep(game.timer-at41[stage],-5.1,-.7)*(1-T.MathUtils.smoothstep(offset431,.65,4.6)) : 0
  // The dead ring never sets jump.active. Slide the background arches
  // and the cathedral spires apart before the debris reaches their depth.
  const debrisPass44 = !menu && stage===3 && game.spawnTime===360 && campaign37(game)
    ? T.MathUtils.smoothstep(game.timer,53,58)*(1-T.MathUtils.smoothstep(game.timer,64.65,69)) : 0
  // Clear rotating rails before a foreground planet crosses the flight line.
  const orbit44 = menu || !quality || settings.calm ? null : epoch40(game)
  const limb44 = orbit44 && (stage===2 || (stage!==3 && orbit44.leg===1)) ? orbit44.fade : 0
  // Let the fourth chapter's toroid and its returning fragments read
  // through the arch instead of crawling behind a near pillar.
  const clearRing45 = !menu && stage===3 && game.phase==='run' && !game.boss &&
    game.spawnTime===360 && !settings.calm && q && campaign37(game)
    ? T.MathUtils.smoothstep(game.timer,143,149)*(1-T.MathUtils.smoothstep(game.timer,158.4,163)) : 0
  const room44 = Math.max(debrisPass44, jump.gate, limb44)
  scenery(t, menu ? t * 2.5 : game.travel, menu, roll || lead?.dash > 0.85, capital, settings.calm,game?.beams,Math.max(room44*1.42,orbit44?.fade || 0),Math.max(clearance431,room44,clearRing45),limb44)
  if (menu) {
    resetRig()
    if (lastCode !== code) {
      if(hero)for(const part of hero.children)if(part.name==='exhaust'||part.name==='gyro31')part.material.dispose()
      hangar.clear()
      yawOffset = pitchOffset = 0
      hero = ship(code)
      nozzleDrive26 = fitNozzles26(hero,code)
      lastCode = code
      hangar.add(hero)
    }
    const narrow = camera.aspect < 1.06
    frameHangar45(view45,dt,t,settings.calm,camera,hero,sun,edgeLight,world,sky)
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
    burn(hero,null,t,dt,settings.calm)
    nozzleDrive26(t,settings.calm,settings.quality)
    pulse31(hero,code,null,t,settings)
    hero.scale.setScalar(narrow ? 0.66 * camera.aspect : Math.min(1.08, 0.542 * camera.aspect))

  } else {
    const [x, y] = chase(
      camera,
      game,
      dt,
      settings.calm ? { ...settings, shake: false } : settings,
      settings.calm ? 0 : shaking,
      route,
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
    if(route.active&&stage!==4){
      const scale=1.16+Math.abs(route.bank)*1.3+Math.abs(route.rise)*.4
      sky.style.transform='scale('+scale+') translate('+(-x*.94-scenePose.slide*1.8+route.yaw*13)+'%,'+(y+scenePose.tilt*.6-route.rise*20)+'%) rotate('+(-route.bank*.61)+'rad)'
    }
    if ((game.entry || game.shift25) && game.boss) {
      const from = camera.position.clone(), rot = camera.quaternion.clone(), fov = camera.fov
      const k = game.entry
        ? Math.min(game.entry / 1.18, (introLength - game.entry) / 0.4)
        : Math.min(game.shift25, 2.8 - game.shift25) / 0.52
      if (game.entry) flyby(camera, game, settings.calm)
      else shiftCamera(camera, game, settings.calm)
      const back = 1 - T.MathUtils.smoothstep(k, 0, 1)
      camera.position.lerp(from, back)
      // A straight dolly intersects the chase ship on low-altitude approaches.
      // Carry the camera over the dorsal fin with zero vertical velocity at both ends.
      const lift = 4 * back * (1 - back)
      camera.position.y += lift * (game.entry ? 6.4 : 3.6) * (settings.calm ? 0.58 : 1)
      camera.quaternion.slerp(rot, back)
      camera.fov += (fov - camera.fov) * back
    }
    if ((game.merging || game.boss?.guard && game.beyond) && dt>0)
      prepareEcho28(game.team[0].code)
    rosette(camera, game)
    signatures.draw(game, t, dt, settings)
    active.clear()
    reflection431(game,entity,visitors40,settings.calm)
    refractions.begin(game,settings,entity,visitors40.get,visitors40.opacity,flare)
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
    if(stage===0 && !game.boss && !live43 && !game.entry && !game.beyond && game.phase==='run'){
      const ark=entity('carrier45',()=>install45(model('ark',carrier),flare))
      ark.visible=position45(ark,game.timer)
      if(ark.visible) thrust45(ark,game.timer,settings.calm)
    }
    if (jump.inside<.5 && stage === 3 && !game.boss) {
      const escort = stage === 3 && ASSETS.ark26
      const ark = entity(escort ? 'tender26' : 'carrier', () => escort ? model('transport', freighter) : model('ark', carrier))
      if (escort) ark.scale.setScalar(4.2)
      const s = stage === 3 ? -1 : 1
      ark.position.set(
        s * (34 + Math.sin(game.timer * 0.2) * 3),
        12 + Math.sin(game.timer * 0.23) * 3,
        55 - ((game.travel * (escort ? .21 : .32) + 185) % 315),
      )
      ark.rotation.set(0.15, -0.06 * s, 0.17 * s)
    }
    if (!game.boss && !game.opts.mode && !game.opts.range && !game.lesson && !game.orbit) {
      const age = game.timer - omenTime(game)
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
      const m = entity('convoy', () => {
        const ship = model('transport', freighter)
        if (ship.name === 'Ark26') ship.add(engine26())
        return ship
      })
      const drive = m.getObjectByName('convoyDrive')
      if (drive) {
        drive.visible = q > 0
        drive.material.uniforms.state26.value.set(settings.calm ? 0 : game.timer, 1 - c.hp / c.max, settings.calm ? 0 : c.flash * 2.4)
      }
      bend33(m.position.set(c.x * f, c.y * f, -c.z))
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
      const broken = b.fractal ? entity('axisMundi',monster) :
        entity('break' + b.id, () => fragments(b, old(b.kind - 4)))
      if (b.fractal) {
        const f=scaleAt(b.z)
        bend33(broken.position.set(b.x*f,b.y*f,-b.z))
        broken.scale.setScalar(f*1.08)
        centreHeart(broken, camera, 2)
        awaken(broken,game,b,game.timer-game.anchorTime+age,settings)
      } else {
        broken.rotation.set(0.16 * Math.sin(b.t), 0.14 * Math.sin(b.t * 2), steadyRoll(b))
        disassemble(b, broken, age)
      }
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
      if (game.entry > 1.05 || (game.shift25 > 0.38 && game.shift25 < 2.42)) continue
      if (p.hp <= 0) continue
      const shipAt = (key, dx, sc) => {
        let m = entity(key, () => ghostShip(p.code))
        const f = scaleAt(p.z)
        m.position.set(
          (p.x + dx) * f,
          p.y * f,
          -p.z - (game.phase === 'exit' ? Math.pow(2.2 - game.outro, 3) * 5 : 0),
        )
        bend33(m.position)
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
        faceRoute35(m,
          -p.vx*.037 + (p.roll ? (p.dir*tau*p.roll)/.41 : 0))
        for (let o of m.children) {
          if (o.name === 'port')
            o.scale.setScalar(
              settings.calm
                ? 0.05
                : Math.min(1.6, 0.095 + Math.max(0, p.fire - (p.odT > 0 ? 0.05 : 0.095)) * 12),
            )
          if (o.name === 'bleed')
            o.scale.setScalar(Math.max(0,1-1.6*p.hp/p.max)*(settings.calm ? 1.3 : 2+0.6*Math.sin(t*21+o.position.x*5)))
          if (o.name === 'foil') {
            if (m.name === 'Vector18') {
              const pitch = T.MathUtils.clamp(p.vy*0.024,-0.24,0.24)
              const bank = T.MathUtils.clamp(o.position.x*p.vx*0.014,-0.23,0.23)
              const goal = (pitch+bank)* (settings.calm ? 0.5 : 1) + (p.dash>0.82 ? -0.24 : 0)
              o.rotation.x = T.MathUtils.damp(o.rotation.x,goal,15,dt)
            } else o.rotation.x = 0.11 + Math.min(0.46, Math.abs(p.vy) * 0.028) + o.position.x * p.vx * 0.013
          }
        }
        burn(m,p,t,dt,settings.calm)
        animateShip(m, p, t, settings)
        setOpacity(m, p.cloak > 0 ? 0.35 : 1)
        if (dx === 0) energize(m, p, t, dt, settings)
        if (dx === 0) {
          const cue31 = glowAlert29(m, p, game, settings.calm)
          pulse31(m,p.code,p,t,settings,cue31)
          riposte31(m, p, game, settings)
        }
        if (game.phase === 'rift') m.rotation.z += Math.PI * 2 * Math.min(1, game.warp / 3.25)
        if (dx === 0 && game.phase !== 'rift') {
          m.updateMatrix()
          for (let j = 0; j < 2; j++) tails.follow(p.slot * 2 + j, p, m, game, camera, dt)
        }
        // Invulnerability is already indicated by the shell. Maintain the
        // airframe silhouette and nozzle anchors through the entire burst.
      }
      shipAt('player' + p.slot + '-' + p.code, 0, game.team.length > 1 ? 0.68 : 0.88)
      if (game.phase === 'rift') continue
      const count = wingCount(p)
      for (let j = 0; j < count; j++)
        shipAt('copy' + p.slot + '-' + p.code + '-' + j, wingOffset(j), p.type === 2 ? 0.38 : 0.26)
      const forceUp = p.type === 1 && p.force !== 'broken' && p.shield > 0
      const protected33=perfectGuard33(p)
      if (forceUp && !protected33) {
        const s = entity('shield' + p.slot, () => shield.clone())
        s.material=shield.material
        bend33(s.position.set(p.x * scaleAt(p.z), p.y * scaleAt(p.z), -p.z))
        s.scale.setScalar(0.76 + 0.22 * Math.min(1, p.shield / forceShieldMax(p)))
        s.rotation.y = t * 1.6
      }
      if (protected33) {
        const mat=shields33[p.slot]
        tuneGuard33(mat,p,settings.calm)
        const shell=entity('shield'+p.slot,()=>shield.clone())
        shell.material=mat
        bend33(shell.position.set(p.x*scaleAt(p.z),p.y*scaleAt(p.z),-p.z))
        shell.rotation.set(0,0,0)
        shell.scale.setScalar(game.team.length>1?.85:1)
      } else if (!forceUp && (p.roll > 0 || (p.grace > 0 && !p.cloak && game.timer > 2.1))) {
        const s = entity('shield' + p.slot, () => shield.clone())
        s.material=shield.material
        s.scale.setScalar(1)
        bend33(s.position.set(p.x * scaleAt(p.z), p.y * scaleAt(p.z), -p.z))
        s.rotation.y = t * 1.6
      }
      for (const c of p.clones || []) {
        const m = entity('clone' + p.slot + '-' + c.id, () => ghostShip(p.code))
        const f = scaleAt(c.z)
        bend33(m.position.set(c.x * f, c.y * f, -c.z))
        attitude33(m,c.z,c.x*.023,c.y*.023,.04*Math.sin(t*2+c.id))
        const enter = settings.calm ? 1 : T.MathUtils.smoothstep(c.age,0,.22)
        const fade = Math.min(1,Math.max(0,(c.life-c.age)*4.5),c.od ? p.odT*4.5 : 1)
        const width = settings.calm ? 1 : (.18+.82*enter)*(.35+.65*fade)
        m.scale.set(f*.52*width, f*.52, f*.52*(1+.4*(1-enter)))
        burn(m,p,t,dt,settings.calm)
        setOpacity(m, (c.od ? 0.84 : 0.72)*fade*(.32+.68*enter))
        const aura = entity('cloneAura' + p.slot + '-' + c.id, () => flare(c.od ? 0xffd36b : 0x8ff4ff, 1))
        aura.position.copy(m.position)
        aura.scale.setScalar((1.7 + (settings.calm ? 0 : (1-enter)*1.8 + 1.35*(1-fade))) * f * fade)
      }
    }
    seals(game,camera,entity,settings.calm)
    for (const ally of game.allies || []) {
      const m = entity('alt' + ally.echo + '-' + ally.code, () => ship(ally.code)),
        f = scaleAt(ally.z)
      m.position.set(ally.x * f, ally.y * f, -ally.z)
      if (ally.origin28 && ally.age < .54) {
        releaseOrigin(delta,ally,camera)
        m.position.lerp(delta, 1-T.MathUtils.smoothstep(ally.age,0,.54))
      }
      m.rotation.set(
        Math.atan((ally.barrelY || 0) * f + .023 * ally.y),
        -Math.atan((ally.barrelX || 0) * f + .023 * ally.x),
        (ally.bank || 0) + (settings.calm ? 0 : Math.PI * 2 * Math.max(0, 1 - ally.age)),
      )
      m.scale.setScalar(f * (0.49 + 0.1 * Math.min(1, ally.age)))
      burn(m,ally,t+.17*ally.echo,dt,settings.calm)
      const trail = entity('trail' + ally.echo, () => flare(0x73fff4, 1))
      trail.position.copy(m.position)
      trail.scale.setScalar(0.94 + Math.max(0, 1 - ally.age) * 7)
      if (ally.link28 > 0) {
        const charge = entity('charge28'+ally.echo, () =>
          flare([0xff714d,0xc38aff,0xffbb48,0xfeffb9,0x5defff][ally.echo],1))
        charge.position.copy(m.position)
        charge.position.z -= f*.76
        charge.scale.setScalar(ally.link28*f*(settings.calm?1.15:2.4))
      }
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
        const g = model(a.arrayGun ? 'cannon17' : a.typeId === undefined ? 'a' + a.kind : 'unit' + a.kind + '-' + a.typeId, () =>
          a.arrayGun ? emitter17() : a.node ? relay() : a.big ? flagship(a.kind - 4) : drone(a.kind, a.typeId),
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
      bend33(m.position.set(a.x * f, a.y * f, -a.z))
      m.scale.setScalar(
        f * (a.mini ? miniScale[a.miniType - 9] * (a.miniScale ?? 1) : a.big ? (a.fractal ? 1.08 : sizes[a.kind - 4]) : a.kind === 2 ? 1.21 : 0.83),
      )
      m.rotation.set(
        a.big ? 0.084 * Math.sin(a.t * 0.78) : 0.15,
        a.flank
          ? Math.PI * (1 - Math.min(1, a.t / 1.47)) * a.flank
          : a.big
            ? 0.14 * Math.sin(a.t * 0.57)
            : 0.14 * Math.sin(a.t * 2),
        a.arrayGun ? a.side * (settings.calm ? 0 : 0.14*Math.sin(a.t*1.7)) : a.node ? a.t * 1.3 : a.big ? steadyRoll(a) : (a.bank ?? Math.sin(a.t * 2 + a.seed) * 0.52),
      )
      poseFleet(m,a,game.stage,settings.calm,q)
      if (!a.big && route.active) {
        const drift = a.vz < -3 ? f / a.vz * (settings.calm ? .22 : .65) : 0
        orient33(m, a.z, a.x*.023 + T.MathUtils.clamp((a.vx||0)*drift,-.28,.28),
          a.y*.023 + T.MathUtils.clamp((a.vy||0)*drift,-.22,.22))
      }
      if (stage===4) refractions.raider(a,m)
      if (a.big) {
        if (a.fractal) {
          centreHeart(m, camera, a.crystal ? 1.5 : 1.7)
          awaken(m, game, a, game.timer - game.anchorTime, settings)
          continue
        }
        if (a.rage && !game.shift25 && !game.entry && game.phase==='run')
          herald(entity('herald29',()=>rageRig),m,a,game.stage,settings.calm)
        pose = [a.x, mechanize(m, a, game, settings, flare, dt)]
        if (a.kind === 8) {
          const engine = m.children.at(-2),
            u = engine.getObjectByName('reactor').material.uniforms
          const clock = a.t + (game.entry ? introLength - game.entry : introLength)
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
        m.quaternion.copy(camera.quaternion)
        m.rotateZ(a.t * (a.echo % 2 ? -0.38 : 0.29) * (settings.calm ? .13 : 1))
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
        if (a.arrayGun) {
          const beam = game.beams.find(o => o.source === a.id && o.type === 5)
          const light = m.children.at(-1)
          light.material = arrayLights[beam ? 2 : a.hp < a.max * 0.33 ? 1 : 0]
          if (beam && !settings.calm)
            m.rotation.z += a.side * (1 - Math.max(0,beam.t)/beam.total) ** 2 * Math.PI
        }
        if (a.arrayGun && !settings.calm) {
          const pulse = entity('feed'+a.id, () => flare(0x9affff,1))
          const phase = (a.t*1.25)%1
          pulse.position.copy(m.position).addScaledVector(delta, 1-phase)
          pulse.scale.setScalar(1.65*Math.sin(phase*Math.PI))
        }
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
    threats.draw(game.shots, game.timer, q, settings.calm)
    for (let a of game.drops) {
      let m = entity(a, () => {
        return model('supply-' + a.kind, () => collectible(a.kind, flare))
      })
      const f = scaleAt(a.z)
      bend33(m.position.set(a.x * f, a.y * f, -a.z))
      m.scale.setScalar(f)
      spin(m, a, settings.calm ? 0 : t, camera)
    }
    for (let b of game.beams) {
      const hue = b.type === 5 && b.minor ? 1 + ((game.stage + (b.source || 0)) % 4) : 0
      const m = entity(b, () => model('hazard' + b.type + '-' + hue, () => obstacle(b.type, rocks.geometry, flare, hue)))
      moveObstacle(b, m, settings.calm)
    }
    for (let [key, m] of stuff)
      if (!active.has(key)) {
        play.remove(m)
        if (key?.big) m.traverse(o => { if (o.isInstancedMesh) o.dispose() })
        if (key === 'convoy') m.getObjectByName('convoyDrive')?.material.dispose()
        if(m.userData.ownedJets28)
          for(const child of m.children) if(child.name==='exhaust') child.material.dispose()
        if(m.userData.privateMaterials)m.traverse(o=>{
          if(o.material) for(const mat of [o.material].flat())mat.dispose()
        })
        if (key?.axis !== undefined)
          m.traverse((o) => {
            o.geometry?.dispose()
            o.material?.dispose()
          })
        stuff.delete(key)
      }
  }
  if ((game?.entry > 1.05 || (game?.shift25 > 0.38 && game.shift25 < 2.42) || game?.beyond || (game?.phase === 'rift' && game.warp > 0.73)) && !menu) {
    deck.visible = false
    field.visible = floor.visible = rocks.visible = lines.visible = false
  } else if (!menu) rocks.visible = lines.visible = true
  if(jump.active) for(const m of gates) m.visible=false
  if(jump.inside>.5){
    runway.conceal36()
    deck.visible=field.visible=floor.visible=rocks.visible=lines.visible=stars.visible=false
  }
  if (game?.beyond || game?.phase === 'rift') {
    back.color.set(0xff9d64)
    world.environmentIntensity = 0.68
  }
  kick *= Math.exp(-12 * dt)
  shaking *= Math.exp(-13 * dt)
  fx = fx.filter((f) => {
    f.t += dt
    let u = f.t / (f.power > 2 ? 0.92 : 0.46)
    if (menu || u >= 1) {
      world.remove(f.light)
      if (f.ring) {
        world.remove(f.ring)
        f.ring.geometry.dispose()
        f.ring.material.dispose()
      }
      return false
    }
    f.light.scale.setScalar((['force', 'phase'].includes(f.k) ? 4 : 9) * f.f * f.power * (1 - u) ** 2)
    if (f.ring) {
      f.ring.material.opacity = (1 - u) ** 2 * (['force', 'phase'].includes(f.k) ? 0.32 : 1)
      f.ring.scale.setScalar(f.f * (f.purge ? f.purge * (1 - (1 - u) ** 4) : f.power * 4 * Math.sqrt(u)))
    }
    return true
  })
  debrisFX.draw(dt, camera, menu)
  if (!crossingView25 && game?.cross25) crossingView25 = crossing25(world, flare)
  crossingView25?.(camera, menu ? null : game, settings, q)
  let shot43
  if(live43){
    witnessView41??=witnessRenderer(pass,world.environment,flare)
    shot43=witnessView41(game,settings,camera.aspect,world,camera)
    const turn=shot43.swing
    sky.style.transform+=' scale('+(1+.22*turn)+') translateX('+(-shot43.side*turn*7)+'%)'
  }
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const focus = beyond.tick(game, camera, q)
  halo38(game,settings)
  if (!menu) refractions.project(clocks36)
  if (stage === 4 && game && focus) alignSky4(focus)
  const flash = fx.findLast(
    (f) => f.k === 'explode' || ['force', 'phase'].includes(f.k) || f.k === 'lance',
  )
  if (game?.team.some((p) => p.odT > 0) && game.phase === 'run' && !game.slow) {
    back.color.set(0xff9d28)
    back.intensity = 4.5
  } else if (game?.slow > 0 && !menu) {
    back.color.set(0x925aff)
    back.intensity = 5.6
  } else {
    back.color.set([0x69caff, 0xc464ff, 0xff5826, 0xffd069, 0x468eff][stage])
    back.intensity = menu ? 1.45*(1-(sun.userData.shade45||0)) : 2.9
    if (game?.beyond || game?.phase === 'rift') {
      back.color.set(0xff9959)
      back.intensity = 4.8
    }
  }
  const haze = illuminate30(stage,game,route,t,settings.calm,world,sun,ambient,edgeLight,capital,gate)
  bounce39(game,jump,settings,back,world)
  if(jump.active){
    edgeLight.color.set(jump.arrival?0xffbd84:0x8cbaff)
    edgeLight.intensity+=jump.inside*1.1+jump.drive*(settings.calm?.45:4.6)
  }
  if (flash) {
    rimFlash.position.copy(flash.light.position)
    rimFlash.position.z += 3
    rimFlash.color.copy(flash.light.material.color)
    rimFlash.intensity = 125 * flash.power * Math.exp(-9 * flash.t)
  } else rimFlash.intensity = 0
  if(!flash || flash.k === 'explode')shock.illuminate(rimFlash)
  if(shot43){
    rimFlash.position.copy(shot43.position)
    rimFlash.position.z+=5
    rimFlash.color.setHex(0xff8d33)
    rimFlash.intensity=shot43.impact*1500
  }
  pass.draw(
    world,
    camera,
    q,
    menu || settings.calm ? 0 : Math.max(jump.drive,...game.team.map((p) => (p.dash > 0.85 || p.perfect ? 1 : 0))),
    !!(game?.entry || game?.shift25 || game?.cross25) || game?.phase === 'rift',
    settings.calm,
    {
      time: t,
      kick: menu || !settings.shake ? 0 : kick,
      x: hitX,
      y: hitY,
      tint: haze,
      rack: reveal30(game,settings.calm),
      focusGame:game,
      shadowAim: menu ? hero.position : shot43?.aim,
      tracking:menu?0:tracking43(game),
      sun,
      capital: !!capital,
      bay: menu,
      side: gate?.side,
      eclipse,
      cut: menu ? 'bay' : stage + game.phase + !!game.entry + !!game.shift25 + (game.cross25 > 0.48 && game.cross25 < 4.02),
    },
  )
  if (menu && state==='menu' && !document.hidden && !renderer.getContext().isContextLost())
    launch431.tick(stage+'-'+code+'-'+q,dt,()=>flightMaterials431(stage,code,q))
}
// QA reads the actual draw buffers after a frame. No scene references escape.
export function formation33(game) {
  const sample = (key) => {
    const mesh = stuff.get(key)
    if (!mesh) return null
    return { pos: mesh.position.toArray(), nose: new T.Vector3(0,0,-1).applyQuaternion(mesh.quaternion).toArray() }
  }
  return {
    pilots: game.team.map(p => sample('player'+p.slot+'-'+p.code)),
    enemy: sample(game.actors[0]), drop: sample(game.drops[0]),
    incoming: threats.firstHead(), bolt: signatures.firstTip(), missile: signatures.firstMissile(),
  }
}
export function diagnostics() {
  return {
    launch431:launch431.info(),
    lens43:[...camera.quaternion.toArray(),camera.fov],
    horizonWidth: beyond.mesh.material.uniforms.cosmos.value.image?.naturalWidth || 0,
    pose,
    route:{...route,...runway.info()},
    blast: shock.info(),
    incoming: threats.count(),
    recoil: { shaking, kick },
    refractions:refractions.info(),
    alignment: registration(camera, w, h),
    nodes: ringError(camera, w, h),
    jaws28: stuff.get("escapement")?.count ?? 0,
    ...pass.info(),
    geometries: renderer.info.memory.geometries,
  }
}
