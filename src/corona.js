import { skyMap } from './backdrop42.js'
import * as T from 'three'
import { objective } from './orbit.js'
const { sin, cos, PI } = Math,
  V = (...n) => new T.Vector3(...n)
export function makeCorona(world, ship, drone, arch, flare, carrier, rock, backdrop) {
  const zone = new T.Group(),
    live = new Map(),
    active = new Set()
  const add = (m) => {
    zone.add(m)
    return m
  }
  const track = (k, create) => {
    if (!live.has(k)) live.set(k, add(create()))
    active.add(k)
    return live.get(k)
  }
  world.add(zone)
  const dome = skyMap(backdrop)
  dome.wrapS = T.MirroredRepeatWrapping
  dome.repeat.x = 2
  dome.colorSpace = T.SRGBColorSpace
  const sky = add(
    new T.Mesh(
      new T.SphereGeometry(370, 80, 48),
      new T.MeshBasicMaterial({ map: dome, color: 0x686785, side: T.BackSide, fog: false }),
    ),
  )
  const stars = new T.BufferGeometry(),
    xyz = []
  for (let i = 0; i < 3800; i++) {
    const a = i * 2.39996,
      r = 1 - (2 * i) / 3800,
      l = 293 * Math.sqrt(1 - r * r)
    xyz.push(l * cos(a), r * 293, l * sin(a))
  }
  stars.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  const dust = add(new T.Points(stars, new T.PointsMaterial({ color: 0xe2eaff, size: 0.45, fog: false })))
  const orb = add(
    new T.Mesh(
      new T.SphereGeometry(56, 72, 48),
      new T.ShaderMaterial({
        uniforms: { clock: { value: 0 } },
        vertexShader:
          'varying vec3 n;varying vec3 v;void main(){n=normal;v=(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(v,1.);}',
        fragmentShader: `varying vec3 n;varying vec3 v;uniform float clock;
 void main(){
 vec3 p=normalize(n);
 float a=p.y+.12*sin(p.x*4.+p.z*2.)+.035*cos(p.z*9.+clock*.2);
 float v1=sin(21.*a+1.9*sin(23.*a+p.z*5.))*.5+.5;
 float w=.74+.26*sin(a*122.+2.*cos(33.*p.x)+clock*.32);
 float edge=1.-abs(dot(normalize(cross(dFdx(v),dFdy(v))),normalize(v)));
 float day=smoothstep(-.73,.68,dot(p,vec3(-.91,.39,.15)));
 vec3 rgb=mix(vec3(.009,.021,.045),mix(vec3(.06,.14,.22),vec3(.61,.44,.31),v1*w),day)+vec3(.13,.52,.98)*pow(edge,3.);
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
 }`,
      }),
    ),
  )
  const rings = []
  for (let j = 0; j < 7; j++) {
    const m = add(
      new T.Mesh(
        new T.RingGeometry(68 + j * 5, 68 + j * 5 + [3, 0.45, 0.61, 3, 2.5, 0.2, 1][j], 160),
        new T.MeshBasicMaterial({
          color: j % 2 ? 0xffce91 : 0xade3ff,
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.46,
          fog: false,
        }),
      ),
    )
    m.rotation.set(1.31, 0.04, -0.21, 'ZXY')
    rings.push(m)
  }
  const sun = add(flare(0xffb478, 138)),
    core = add(flare(0xffedd0, 58))
  const stone = add(
    new T.InstancedMesh(rock, new T.MeshStandardMaterial({ color: 0x60697b, roughness: 0.85 }), 205),
  )
  const tmp = new T.Object3D()
  for (let j = 0; j < 205; j++) {
    const a = j * 2.4,
      r = 123 + 58 * sin(j * 1.45)
    tmp.position.set(
      cos(a) * r,
      (-30 + 14 * sin(j * 3.58) + 0.16 * r * cos(a)) * (j % 3 ? -1 : 1),
      r * sin(a),
    )
    tmp.rotation.set(j, j * 0.62, j * 0.024)
    tmp.scale.setScalar(0.4 + 2 * (0.5 + 0.5 * cos(j * 6.78)) ** 2)
    tmp.updateMatrix()
    stone.setMatrixAt(j, tmp.matrix)
  }
  const towers = Array.from({ length: 3 }, (_, i) => add(arch(i)))
  const ark = add(carrier())
  ark.position.set(-54, -28, -33)
  ark.rotation.y = 1.18
  const cyan = new T.MeshBasicMaterial({ color: 0x82fbff })
  const gold = new T.MeshBasicMaterial({ color: 0xffbc57 })
  const ringGeo = new T.TorusGeometry(11, 0.16, 8, 80)
  const units = [0, 1, 2, 3].map(drone)
  const bullet = new T.CapsuleGeometry(0.1, 1.3, 3, 5).rotateX(PI / 2)
  const red = new T.MeshBasicMaterial({ color: 0xff6444 })
  const side = V(),
    up = V(),
    fwd = V(),
    aim = V()
  const trails = Array.from({ length: 2 }, () => {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(84), 3))
    const line = add(
      new T.Line(geo, new T.LineBasicMaterial({ color: 0x4deaff, transparent: true, opacity: 0.75 })),
    )
    line.frustumCulled = false
    return line
  })
  zone.visible = false
  return {
    zone,
    draw(g, camera, settings) {
      active.clear()
      const o = g.orbit,
        p = g.team[0],
        t = o.time,
        pos = o.pos
      zone.visible = true
      sky.position.copy(pos)
      dust.position.copy(pos)
      orb.position.copy(pos).add(V(-112, 28, -178))
      orb.material.uniforms.clock.value = t
      for (const m of rings) m.position.copy(orb.position)
      sun.position.copy(pos).add(V(126, 40, -192))
      core.position.copy(sun.position)
      const hero = track('p' + p.code, () => ship(p.code))
      hero.position.copy(pos)
      hero.rotation.set(o.pitch, -o.yaw, -o.turn * 0.55 + (p.roll ? p.dir * p.roll * 4 * PI : 0), 'YXZ')
      for (const part of hero.children) {
        if (part.name === 'foil')
          part.rotation.x = 0.08 + 0.67 * Math.max(0, 1 - o.speed / 13) + o.turn * part.position.x * 0.21
        if (part.name === 'port') part.scale.setScalar(p.fire > 0.055 ? 0.64 : 0.08)
        if (part.geometry?.type === 'ConeGeometry') {
          part.scale.y = 0.43 + o.speed * 0.028
          part.position.z = 1.62 + 0.85 * part.scale.y
        }
      }
      side.set(cos(o.yaw), 0, sin(o.yaw))
      fwd.set(sin(o.yaw) * cos(o.pitch), sin(o.pitch), -cos(o.yaw) * cos(o.pitch))
      up.crossVectors(side, fwd)
      const wide = Math.min(1, camera.aspect / 1.5)
      const sx = [2.67, -2.67, 0.25, 0][settings.view]
      camera.position
        .copy(pos)
        .addScaledVector(fwd, -10.8 / wide)
        .addScaledVector(up, settings.view === 2 ? 6 : 3.37)
        .addScaledVector(side, sx * wide)
      camera.lookAt(aim.copy(pos).addScaledVector(fwd, 25).addScaledVector(up, 1.41))
      camera.fov = 60 + (settings.calm ? 0 : Math.min(1, o.drive * 3) * 10)
      if (!settings.calm) camera.rotateZ(0.054 * o.turn)
      for (let j = 0; j < 2; j++) {
        const line = trails[j],
          arr = line.geometry.attributes.position
        const start = V(0.65 * (j ? 1 : -1), 0, 1.65).applyQuaternion(hero.quaternion)
        for (let i = 0; i < o.trail.length; i++) {
          const v = o.trail[i]
          arr.setXYZ(i, v.x + start.x, v.y + start.y, v.z + start.z)
        }
        arr.needsUpdate = true
        line.geometry.setDrawRange(0, o.trail.length)
      }
      for (const [i, b] of o.beacons.entries()) {
        const tower = towers[i]
        tower.position.copy(b.pos)
        tower.rotation.set(i * 0.24, i * 2 + t * 0.055, t * 0.14)
        tower.scale.setScalar(0.76)
        const ring = track(b, () => new T.Mesh(ringGeo, cyan))
        ring.position.copy(b.pos)
        ring.lookAt(camera.position)
        ring.material = b.capture < 1 ? cyan : gold
        ring.scale.setScalar(1 - 0.79 * b.capture)
      }
      if (o.mode)
        for (const gate of o.gates) {
          const m = track(gate, () => new T.Mesh(ringGeo, gate.id === 102 ? gold : cyan))
          m.position.copy(gate.pos)
          m.lookAt(camera.position)
          for (let i = 1; i < 5; i++) {
            const r = track(gate.name + i, () => m.clone())
            r.quaternion.copy(m.quaternion)
            r.position.copy(m.position)
            r.translateZ(-i * 3)
            r.scale.setScalar(1 - i * 0.1)
          }
        }
      for (const a of o.mobs)
        if (a.hp > 0) {
          const m = track(a, () => units[a.id % 4].clone())
          m.position.copy(a.pos)
          m.lookAt(pos)
          m.rotateZ(sin(t * 1.44 + a.id) * 0.6)
          m.scale.setScalar(a.flash ? 1.45 : 1.15)
        }
      for (const b of o.bolts) {
        if (!b.enemy) continue
        const m = track(b, () => {
          const m = new T.Mesh(bullet, b.enemy ? red : cyan)
          m.add(flare(b.enemy ? 0xff410c : 0x66eaff, b.enemy ? 2.4 : 1.65))
          return m
        })
        m.position.copy(b.pos)
        m.lookAt(aim.copy(b.pos).add(b.v))
      }
      for (const f of o.fx) {
        const large = f.k === 'explode',
          u = f.age / (large ? 0.94 : 0.32)
        if (u >= 1) continue
        const m = track(f, () => flare(large ? 0xff812c : f.k === 'impact' ? 0xffedbf : 0x59ffff, 1))
        m.position.copy(f.pos)
        m.scale.setScalar((large ? 17 : 4) * (1 - u) ** 2)
        if (large) {
          const wave = track(f.pos, () => new T.Mesh(ringGeo, gold))
          wave.position.copy(f.pos)
          wave.lookAt(camera.position)
          wave.scale.setScalar(Math.sqrt(u) * 0.73)
          for (let j = 0; j < 12; j++) {
            const r = track('spark' + o.fx.indexOf(f) + '-' + j, () => new T.Mesh(bullet, j % 2 ? red : gold))
            r.position
              .copy(f.pos)
              .addScaledVector(V(cos(j * 2.4), sin(j * 2.4), sin(j * 31)), (3 + j * 0.55) * Math.sqrt(u))
            r.lookAt(f.pos)
            r.scale.setScalar(1 - u)
          }
        }
      }
      for (const [k, m] of live)
        if (!active.has(k)) {
          zone.remove(m)
          live.delete(k)
        }
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const plot = (obj) => {
        const a = obj.pos.clone().sub(pos)
        const rel = obj.pos.clone().project(camera)
        const visible = a.dot(fwd) > 0 && Math.abs(rel.x) < 0.9 && Math.abs(rel.y) < 0.79
        const angle = Math.atan2(-a.dot(up), a.dot(side))
        return {
          x: visible ? 0.5 + rel.x * 0.5 : 0.5 + 0.42 * cos(angle),
          y: visible ? 0.5 - rel.y * 0.5 : 0.5 + 0.335 * sin(angle),
          visible,
          angle,
          d: Math.round(a.length() * 4),
        }
      }
      o.points = [
        ...(o.mode ? o.gates : o.beacons.filter((b) => b.capture < 1)),
        ...o.mobs.filter((a) => a.hp > 0),
      ].map((a) => ({ ...a, ...plot(a) }))
      o.to = objective(o)?.id
      o.threat = o.bolts.some((b) => b.enemy && b.pos.distanceTo(pos) < 18)
    },
  }
}
