import * as T from 'three'
import { incoming, tell } from './encounters.js'
import { lattice } from './prism.js'
import { fold } from './fold.js'
const tau = Math.PI * 2,
  sat = (x) => Math.min(1, Math.max(0, x)),
  ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
const order = [3, 2, 1, 4, 0]
const tmp = new T.Object3D()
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
  for (let i = 0; i < 6; i++) {
    const ring = new T.InstancedMesh(
      card,
      new T.MeshBasicMaterial({ map: pages[i], alphaTest: 0.38, fog: false, side: T.DoubleSide }),
      i === 5 ? 1 : (8 + 4 * order[i]) * 7,
    )
    ring.frustumCulled = false
    root.add(ring)
  }
  const gem = new T.Mesh(
    new T.IcosahedronGeometry(1.18, 2),
    new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        look: { value: new T.Vector2() },
        heat: { value: 0 },
        heart: { value: 0 },
      },
      vertexShader: `varying vec3 p,N,V;
   void main(){p=position; N=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.); V=v.xyz;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float time,heat,heart;uniform vec2 look;varying vec3 p,N,V;
  void main(){
    vec3 face=normalize(cross(dFdx(V),dFdy(V)));
    vec2 q=normalize(N).xy-look;
    float a=atan(q.y,q.x),r=length(q);
    float rays=pow(.5+.5*cos(a*38.+r*4.+sin(a*13.+time)),6.);
    float shell=pow(.5+.5*cos(28.*length(p.xy)+p.z*12.-time*3.),4.);
    float fac=pow(abs(dot(face,normalize(vec3(.68,.39,.84)))),9.);
    float rim=pow(1.-abs(dot(normalize(V),face)),2.);
    vec3 fire=mix(vec3(.025,.65,1.32),vec3(1.,.075,.012),heat);
    float diamond=abs(sin(a*8.+time*.42+cos(r*15.)));
    float caustic=pow(max(0.,1.-diamond),5.)*smoothstep(.3,.64,r);
    vec3 col=fire*(.012+shell*.055+fac*.31+rays*.32+caustic*.8)+vec3(.6,.3,.21)*rim;
    float fracture=smoothstep(.5,1.,sin(24.*dot(face,vec3(1.,.59,.71))+time*.44));
    col*=.34+1.15*fracture;
    col+=vec3(1.,.69,.36)*(.004/(.002+abs(r-.39))+.003/(.003+abs(r-.83)))+heart*.07;
    col=mix(vec3(.001,.001,.005),col,smoothstep(.245,.31,r));
    col+=vec3(1.,.82,.6)*(.004/(.002+abs(r-.277))+.66*exp(-r*27.));
    float petals=pow(max(0.,cos(12.*a+time*.7+3.*sin(log(.02+r)*7.+time))),7.);
    col+=fire*(1.16*petals+.21)*smoothstep(.31,.51,r)+vec3(.025,.045,.11)*heart;
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`,
    }),
  )
  root.add(gem, flare(0xffcf8c, 4), lattice())
  return (heart = root)
}
export function awaken(m, g, b, time, opts, merging = false) {
  const calm = opts.calm,
    t = time * (calm ? 0.22 : 1),
    phase = g.phase === 'rift',
    crystal = phase ? !merging : b.crystal
  const pulse = beats(time * (b.rage ? 1.52 : 1.05)) * (calm ? 0.13 : 1)
  const heat = phase ? 0 : tell(b),
    channel = phase ? -1 : incoming(g, b)
  const [glass, ...parts] = m.children,
    gem = parts[6],
    glow = parts[7]
  const dark = crystal ? 0 : merging ? ease((time - 2) / 5) : 1
  parts[8].userData.update(t, crystal, dark, heat, pulse, opts.quality)
  glass.visible = dark > 0.01
  if (glass.visible) {
    fold(glass, time, merging ? 5 : b.guard, b.rage, b.flash, opts)
    glass.scale.setScalar((0.61 + 0.025 * pulse + 0.07 * heat) * dark)
    glass.position.z = -1.45
    glass.rotation.z = -t * 0.14
  }
  const clock = merging ? (time - 10) * (calm ? 0.22 : 1) : t
  for (let i = 0; i < 5; i++) {
    const ring = parts[i],
      lost = b.released?.[i]
    const dissolve = lost == null || merging ? 0 : ease((g.timer - lost) / 1.15)
    ring.visible = !crystal && dissolve < 1
    if (!ring.visible) continue
    const level = order[i],
      n = 8 + level * 4,
      dir = i % 2 ? -1 : 1
    const charge = channel === i ? heat : 0,
      strength = beats(time * 1.1 - i * 0.063) * (calm ? 0.13 : 1)
    const radius =
      (2.45 + level * 1.18) *
      (0.99 + (i % 2 ? 0.092 : 0.031) * Math.sin(t * 1.75 - i * 0.9) + 0.055 * strength - 0.14 * charge)
    const orange = charge ** 2
    ring.material.color
      .setRGB(1 + orange * 2, 0.94 - orange * 0.72, 0.98 - orange * 0.81)
      .multiplyScalar((i === 3 ? 0.54 : 0.71) * (phase ? 0.93 : 0.56) + 0.37 * strength)
    let count = 0
    // Each seed splits into two daughter arcs, each of which branches again.
    for (let j = 0; j < n; j++) {
      const spoke = j % (n / 2)
      const u = merging ? ease((time - 2.15 - level * 0.59 - (spoke % 3) * 0.17) / 3.6) : 1
      if (!u) continue
      const entry = 1 - u,
        a = (j * tau) / n + dir * (clock * (i === 1 ? 0.038 : 0.37 - i * 0.048) + entry * 5.58) + 0.25 * i
      const r = radius + entry * (12 + 6 * Math.sin(spoke * 12.3)) + dissolve * 3
      const z = 1.05 - level * 0.57 + 0.39 * Math.cos(4 * a + t) + entry * (j % 2 ? 7 : -16)
      const size =
        (1.61 + level * 0.104) *
        (0.82 + 0.18 * u + 0.09 * strength + 0.22 * charge) *
        (1 - dissolve) *
        ease(u * 4)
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
        ring.setMatrixAt(count++, tmp.matrix)
        if (depth > 0)
          for (const s of [-1, 1]) {
            const next = ang + s * (0.68 + 0.2 * Math.sin(t + 2 * i)),
              rad = size * 0.6
            branch(
              x + rad * Math.cos(next),
              y + rad * Math.sin(next),
              z - 0.16,
              next,
              size * 0.49,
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
        opts.quality === 0 ? 1 : 2,
      )
    }
    ring.count = count
    ring.instanceMatrix.needsUpdate = true
  }
  const halo = parts[5]
  tmp.rotation.set(0, 0, t * 0.21)
  tmp.position.set(0, 0, 0.08)
  tmp.scale.setScalar(
    (crystal ? 12.65 : merging ? 12.65 - 8.03 * ease(time / 3.7) : 4.62) + 0.4 * pulse - 0.46 * heat,
  )
  tmp.updateMatrix()
  halo.setMatrixAt(0, tmp.matrix)
  halo.instanceMatrix.needsUpdate = true
  const pilot = g.team.find((p) => p.hp > 0) || g.team[0],
    u = gem.material.uniforms
  gem.position.z = crystal ? 2.32 : 2.73
  gem.rotation.set(0.21 * Math.sin(t * 0.9), t * 0.51, t * 0.23)
  gem.scale.setScalar(
    (crystal ? 2.14 : merging ? 2.14 - ease(time / 3.7) : 1.14) + pulse * 0.065 + heat * 0.13,
  )
  gem.scale.y *= crystal ? 1.25 : 1.05
  u.time.value = t
  u.heart.value = pulse
  u.look.value.set(phase ? 0 : 0.009 * (pilot.x - b.x), phase ? 0 : 0.012 * (pilot.y - b.y))
  u.heat.value = Math.max(heat, b.flash && !calm ? 0.75 : 0)
  glow.position.z = -0.59
  glow.scale.setScalar(3.7 + 1.8 * pulse + 2.2 * heat)
}

// A tilted chase camera projects parallel layers at different pixel coordinates.
// Shear the depth axis along the actual viewing ray through the boss. All layer
// centres then share a screen position without flattening the relief of the crown.
const sight = new T.Vector3(),
  shear = new T.Matrix4()
export function centreHeart(root, camera) {
  camera.updateMatrixWorld()
  sight.copy(root.position).applyMatrix4(camera.matrixWorldInverse)
  const z = Math.min(-0.05, sight.z)
  shear.set(1, 0, sight.x / z, 0, 0, 1, sight.y / z, 0, 0, 0, 1, 0, 0, 0, 0, 1)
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
