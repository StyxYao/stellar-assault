import { ashField } from './ash.js'
import * as T from 'three'
import { scaleAt } from './sim.js'
// Recycling pools avoid uploading new shock meshes and metal fragments on every hit.
export function debrisField(world) {
  const vapor = ashField(world)
  const group = new T.Group()
  world.add(group)
  const metal = new T.MeshStandardMaterial({
    color: 0x655254,
    roughness: 0.26,
    metalness: 0.68,
    emissive: 0x3f1002,
  })
  const shard = new T.InstancedMesh(new T.OctahedronGeometry(1), metal, 280)
  shard.frustumCulled = false
  shard.count = 0
  group.add(shard)
  const dummy = new T.Object3D(),
    queue = []
  const plane = new T.PlaneGeometry(2, 2)
  const waves = Array.from({ length: 18 }, () => {
    const m = new T.Mesh(
      plane,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: { age: { value: 1 }, tint: { value: new T.Color() } },
        vertexShader:
          'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 p;uniform vec3 tint;uniform float age;
    void main(){
      float r=length(p),a=atan(p.y,p.x);
      float n=.55*sin(a*19.+age*4.)+.24*sin(a*31.-age*13.)+.21*sin(a*62.+age*8.);
      float front=.10+.76*sqrt(age)+n*.033;
      float glow=.016/(.018+abs(r-front))*(.8+.3*n);
      float burst=exp(-r*(5.+age*8.))*3.2;
      float streak=exp(-abs(p.y)*108.-abs(p.x)*3.2)*3.5;
      float hot=(streak+burst)*pow(1.-age,4.);
      gl_FragColor=vec4(tint*glow*(1.-age)+mix(tint,vec3(1.),.58)*hot,1.-smoothstep(.81,1.,r));
      #include <colorspace_fragment>
    }`,
      }),
    )
    m.visible = false
    group.add(m)
    return { m, age: 1 }
  })
  let rotor = 0,
    kick = 0
  return {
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
      w.life = hit ? 0.145 : light ? 0.47 : 0.64
      w.radius = f * (hit ? (a.critical ? 1.8 : 1.24) : a.big ? 13 : a.heavy ? 5.1 : light ? 4.9 : 3.14)
      if (settings.calm) w.radius *= 0.66
      w.m.position.set(x, y, z)
      w.m.visible = true
      w.m.material.uniforms.tint.value.set(light || a.guarded ? 0x51efff : a.critical ? 0xffda73 : 0xff7428)
      if (burst) {
        if (settings.quality && !settings.calm && k === 'explode') vapor.add(a, f)
        const size = f * (a.big ? 2.24 : a.heavy ? 1.37 : 0.78)
        for (
          let j = 0;
          j < (a.big ? 53 : a.heavy ? 18 : 9) * (settings.quality && !settings.calm ? 1 : 0.42);
          j++
        ) {
          const angle = Math.random() * Math.PI * 2,
            v = size * (5 + 11 * Math.random())
          queue.push({
            x,
            y,
            z,
            vx: Math.cos(angle) * v,
            vy: Math.sin(angle) * v,
            vz: (Math.random() - 0.28) * v,
            life: 0.38 + Math.random() * 0.68,
            age: 0,
            size: size * (0.074 + Math.random() * 0.153),
            r: angle,
          })
        }
        if (queue.length > 280) queue.splice(0, queue.length - 280)
      }
      if (settings.shake && !settings.calm)
        kick = Math.max(kick, hit ? 0.12 : light ? 1.04 : a.big ? 1.42 : 0.32)
    },
    draw(dt, camera, hide) {
      vapor.draw(dt, hide)
      if (hide) {
        queue.length = 0
        kick = 0
      }
      group.visible = !hide
      for (const w of waves) {
        if (hide || w.age >= 1) {
          w.age = 1
          w.m.visible = false
          continue
        }
        w.age = Math.min(1, w.age + dt / w.life)
        w.m.material.uniforms.age.value = w.age
        w.m.quaternion.copy(camera.quaternion)
        w.m.scale.setScalar(w.radius)
      }
      let index = 0
      for (const a of queue) {
        a.age += dt
        if (a.age >= a.life) continue
        const d = (1 - Math.exp(-a.age * 2.2)) * 0.455,
          r = a.size * (1 - a.age / a.life)
        dummy.position.set(a.x + a.vx * d, a.y + a.vy * d, a.z + a.vz * d)
        dummy.rotation.set(a.r + 9 * a.age, a.r * 3 + a.age * 5, a.age * 7)
        dummy.scale.set(r * 0.53, r, r * 1.66)
        dummy.updateMatrix()
        shard.setMatrixAt(index, dummy.matrix)
        queue[index++] = a
      }
      queue.length = index
      shard.count = index
      shard.instanceMatrix.needsUpdate = true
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
