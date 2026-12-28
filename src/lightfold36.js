import * as T from 'three'
import { random } from './production.js'
import { contactTime } from './edits.js'

const tau = Math.PI * 2
const ease = (x) => {
  const u = Math.max(0, Math.min(1, x))
  return u * u * (3 - 2 * u)
}
const vertex = `
varying vec2 v;
void main(){
  v = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`

// A real gate-plane and a long inner surface. Their relative motion provides
// parallax, so a close pass across the aperture works from either side.
function bore(stage, sky) {
  const uniforms = {
    windowMap: { value: sky },
    dawn: { value: 0 },
    phase: { value: 0 },
    power: { value: 0 },
    pulse: { value: 0 },
    tint: { value: new T.Color() },
  }
  const head = `
    varying vec2 v;
    uniform float phase, power, pulse;
    uniform vec3 tint;
    uniform float dawn;
    uniform sampler2D windowMap;
    float sq(float x){return x*x;}
  `
  const sheet = new T.Mesh(
    new T.PlaneGeometry(32, 32),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      fragmentShader:
        head +
        `
      void main(){
        vec2 p=v*2.-1.;
        float r=length(p);
        if(r>1.)discard;
        float a=atan(p.y,p.x);
        float w=.016*sin(a*7.+phase*3.)+.009*cos(13.*a-phase*7.);
        float rim=abs(r-.812+w*.31);
        float arc=.012/(rim+.008)+.006/(abs(r-.775+w)+.008);
        float heat=.08/(.085+r)+.18*power;
        float ripple=sin(27.*r+power*13.+w*16.-phase*5.);
        float fringe=.4+.23*ripple+.16*cos(11.*a+phase);
        vec3 col=tint*(.15+fringe*heat+arc*1.43) + vec3(.57,.72,1.)*(sq(arc)+pulse*1.13);
        col+=tint*.005/(.006+abs(p.y)) * (1.-r);
        if(dawn>.0)col+=texture2D(windowMap,vec2(.5+p.x*.31,.43+p.y*.53)).rgb*dawn;
        gl_FragColor=vec4(col,clamp(.4*power + arc + .18 + dawn,0.,1.)*(1.-smoothstep(.82,1.,r)));
      }`,
    }),
  )
  const tunnel = new T.Mesh(
    new T.CylinderGeometry(13, 13, 170, 64, 1, true).rotateX(Math.PI / 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      fragmentShader:
        head +
        `
        void main(){
          float z=1.-v.y, a=v.x*6.283185;
          float flow=phase*6.+z*13.;
          float uv=a+z*.35 + .018*sin(6.*a+flow*.55);
          float cloud=.41+.22*sin(uv*7.+phase)+.12*sin(uv*11.-flow*.28)+.12*cos(uv*3.+flow);
          float lines=pow(.5+.5*sin(80.*uv+sin(23.*uv)*6.),9.);
          float ring=pow(.5+.5*cos(flow*2.+sin(a*4.)),9.);
          float brightness=(.36+lines*.41+ring*.72)*sq(cloud)+z*z*.31;
          vec3 rgb=vec3(.006,.013,.048)+tint*brightness+vec3(.45,.21,.88)*sq(lines)*cloud*.21;
          gl_FragColor=vec4(rgb, power*.96);
        }`,
    }),
  )
  tunnel.position.z = -66
  stage.add(sheet, tunnel)
  return { sheet, tunnel, uniforms }
}

// Give every star a distinct path through the frustum. Particle *length*
// changes with engine speed. The front never moves backward during braking.
function lights(stage) {
  const rand = random(361)
  const pos = [],
    colour = []
  for (let j = 0; j < 1500; j++) {
    const a = tau * rand(),
      r = 3.2 + rand() ** 1.5 * 26,
      z = rand() * 134,
      l = rand() ** 2
    const blue = rand()
    for (const tip of [0, 1]) {
      pos.push(r * Math.cos(a), r * Math.sin(a), z)
      colour.push(tip, l, blue)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(colour, 3))
  const uniforms = { flow: { value: 0 }, lengthK: { value: 0 }, tint: { value: new T.Color() } }
  const m = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float flow,lengthK;
      uniform vec3 tint;
      attribute vec3 seed;
      varying vec3 glow;
      void main() {
        vec3 p=position;
        float front=mod(p.z+flow,134.)-122.;
        p.z=front-(1.-seed.x)*(.18+(6.+34.*seed.y)*lengthK);
        float fade=smoothstep(-116.,-89.,front)*(1.-smoothstep(2.,11.,front));
        vec3 ice=mix(tint,vec3(.78,.93,1.),seed.z);
        glow=ice*(.25+.75*seed.x)*(.25+seed.y)*fade*(.18+lengthK*.81);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `varying vec3 glow; void main(){gl_FragColor=vec4(glow,1.);}`,
    }),
  )
  m.frustumCulled = false
  stage.add(m)
  return { m, uniforms }
}

// Six hinged pieces per sky. The k-th pair starts opening on explosion k.
// Multiple nested skies separate in depth, then peel away to reveal home.
function unfold(stage, skies) {
  const hinge = new T.Object3D()
  const shape = new T.PlaneGeometry(1, 1)
  const point = shape.attributes.position
  for (let i = 0; i < point.count; i++) {
    const r = point.getY(i) + 0.5
    point.setXYZ(i, (0.14 + 0.86 * r) * point.getX(i) * 0.99, 0.866 * r, 0)
  }
  const layers = skies.map((sky, j) => {
    const pane = new T.InstancedMesh(
      shape,
      new T.ShaderMaterial({
        uniforms: { sceneMap: { value: sky }, open: { value: 0 } },
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 v;
        void main(){
          v=uv;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
        fragmentShader: `varying vec2 v;
        uniform sampler2D sceneMap;
        uniform float open;
        void main(){
          vec2 edge=min(v,1.-v);
          float d=min(edge.x,edge.y);
          float light=.0035/(.0025+d);
          vec2 uv=vec2(.13+.74*v.x, .2+.6*v.y);
          vec3 sky=texture2D(sceneMap,uv).rgb;
          vec3 spectral=vec3(.38,.73,1.)*light+vec3(.035,.049,.16)*(1.-v.y);
          gl_FragColor=vec4(sky*1.4+spectral,(.73+.22*light)*open);
        }`,
      }),
      6,
    )
    pane.frustumCulled = false
    pane.renderOrder = 1 + j
    stage.add(pane)
    return pane
  })
  return (t, calm) => {
    layers.forEach((pane, j) => {
      pane.visible = t >= 0.15 && t < 4
      if (!pane.visible) return
      const fade = ease((t - 0.15 - j * 0.12) / 0.58) * ease((3.9 - t) / 0.76)
      pane.material.uniforms.open.value = fade * (calm ? 0.55 : 0.94)
      const turn = (j % 2 ? 1 : -1) * (0.22 + j * 0.12) * (calm ? 0.3 : t * 0.46)
      for (let k = 0; k < 6; k++) {
        const q = ease((t - 0.23 - j * 0.13 - k * 0.102) / 2.21)
        const a = (k * tau) / 6 + turn
        const radius = 1.45 + q * (1.6 + j * 0.67) + q * q * q * (8 + j)
        hinge.position.set(-Math.sin(a) * radius, Math.cos(a) * radius, -33 + 4.9 * j + q * (5 + j))
        hinge.rotation.set((1 - q) * 1.37 - q * 0.37, 0, a, 'ZXY')
        hinge.scale.setScalar((17 - j * 2) * (1 + q * 0.69))
        hinge.updateMatrix()
        pane.setMatrixAt(k, hinge.matrix)
      }
      pane.instanceMatrix.needsUpdate = true
    })
  }
}
export function lightfold(stage, skies) {
  const aperture = bore(stage, skies[0]),
    stars = lights(stage),
    release = unfold(stage, skies)
  return ({
    i,
    t,
    shot,
    calm,
    quality,
    wing,
    gate,
    put,
    lens,
    flash,
    rim,
    codes,
    outcome,
    success,
  }) => {
    release(i === 9 ? t : -1, calm)
    const arrival = shot.name === 'brake'
    const home = shot.name === 'home'
    const external = shot.name === 'landfall'
    const active = arrival || home || external || shot.name === 'slingshot'
    const { sheet, tunnel, uniforms: u } = aperture
    sheet.visible = tunnel.visible = stars.m.visible = false
    if (!active) return null

    const d = t - contactTime[i],
      q = shot.q
    const step = calm ? 0.4 : 1
    const pulse = Math.exp(-((d / 0.109) ** 2)) * step
    const power = arrival ? 1 - ease((d + 0.14) / 0.35) : ease((d + 0.14) / 0.28)
    const charge = arrival ? ease((0.48 - d) / 0.56) : ease((d + 0.74) / 0.68)
    const speed = arrival ? 1 - ease((d + 0.07) / 0.39) : ease((d + 0.31) / 0.44)
    const side = i === 0 || i === 1 || i === 4 || i === 7 ? -1 : 1
    const hue =
      home || external ? 0xffaf58 : [0x378bff, 0x8561ff, 0x3fbfff, 0x439eff, 0xd184ff][i >> 1]
    u.dawn.value = home ? 0.94 : 0
    u.phase.value = t * step
    u.tint.value.set(hue)
    u.pulse.value = pulse
    u.power.value = power
    sheet.visible = true
    if (external) {
      // Reverse angle. Keep the shot on the far side as the fleet pours out.
      const elapsed = t - 11,
        coast = 1 - Math.exp(-elapsed * 1.32)
      const fade = ease((elapsed - 1) / 2.4)
      const size = 1.39
      gate(0, 0, size, 0.12 * elapsed)
      gate(1, 6, size * 1.05, -0.13 * elapsed)
      sheet.position.set(0, 0, 1.8)
      sheet.scale.setScalar(size)
      u.power.value = 1 - 0.79 * fade
      u.pulse.value = (1 - coast) * step * 0.67
      put(90, 'spark', 0, 0, -0.7, 51 * (1 - coast) + 9)
      const dist = 4 + 20 * coast + elapsed * 6
      wing(-1.7 * coast, -1.03 * coast, -dist, 0.35 - 0.43 * coast, 1.66)
      if (codes.length > 1) wing(6, -0.2, -dist + 3, 0.1, 0.84, 6)
      for (let j = 0; j < 5; j++) {
        const dir = j % 2 ? -1 : 1,
          lane = (j >> 1) + 1
        const age = Math.max(0, elapsed - 0.11 * j)
        const fan = 1 - Math.exp(-age * 1.17)
        wing(
          dir * (2.4 + lane * (2.3 + 3.1 * fan)),
          1.6 - lane * 2.53 * fan,
          3 + j * 1.38 - dist * fan * 0.96,
          -dir * (0.62 - 0.53 * fan),
          0.84,
          j + 1,
        )
      }
      // A long capital ship takes several seconds to clear the throat.
      put(0, 'liner', 7 + 3 * fade, 7, -elapsed * 5 + 17, 0.49, 0.04, -0.31, -0.093)
      for (let j = 0; j < 8; j++) {
        const dir = j % 2 ? 1 : -1
        const flight = Math.max(0, elapsed - 0.12 * j)
        put(
          j + 1,
          'cargo',
          dir * (5 + 1.9 * j + flight * 1.82),
          -2 + (j % 4) * 3.62,
          4 - j * 0.34 - flight * (4.4 + j * 0.31),
          0.91,
          0.02,
          -dir * 0.25,
          0.07 * dir,
        )
      }
      if (outcome >= 2) put(0, 'cargo', -10 - 4 * fade, 4, -dist * 0.63, 1.57, 0.04, 0.31, 0.15)
      lens(
        -6 + 12 * q,
        2 + q,
        -44 - dist * 0.46,
        -0.9 * coast,
        1.2 - 1.23 * q,
        -dist * 0.73,
        50 - 10 * coast,
        0.08 - 0.12 * q,
      )
      flash.position.set(0, 1, -5)
      flash.color.set(0xffbd69)
      flash.intensity = 700 * (1 - coast) + 124
      rim.intensity += 2.4
      return 0
    }

    // Integrate the closing velocity. Multiplying a ramp by signed time
    // would make the gate move backwards just as the engines spool up.
    const z = d > 0 ? d * 145 : arrival ? d * 136 : d * 22 + 14.76 * (Math.exp(d / 0.12) - 1)
    const size = arrival ? 1.06 : home ? 1.58 : 1.07
    gate(0, z, size, step * 0.19 * t)
    gate(1, z - 3.48 * size, size * 1.04, -step * 0.16 * t)
    sheet.position.set(0, 0, z - 1.2)
    sheet.scale.setScalar(size)
    tunnel.visible = power > 0.001
    stars.m.visible = true
    stars.m.geometry.setDrawRange(0, quality === 2 ? 3000 : quality ? 1700 : 800)
    stars.uniforms.tint.value.copy(u.tint.value)
    stars.uniforms.lengthK.value = (0.014 + speed * speed) * step
    // Integrate the speed envelope analytically so the streaks never reverse.
    const ramp = Math.max(0, Math.min(0.42, d + 0.21))
    const integral = (ramp * ramp) / 0.84 + Math.max(0, d - 0.21)
    stars.uniforms.flow.value = step * (11 * t + 95 * (arrival ? d - integral : integral))
    const offset = (arrival ? 0.75 * ease((d + 0.03) / 0.76) : 1 - charge) * side
    const y = arrival ? -1.3 * offset : -0.78
    const dive = arrival ? 0 : ease(d / 0.61)
    const fighter = wing(0, y, -dive * 32, 0.27 * offset)
    for (const m of fighter.children)
      if (m.name === 'stream') {
        m.scale.y = 1.76 + 5.8 * charge + dive * 19
        m.position.z = 1.57 + m.scale.y / 2
      }
    if (i === 0 || i === 3 || codes.length > 1 || home) {
      for (const dir of [-1, 1]) {
        const lane = dir < 0 ? 1 : 2
        const spread = 4.5 + q
        wing(dir * spread, 0.61 + 0.72 * dir, -1 - lane * 0.66 - 34 * dive, -dir * 0.23, 0.76, lane)
      }
    }
    if (i === 7 && success) put(0, 'cargo', 5, 2, -11 - 29 * dive, 1.25)
    if (home) {
      for (let k = 0; k < 6; k++) {
        const sign = k % 2 ? 1 : -1
        put(k + 1, 'cargo', sign * (7 + k), 3 + (k % 3), -11 - k * 3 - dive * 18, 0.78)
      }
    }
    put(84, home ? 'spark' : 'ice', 0, 0, -147, 76 * power)
    if (z < 0)
      put(85, home ? 'spark' : 'ice', 0, 0, z - 1.45, (8 * charge + 14 * pulse) * ease(-z / 5))
    const zoom = calm ? 0 : arrival ? power : speed
    lens(
      3.29 * offset,
      1.52 + offset,
      10.6 - 1.74 * Math.abs(offset),
      0,
      -0.46,
      -5,
      44 + 19 * zoom,
      0.15 * offset,
    )
    rim.intensity += 3.5 * charge
    flash.color.set(hue)
    flash.position.set(0, 2, -3)
    flash.intensity = 83 * charge + 184 * pulse
    return 0.18 * charge + 0.48 * speed + 0.3 * pulse
  }
}
