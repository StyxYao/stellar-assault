// A second exposure of the actual ship model, projected in world space.
// Only the glints and signal breakup are synthetic. No screen-space overlay,
// frame history, camera changes or second set of collidable actors.
import { ShaderMaterial } from 'three'
import { local43 } from './reprise43.js'
import { ease36 as ease } from './transit36.js'

const cyan = 0x56efff,
  violet = 0xba85ff,
  gold = 0xffc877,
  white = 0xf9ffff
const { sin, cos, exp, PI, floor } = Math

export function echoHull43({ pool, pose, colour, luminous, beam, flare }) {
  const trails = new Map()
  const mat = new ShaderMaterial({
    transparent: true,
    ...luminous,
    depthWrite: false,
    uniforms: { clock: { value: 0 }, split: { value: 0 } },
    vertexShader: `
      varying vec3 ink;
      varying float facing,band;
      uniform float clock,split;
      void main(){
        vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
        vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
        facing=1.-abs(dot(n,normalize(-eye.xyz)));
        band=eye.y;
        float packet=floor(band*1.25)+floor(clock*13.)*3.;
        float slip=sin(packet*43.17);
        eye.x+=step(.75,abs(slip))*slip*split;
        ink=instanceColor;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec3 ink;
      varying float facing,band;
      uniform float clock;
      void main(){
        float scan=smoothstep(.6,1.,sin(band*7.-clock*21.));
        gl_FragColor=vec4(ink,(.13+.67*facing*facing)*(.56+.44*scan));
      }`,
  })
  function expose(model, x, y, z, w, h, d, ax, ay, az, c, gain) {
    let mesh = trails.get(model)
    if (!mesh) {
      // The solid shell carries the silhouette. Lighting inserts would
      // otherwise double the intensity where the pilot sees the engine.
      mesh = pool(model[0].geometry, mat, 4)
      mesh.name = 'reprise43/afterimage'
      trails.set(model, mesh)
    }
    pose(mesh, x, y, z, w, h, d, ax, ay, az)
    colour(mesh, c, gain)
  }

  return function exposeFleet(cut, high, sample) {
    const fleet = cut.side < 0
    const now = cut.start + cut.t,
      gain = cut.strength
    const progress = (now - cut.rewind) / (cut.resume - cut.rewind)
    const restore = exp(-((cut.local - 6.68) ** 2) * 37)
    let x, y, z
    sample(cut.local, (_, X, Y, Z) => {
      if (x === undefined) {
        x = X
        y = Y
        z = Z
      }
    })
    if (x === undefined) return
    if (high) {
      mat.uniforms.clock.value = cut.t
      mat.uniforms.split.value = gain * (fleet ? 1.62 : 0.53)
      // Previous exposures are sought analytically, including at the two
      // broken teeth of the fifth-stage clock. A rejoin needs no warm-up.
      for (let layer = 1; layer <= 2; layer++) {
        const stamp = local43(cut, now - layer * (fleet ? 0.21 : 0.105))
        let count = 0
        sample(stamp, (mesh, X, Y, Z, w, h, d, ax, ay, az) => {
          if (count++ > 0 && layer > 1) return
          expose(
            mesh,
            X,
            Y,
            Z,
            w,
            h,
            d,
            ax,
            ay,
            az,
            layer === 1 ? cyan : violet,
            gain * (layer === 1 ? 0.82 : 0.48),
          )
        })
      }
    }

    // The failed transponder only breaks up around the hull.
    const frame = floor(cut.t * (fleet ? 11 : 8))
    for (let i = 0; i < (high ? 9 : 4); i++) {
      const k = frame * 13 + i * 37
      const height = sin(k * 3.93) * 7
      const r = 4 + 3.7 * sin(k * 0.57)
      const X = x + (i % 2 ? 1 : -1) * (7 + 4 * cos(k * 1.41)),
        Y = y + height,
        Z = z + 6 + cos(k) * 2
      beam(X - r, Y, Z, X + r, Y, Z, 0.08 + (i % 3) * 0.057, i % 2 ? cyan : violet, gain * 0.51)
    }
    flare(x, y, z + 5, 4 + restore * 16, 1 + restore * 1.7, white, gain * (0.52 + restore * 1.48))

    if (!fleet) {
      // Six strips unspool from the ring ship's wreck, then wind back in.
      const phase = ease((cut.local - 6.68) / 1.52)
      const dim = gain * ease((cut.local - 6.3) / 0.54)
      if (dim < 0.001) return
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3 + phase * 1.75
        const radius = 3 + phase * (18 + (i % 3) * 3)
        const X = x + radius * cos(a),
          Y = y + radius * sin(a) * 0.72,
          Z = z + radius * sin(2 * a) * 0.31
        const r = radius + 1 + phase * 6
        beam(X, Y, Z, x + r * cos(a + 0.25), y + 0.72 * r * sin(a + 0.25), Z - 2, 0.21, cyan, dim)
        flare(X, Y, Z, 3.1, 2.2, white, dim)
        if (high) beam(X, Y, Z, x + r * cos(a + 0.19), y + 0.72 * r * sin(a + 0.19), Z - 2, 0.09, gold, dim)
      }
    } else {
      // Three misaligned clock sectors lock, release and disappear in turn.
      const steps = high ? 9 : 5
      for (let k = 0; k < 3; k++) {
        const p = ease((progress - k * 0.31) / 0.32)
        const amp = gain * (1 - ease((p - 0.72) / 0.28))
        if (amp < 0.001) continue
        const r = 9 + k * 4.6 - p * 5
        const a = (k * 2 * PI) / 3 + (k === 1 ? 1 : -1) * p * 1.31
        for (let i = 0; i < steps; i++) {
          const b = a + (i * 1.79) / steps,
            c = b + 1.58 / steps
          const d = z + 5 + k * 1.8
          beam(
            x + cos(b) * r,
            y + sin(b) * r,
            d,
            x + cos(c) * r,
            y + sin(c) * r,
            d,
            0.19,
            k === 1 ? violet : cyan,
            amp,
          )
        }
        flare(x + r * cos(a), y + r * sin(a), z + 5 + k * 1.8, 4.2, 2.4, white, amp)
      }
    }
  }
}
