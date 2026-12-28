import { slagField } from './slag34.js'
import { ashField } from './ash.js'
import * as T from 'three'
import { scaleAt } from './sim.js'
// Recycling pools avoid uploading new shock meshes and metal fragments on every hit.
export function debrisField(world) {
  const vapor = ashField(world)
  const group = new T.Group()
  world.add(group)
  const slag = slagField(group)
  // Cosmetic randomness must not consume the simulation's random stream.
  let seed = 1
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const metal = new T.MeshStandardMaterial({
    color: 0x655254,
    roughness: 0.26,
    metalness: 0.68,
    emissive: 0x3f1002,
  })
  // A sheared, bevelled armour plate. Its exposed cut stays orange after
  // the painted surface cools. Keep PBR reflections on the unburnt side.
  const outline = new T.Shape()
  outline.moveTo(-.7, -.65)
  outline.lineTo(-.31, .92)
  outline.lineTo(.32, .63)
  outline.lineTo(.71, -.16)
  outline.lineTo(.23, -.89)
  outline.closePath()
  const plate = new T.ExtrudeGeometry(outline, {
    depth: .21, bevelSegments: 1, bevelThickness: .048, bevelSize: .044,
  }).center()
  const heat = new T.InstancedBufferAttribute(new Float32Array(280), 1)
  plate.setAttribute('heat34', heat.setUsage(T.DynamicDrawUsage))
  metal.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float heat34; varying float edge34;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        edge34=heat34*(.48+.81*smoothstep(-.3,.75,position.y)+.72*(1.-abs(normal.z)));
      `)
    shader.fragmentShader = 'varying float edge34;\n' +
      shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.4,.32*edge34,.08*edge34*edge34)*edge34;
      `)
  }
  const shard = new T.InstancedMesh(plate, metal, 280)
  shard.instanceMatrix.setUsage(T.DynamicDrawUsage)
  shard.frustumCulled = false
  shard.count = 0
  group.add(shard)
  const dummy = new T.Object3D(),
    queue = Array.from({ length: 280 }, () => ({ life: 0 }))
  let nextShard = 0
  // All shock fronts share one camera-facing batch. The sign of radius marks
  // a seeker impact, and negative age encodes a hull rupture.
  const waves = Array.from({length: 32}, () => ({ age: 1, color: new T.Color() }))
  const plane = new T.PlaneGeometry(2, 2)
  const geometry = new T.InstancedBufferGeometry()
  geometry.setIndex(plane.index)
  geometry.setAttribute('position', plane.getAttribute('position'))
  const buffer = name => {
    const attr = new T.InstancedBufferAttribute(new Float32Array(4 * waves.length), 4)
    geometry.setAttribute(name, attr.setUsage(T.DynamicDrawUsage))
    return attr
  }
  const pos = buffer('centerRadius'), paint = buffer('rgbAge')
  const fronts = new T.Mesh(geometry, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, premultipliedAlpha: true,
    vertexShader: `
      attribute vec4 centerRadius,rgbAge;
      varying vec2 p;
      varying vec3 tint;
      varying float age,warhead,blast;
      void main(){
        p=position.xy;
        tint=rgbAge.rgb;
        age=abs(rgbAge.a);
        blast=step(rgbAge.a,-.00001);
        warhead=step(centerRadius.w,0.);
        vec4 view=modelViewMatrix*vec4(centerRadius.xyz,1.);
        view.xy+=p*abs(centerRadius.w);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader: `
      varying vec2 p;
      varying vec3 tint;
      varying float age,warhead,blast;
      void main(){
        float r=length(p);
        if(r>=1.) discard;
        float angle=atan(p.y,p.x+0.00001);
        float n=.55*sin(angle*19.+age*4.)+.24*sin(angle*31.-age*13.)+.21*sin(angle*62.+age*8.);
        float front=.10+.76*sqrt(age)+n*.033;
        float soft=max(.018,.7*fwidth(r));
        float glow=.016/(soft+abs(r-front))*(.8+.3*n);
        float burst=exp(-r*(5.+age*8.))*3.2;
        float streak=exp(-abs(p.y)*108.-abs(p.x)*3.2)*3.5;
        float hot=(streak+burst)*pow(1.-age,4.);
        vec3 color=tint*glow*(1.-age)+mix(tint,vec3(1.),.58)*hot;
        if(blast>.5){
          // A torn envelope of incandescent gas travels behind the front.
          float turbulence=sin(angle*7.+2.7*n+age*6.);
          float shell=front*(.79+.12*turbulence);
          float plasma=exp(-abs(r-shell)*14.)*(.54+.35*turbulence+.11*n);
          vec3 temperature=mix(vec3(1.,.61,.19),vec3(.68,.055,.004),smoothstep(.04,.6,age));
          color+=temperature*plasma*(1.-age)*(1.-age)*1.4;
          color*=1.-smoothstep(.31,.98,age)*(.61+.35*n);
        }
        if(warhead>.5){
          float rim=abs(r-front*.76+.012*n);
          float teeth=pow(max(0.,sin(angle*13.+n*3.)),8.);
          float sparks=teeth*exp(-abs(r-front*.85)*10.);
          color+=((.35+.22*n)*exp(-rim*90.)*vec3(.1,.66,1.)+
              (sparks+.26*exp(-r*4.))*vec3(1.,.49,.12))*(1.-age);
        }
        // The sky is composited below the transparent scene. Keep additive RGB
        // energy, but never write an opaque disc with a faint or fading wave.
        vec3 energy=color*(1.-smoothstep(.81,1.,r));
        float coverage=min(1.,max(energy.r,max(energy.g,energy.b))*.43);
        gl_FragColor=vec4(energy,coverage);
        #include <colorspace_fragment>
      }`,
  }))
  fronts.frustumCulled = false
  fronts.visible = false
  geometry.instanceCount = 0
  group.add(fronts)
  let rotor = 0,
    kick = 0
  return {
    settle() { kick = 0 },
    add(k, a, settings) {
      if (k === 'impact' && a.hp <= 0) return
      const hit = k === 'impact',
        burst = k === 'explode' || k === 'crack',
        light =
          k === 'perfect' ||
          k === 'break' ||
          k === 'overdrive' ||
          k === 'shieldHit' ||
          k === 'shieldBreak' ||
          k === 'shieldRestore'
      if (!hit && !burst && !light) return
      const f = scaleAt(a.z),
        x = a.x * f,
        y = a.y * f,
        z = -a.z + (a.big ? 2.53 : hit ? 0.64 : 0) * f
      const w = waves[rotor++ % waves.length]
      w.age = 0
      w.blast = burst && !settings.calm
      const missile = hit && a.missile && !settings.calm
      w.life = missile ? .218 : hit ? 0.145 : light ? 0.47 : 0.64
      w.radius = f * (hit ? (a.critical ? 1.8 : 1.24) : a.big ? 13 : a.mini ? 8.4 : a.heavy ? 5.1 : light ? 4.9 : 3.14)
      if (settings.calm) w.radius *= 0.66
      if (missile) w.radius *= -1.34
      w.x = x
      w.y = y
      w.z = z
      w.color.set(light || a.guarded ? 0x51efff : a.critical ? 0xffda73 : 0xff7428)
      if (burst) {
        seed = Math.imul(rotor + (a.id || 0), 2654435761) ^ (z * 173 + x * 727 + y * 239)
        const size = f * (a.big ? 2.24 : a.mini ? 1.8 : a.heavy ? 1.37 : 0.78)
        if (!settings.calm && k === 'explode') {
          if (settings.quality) vapor.add(a, f, rand() * 82)
          slag.emit(x, y, z, size, a, settings.quality, rand)
        }
        const quantity = Math.ceil((a.big ? 53 : a.heavy ? 18 : 9) * (settings.quality && !settings.calm ? 1 : 0.42))
        for (let j = 0; j < quantity; j++) {
          const angle = rand() * Math.PI * 2,
            v = size * (5 + 11 * rand())
          const particle = queue[nextShard++ % queue.length]
          particle.x = x
          particle.y = y
          particle.z = z
          particle.vx = Math.cos(angle) * v
          particle.vy = Math.sin(angle) * v
          particle.vz = (rand() - 0.28) * v
          particle.life = 0.38 + rand() * 0.68
          particle.age = 0
          particle.size = size * (0.074 + rand() * 0.153)
          particle.r = angle
          particle.heat = settings.calm ? .17 : .78 + .46 * Math.sin(angle * 7)
        }
      }
      if (settings.shake && !settings.calm)
        kick = Math.max(kick, hit ? 0.12 : light ? 1.04 : a.big ? 1.42 : 0.32)
    },
    draw(dt, camera, hide) {
      vapor.draw(dt, hide)
      slag.draw(dt, hide)
      if (hide) {
        rotor = nextShard = 0
        kick = 0
      }
      group.visible = !hide
      let active = 0
      for (const w of waves) {
        if (hide || w.age >= 1) {
          w.age = 1
          continue
        }
        w.age = Math.min(1, w.age + dt / w.life)
        if (w.age >= 1) continue
        pos.setXYZW(active, w.x, w.y, w.z, w.radius)
        paint.setXYZW(active++, w.color.r, w.color.g, w.color.b, w.blast ? -w.age : w.age)
      }
      geometry.instanceCount = active
      fronts.visible = active > 0
      if (active) pos.needsUpdate = paint.needsUpdate = true
      let index = 0
      for (const a of queue) {
        if (!a.life) continue
        a.age += dt
        if (hide || a.age >= a.life) {
          a.life = 0
          continue
        }
        const d = (1 - Math.exp(-a.age * 2.2)) * 0.455,
          r = a.size * (1 - a.age / a.life)
        dummy.position.set(a.x + a.vx * d, a.y + a.vy * d, a.z + a.vz * d)
        dummy.rotation.set(a.r + 9 * a.age, a.r * 3 + a.age * 5, a.age * 7)
        dummy.scale.set(r * (.63 + .24 * Math.cos(a.r)), r * 1.65, r)
        heat.setX(index, a.heat * Math.exp(-6.5 * a.age))
        dummy.updateMatrix()
        shard.setMatrixAt(index++, dummy.matrix)
      }
      shard.count = index
      shard.visible = index > 0
      if (index) {
        heat.clearUpdateRanges()
        heat.addUpdateRange(0, index)
        heat.needsUpdate = true
        shard.instanceMatrix.clearUpdateRanges()
        shard.instanceMatrix.addUpdateRange(0, index * 16)
        shard.instanceMatrix.needsUpdate = true
      }
      camera.fov += kick
      kick *= Math.exp(-dt * 16)
    },
  }
}
const sets = new WeakMap()
export function hitPaint(m, a, calm) {
  const face = m.children[0]
  if (!face?.isMesh || !face.material.emissive) return
  let bank = sets.get(face)
  if (!bank) {
    const orig = face.material
    let variants = sets.get(orig)
    if (!variants) {
      const variant = (emissive, base) => {
        const mat = orig.clone()
        mat.onBeforeCompile = orig.onBeforeCompile
        mat.customProgramCacheKey = orig.customProgramCacheKey
        mat.emissive.set(emissive)
        mat.color.set(base)
        return mat
      }
      variants = {
        orig,
        big: variant(0x160703, 0xffdfbf),
        bossShield: variant(0x041526, 0xbdf6ff),
        armor: variant(0x522308, 0xffc7a6),
        guard: variant(0x094064, 0x7effff),
        scar: variant(0x230602, 0x614851),
      }
      sets.set(orig, variants)
    }
    sets.set(face, variants)
    bank = variants
  }
  face.material =
    !calm && a.flash > 0.032
      ? a.big
        ? a.guarded
          ? bank.bossShield
          : bank.big
        : a.guarded
          ? bank.guard
          : bank.armor
      : a.cracked
        ? bank.scar
        : bank.orig
  if (a.flash && !calm && !a.big) m.position.z -= a.flash * 4.2
}
