// The last approach refolds four earlier boss encounters into a six-second
// clock. All anomalies use the simulation clock, including during retries.
import * as T from 'three'
import { bend33, attitude33 } from './corridor33.js'
import { ease36, transit36 } from './transit36.js'
import { timelineCode } from './encounters.js'

const tau = Math.PI * 2
function memoryDial() {
  const image = new T.TextureLoader().load(ASSETS.vision36)
  image.colorSpace = T.SRGBColorSpace
  // The 32 atlas cells have no gutters. Sample only this cell's interior.
  image.generateMipmaps = false
  image.minFilter = T.LinearFilter
  const m = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        archive: { value: image },

        clock: { value: 0 },
        strength: { value: 0 },
        gain: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 v;

      void main(){
        v=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 v;
      uniform sampler2D archive;
      uniform float clock,strength,gain;
      const float tau=6.2831853;
      vec3 recall(vec2 cell,vec2 p) {
        vec2 xy=clamp(.5+.49*p,vec2(.005),vec2(.995));
        return texture2D(archive,(cell+xy)/vec2(8.,4.)).rgb;
      }
      void main(){
        float r=length(v);
        if(r>=1.) discard;
        float theta=atan(v.y,v.x);
        // Each clock revolution looks through a different timeline. The
        // same footage runs backwards as the second hand recoils.
        float cycle=clock/6., phase=fract(cycle);
        float page=3.-mod(floor(cycle),4.);
        float frame=3.5-3.5*cos(phase*tau);
        float rim=smoothstep(.57,.9,r);
        float caustic=sin(6.*theta-2.*clock+8.*r);
        vec2 p=v*(.87+.29*r*r+.048*rim*caustic);
        vec2 first=vec2(floor(frame),page);
        vec3 col=mix(recall(first,p),recall(first+vec2(1.,0.),p),fract(frame));
        float flicker=pow(max(0.,cos(6.*theta-2.*clock)),4.);
        col=mix(col,recall(first,p*(1.-.3*rim)).bgr,.53*rim*flicker);
        float open=smoothstep(.0,.07,phase)*(1.-smoothstep(.89,1.,phase));
        float lens=(1.-smoothstep(.76,.91,r))*open;
        col*=vec3(.77,.9,1.12)*(.72+.37*strength)*(1.-.66*rim);
        float arc=fract(.25-theta/tau);
        float ticks=1.-smoothstep(.012,.028,abs(fract(arc*12.+.5)-.5));
        float bezel=exp(-abs(r-.87)*120.)+.35*exp(-abs(r-.95)*210.);
        float hand=exp(-fract(phase-arc)*12.);
        float light=bezel*(.46+hand*1.3+.23*caustic)
          +ticks*smoothstep(.84,.87,r)*(1.-smoothstep(.96,.99,r))*(.62+hand);
        vec3 edge=mix(vec3(.26,.58,.94),vec3(1.,.57,.18),hand);
        gl_FragColor=vec4(col*lens+edge*light,gain*clamp(lens+light,0.,1.));
        #include <colorspace_fragment>
      }`,
    }),
  )
  m.scale.setScalar(9.85)
  m.position.z = -0.08
  m.renderOrder = -996
  return m
}

// Reuse the actual raider hull without a material clone for each echo.
// A budget in triangles caps costs even when several squadrons overlap.
function raiderLight() {
  return new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      varying vec3 shine;
      void main(){
        mat4 body=modelViewMatrix*instanceMatrix;
        vec3 n=normalize(mat3(body)*normal);
        float rim=1.-abs(n.z);
        float facet=.5+.5*dot(n,vec3(.3,.7,.6));
        shine=instanceColor*(.17+rim*rim*.76+.36*facet*facet);
        gl_Position=projectionMatrix*body*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 shine;
      void main(){
        gl_FragColor=vec4(shine,.54);
        #include <colorspace_fragment>
      }`,
  })
}

export function refractions36(play) {
  const dials = [],
    petal = new T.Object3D(),
    tint = new T.Color()
  const batches = new Map()
  let dial,
    ghosts,
    strength = 0,
    gain = 0,
    budget = 0,
    copies = 0,
    visitors = 0,
    time = 0,
    quality = 0

  function begin(g, settings, entity, ghostShip, setOpacity, flare) {
    for (const m of dials) m.visible = false
    for (const mesh of batches.values()) {
      mesh.count = 0
      mesh.visible = false
    }
    gain = budget = copies = visitors = 0
    if (
      g?.stage !== 4 ||
      g.phase !== 'run' ||
      !Number.isFinite(g.spawnTime) ||
      g.boss ||
      g.entry ||
      g.beyond ||
      g.cross25 ||
      g.lesson ||
      g.orbit ||
      g.drill >= 0 ||
      g.opts.mode ||
      g.opts.range ||
      g.opts.practice
    )
      return
    const t = g.timer,
      crossing = transit36(g)
    strength = ease36(t / g.spawnTime)
    quality = settings.quality
    time = settings.calm ? t * 0.32 : t
    gain =
      ease36((t - 3) / 8) *
      ease36((g.spawnTime - t) / 4) *
      (1 - Math.max(crossing.inside, crossing.gate, crossing.flash))
    if (gain <= 0) return
    if (!dial && ASSETS.vision36) {
      dial = memoryDial()
      dials.push(dial, dial.clone(), dial.clone(), dial.clone())
    }
    if (settings.calm || !quality) return
    budget = quality === 2 ? 125000 : 47000
    // The earlier the approach, the fewer six-second loops leave a trace.
    const cycle = Math.floor(t / 6),
      phase = t - cycle * 6
    if (cycle < 2 || (cycle % 4 && strength < 0.2) || (cycle % 2 && strength < 0.54)) return
    for (let j = 0; j < (strength > 0.65 && quality === 2 ? 2 : 1); j++) {
      const u = (phase - 0.51 - j * 0.76) / 1.94
      if (u <= 0 || u >= 1) continue
      const side = (cycle + j + Math.floor(cycle / 2)) % 2 ? 1 : -1
      const code = timelineCode(g.team[0].code, (cycle + j) % 5)
      const m = entity('refraction36-' + code, () => ghostShip(code))
      const depth = 1 + 86 * u * u
      const x = side * (7.7 - 6.4 * u + 1.04 * Math.sin(3.14 * u))
      const y = 0.9 + (j ? -1 : 1) * (1.5 + 2.6 * Math.sin(u * 3.14))
      bend33(m.position.set(x, y, -depth))
      attitude33(m, depth, -side * 0.12, j ? -0.05 : 0.06, side * (0.94 - 0.74 * u))
      const fade = gain * ease36(6 * u) * ease36(3 * (1 - u))
      m.scale.setScalar(0.85 + 0.32 * u)
      setOpacity(m, fade * (0.44 + 0.29 * strength))
      const spark = entity('refractionLight36-' + j, () => flare(0x90daff, 1))
      spark.position.copy(m.position)
      spark.scale.setScalar((3 + 8 * Math.exp(-Math.pow((u - 0.18) * 13, 2))) * fade)
      visitors++
    }
  }
  function raider(a, m) {
    if (
      !budget ||
      a.big ||
      a.node ||
      a.arrayGun ||
      a.mini ||
      a.typeId == null ||
      a.z < 5 ||
      a.z > 68 ||
      a.t < 0.18 ||
      a.echo != null
    )
      return
    const light =
      gain *
      ease36((a.z - 5) / 13) *
      ease36((68 - a.z) / 20) *
      ease36((a.t - 0.18) / 0.6) *
      ease36((strength - 0.02 - ((a.id * 7) % 13) * 0.035) / 0.29)
    if (light < 0.025) return
    const hull = m.children[0].geometry
    const tri = hull.attributes.position.count / 3
    const n = quality === 2 ? 6 : 4
    if (budget < tri * n) return
    let mesh = batches.get(hull)
    if (!mesh) {
      // Leave the animated morph-target buffers on the live fighter. All
      // echoes share its static hull attributes and never own any geometry.
      const shape = new T.BufferGeometry()
      shape.setAttribute('position', hull.attributes.position)
      shape.setAttribute('normal', hull.attributes.normal)
      mesh = new T.InstancedMesh(shape, (ghosts ??= raiderLight()), 72)
      mesh.frustumCulled = false
      mesh.renderOrder = -5
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.count = 0
      play.add(mesh)
      batches.set(hull, mesh)
    }
    mesh.visible = true
    m.updateMatrix()
    const layers = quality === 2 && strength > 0.52 ? 2 : 1
    for (let h = 0; h < layers; h++) {
      if (mesh.count + n > 72 || budget < tri * n) break
      const open = h ? ease36((strength - 0.52) / 0.34) : 1
      const spin = (h ? -0.68 : 0.36) * time + a.id * 0.37 + h * 0.49
      const rad = (h ? 1.16 : 0.76) * (0.79 + 0.28 * strength) * (0.95 + 0.065 * Math.cos(a.t * 3))
      tint.setHex(h ? 0x68bcff : 0xd182ff).multiplyScalar(0.67 * light * open)
      for (let i = 0; i < n; i++) {
        const angle = (i * tau) / n + spin
        petal.position.set(rad * Math.cos(angle), rad * Math.sin(angle), h ? -1.41 : -0.82)
        petal.rotation.set(0.16, 0.15, angle + Math.PI * 0.5)
        petal.scale.setScalar(h ? 0.31 : 0.59)
        petal.updateMatrix()
        petal.matrix.premultiply(m.matrix)
        mesh.setMatrixAt(mesh.count, petal.matrix)
        mesh.setColorAt(mesh.count++, tint)
      }
      budget -= tri * n
      copies += n
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
  }
  // Keep each reflection pinned behind the brass hands, even as the
  // surrounding clock rolls. Reuse all four meshes across stage changes.
  function project(clocks) {
    if (!dial || gain <= 0 || !clocks) return
    const u = dial.material.uniforms
    u.clock.value = time
    u.strength.value = strength
    u.gain.value = gain * (0.46 + 0.45 * strength)
    clocks.forEach((clock, i) => {
      const m = dials[i]
      if (m.parent !== clock) clock.add(m)
      m.rotation.z = -clock.rotation.z
      m.visible = clock.visible
    })
  }
  return {
    begin,
    raider,
    project,
    info: () => ({ copies, visitors, dial: !!dial?.visible }),
  }
}
