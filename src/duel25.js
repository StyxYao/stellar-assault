import {reveal30} from './lens30.js'
import * as T from 'three'
import { sizes } from './capitals.js'
import { scaleAt } from './sim.js'
import { introLength } from './ops.js'

const { sin, cos, PI } = Math
const ease = (x) => T.MathUtils.smoothstep(x, 0, 1)
const wide = [24, 18, 19.5, 19, 22]
// Dolly in local hull units. Aim offset leaves the left third free for the title.
function frame(cam, g, radius, yaw, pitch, roll, height, offset, fov) {
  const b = g.boss,
    f = scaleAt(b.z),
    unit = f * sizes[g.stage]
  const x = b.x * f,
    y = b.y * f
  const fit = Math.max(1, 1.48 / cam.aspect)
  const d = radius * unit * Math.min(1.8, fit ** 0.72)
  cam.fov = Math.min(96, (360 / PI) * Math.atan((Math.tan((fov * PI) / 360) * fit * radius * unit) / d))
  cam.position.set(x + sin(yaw) * cos(pitch) * d, y + sin(pitch) * d, -b.z + cos(yaw) * cos(pitch) * d)
  cam.lookAt(x - (cam.aspect > 1.45 ? offset * unit : 0), y + height * unit, -b.z)
  cam.rotateZ(roll)
}

export function entryCamera(camera, game, calm = false) {
  const s = game.stage
  if (calm) return frame(camera, game, wide[s], 0, 0, 0, 0, 0.8, 49)
  // Low gantry rise, pursuit dive, underjaw pass, ascending wing fan, spiral rewind.
  const t = introLength - game.entry,
    u = ease(t / 6.65),
    v = ease((4.75 - game.entry) / 2.96)
  const r = T.MathUtils.lerp([14, 11, 14.5, 12, 10][s], wide[s], v)
  const yaw = [1.22 - 1.41 * u, -1.28 + 1.5 * u, 0.89 - 1.05 * u, -0.48 + 0.57 * u, 0.83 * (1 - u)][s]
  const pitch = [
    -0.67 + 0.76 * u,
    0.59 - 0.74 * u,
    0.47 - 0.84 * u + 0.21 * v,
    -0.81 + 0.87 * u,
    0.25 * sin(u * PI),
  ][s]
  const roll = [0.12, -0.39, 0.22, -0.16, 1.32][s] * (1 - u)
  // Lead each unfolding joint, then widen to the established silhouette.
  // A short counter-zoom keeps the hull large while perspective changes.
  const lock=reveal30(game,calm)
  const reverse=[1,-1,1,-1,-1][s]
  frame(camera, game, r*(1-.16*lock), yaw+reverse*.096*lock,
    pitch+[.12,-.062,-.14,.105,.035][s]*lock,roll-.035*lock*reverse,
    [-3, 1, -1.7, -2, 0][s] * (1 - u)+[.57,-.49,-.56,.65,0][s]*lock,
    1.75 * v, 56 - 8 * v+4.9*lock)
}

export function shiftCamera(camera, game, calm = false) {
  const s = game.stage,
    t = 2.8 - game.shift25
  if (calm) return frame(camera, game, wide[s], 0, 0, 0, 0, 0, 49)
  const lock=reveal30(game,calm)
  const focus = ease(t / 1.08) * (1 - ease((t - 1.12) / 1.03)),
    arc = sin((PI * t) / 2.8)
  frame(
    camera,
    game,
    wide[s] * (1 - focus * [0.38,0.32,0.26,0.31,0.33][s]),
    [-0.64, 0.73, -0.42, 0.33, -0.31][s] * arc,
    [0.42, -0.24, -0.32, 0.38, 0.03][s] * focus,
    [0.1, -0.23, 0.16, -0.12, -0.72][s] * arc,
    [1.2, -1.3, -0.9, 1.5, 0][s] * focus,
    0,
    49 + 6 * focus - 3.6*lock,
  )
}

// Keep the extended form after the cinematic. Instant transitions in non-cinematic
// modes use the simulation's enrage ramp instead of snapping the joints.
const shifted = new WeakSet(),
  effects = new WeakMap()
export function stagePose(m, b, g, calm, rage) {
  const entry = g.entry || 0,
    shift = g.shift25 || 0
  if (shift) shifted.add(b)
  const t = shift ? 2.8 - shift : 4.1 - entry
  const power = shift ? ease((t - 0.92) / 0.98) : shifted.has(b) ? 1 : rage
  const flash = entry || shift ? ease((t - 0.52) / 0.76) * (1 - ease((t - 1.42) / 1.15)) : 0
  let fx = effects.get(m)
  if (!fx && flash && !calm) {
    fx = makeFX(m.children[0], g.stage)
    effects.set(m, fx)
  }
  if (fx) {
    fx.visible = !calm && flash > 0
    if (fx.visible) trace(fx, g.stage, t, flash)
  }
  return { t, power, flash: flash * (calm ? 0.24 : 1), fold: entry ? 1 : shift ? 0.55 * ease(t / 0.78) : 0 }
}

const beastPins=[1,-1,1,-1].map((side,i) => i<2
  ? new T.Vector3(1.27*side,.69,-.54)
  : new T.Vector3(1.30*side,-.15,1.05))
export function transformJoint(o, s, j, pose, calm) {
  const { power, fold, t, flash } = pose,
    side = j % 2 ? -1 : 1,
    aux = j >= 2
  const close = fold * (1 - ease((t - 0.52 - (s === 4 ? j * 0.053 : aux ? 0.39 : 0)) / 0.93)) * (calm ? 0.32 : 1)
  const spread = power - close
  switch (s) {
    case 0: // elevator banks separate vertically and the lower locks telescope
      o.position.y += (aux ? -0.76 : 0.63) * spread
      o.position.x += side * (aux ? 0.34 : 0.74) * spread
      o.rotation.y += side * close * 0.53
      break
    case 1: // sweep the stabilizers back, articulate the forward blades
      o.rotation.y += side * (aux ? -0.21 : 0.9) * close
      o.rotation.z += side * (aux ? -0.29 : -0.33) * power
      o.position.z += (aux ? 0.65 : -0.55) * power
      break
    case 2: { // Retain the anatomical joint even when the jaw lunges.
      o.rotation.z += side * (aux ? .20*power + .11*flash - .054*close : .08*spread)
      o.rotation.x += aux ? -.124*flash : .086*power
      const p = beastPins[j]
      o.position.copy(p).applyEuler(o.rotation).negate().add(p)
      break
    }
    case 3: // upper and lower pairs fan apart in sequence
      o.rotation.y += side * 0.93 * close
      o.rotation.z += side * (aux ? -0.12 : 0.38) * spread
      o.position.x += side * (aux ? 0.28 : 0.62) * spread
      break
    case 4: {
      const a = (j * PI) / 6,
        r = (0.46 + 0.32 * side) * power - 1.46 * close
      o.rotation.z += 0.74 * close + 0.107 * side * power
      o.position.x += r * cos(a)
      o.position.y += r * sin(a)
      o.position.z += side * (0.95 * flash + 0.46 * power)
    }
  }
}

// A single instanced draw per active reveal. Use local space so all light
// filaments follow the roll and scale of the actual hull, even during rewind.
const quad = new T.PlaneGeometry(1, 1),
  temp = new T.Object3D()
function makeFX(socket, s) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      tint: { value: new T.Color([0xff5031, 0xc368ff, 0xff8423, 0xffcf59, 0x62eeff][s]) },
      gain: { value: 0 },
    },
    vertexShader: `varying vec2 v;
    void main(){ v=2.*uv-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 tint; uniform float gain; varying vec2 v;
    void main(){
      float d=abs(v.y);
      float core=exp2(-18.*d);
      gl_FragColor=vec4((tint+core*.7)*(core+exp2(-5.*d)),gain*(1.-v.x*v.x));
    }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  mat.forceSinglePass = true
  const fx = new T.InstancedMesh(quad, mat, 192)
  fx.frustumCulled = false
  fx.instanceMatrix.setUsage(T.DynamicDrawUsage)
  socket.add(fx)
  return fx
}
function trace(fx, s, t, flash) {
  fx.material.uniforms.gain.value = flash
  for (let i = 0; i < 192; i++) {
    const k = i % 12,
      u = (Math.floor(i / 12) / 16 + t * 0.78) % 1,
      side = k % 2 ? -1 : 1
    const a = (k * PI) / 6,
      r = 1 + u * 7
    let angle,
      length = 1.42,
      width = 0.19
    if (s === 0) {
      angle = PI / 2
      temp.position.set((3 + u) * cos(a + t + u * 3), u * 17 - 8.5, (3 + u) * sin(a + t + u * 3))
    } else if (s === 1) {
      angle = side * 0.84
      temp.position.set(side * (1 + 0.36 * k + 4 * u), -3.4 + 5 * u + k * 0.22, 4.4 - 4 * u)
    } else if (s === 2) {
      angle = a + u * 0.32 + sin(i * 13) * 0.17
      temp.position.set(r * cos(angle), r * 0.59 * sin(angle) - 0.5, 4.85 + u)
      length = 0.27 + 0.68 * u
      width = 0.34
    } else if (s === 3) {
      angle = side * (-0.8 + k * 0.164 + 0.5 * u)
      temp.position.set(side * (1.2 + r * cos(angle)), side * r * sin(angle) + 0.38, -1 + 2 * u)
      length = 2.2
    } else {
      angle = a + u * 0.94 - t * 0.81
      temp.position.set(r * cos(angle), r * sin(angle), 2 + 0.46 * sin(4 * angle))
      angle += 0.47
      length = k % 3 ? 0.56 : 1.38
    }
    temp.rotation.z = angle
    temp.scale.set(length, width * sin(PI * u), 1)
    temp.updateMatrix()
    fx.setMatrixAt(i, temp.matrix)
  }
  fx.instanceMatrix.needsUpdate = true
}
