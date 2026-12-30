// Distant combat is scenery. Every pose is sampled on the campaign clock,
// including debris and tracer endpoints, so seeking and rejoining are safe.
import * as T from 'three'
import { Kit, freighter } from './models.js'
import { bend33 } from './corridor33.js'
import { reprise43 } from './reprise43.js'
import { echoHull43 } from './echoHull43.js'
import { fleet41 } from './fleet41.js'
import { show39 } from './spectacle39.js'
import { epochStage40 } from './epoch40.js'
import { epoch40, spectacle39, incident37, ease36 } from './transit36.js'
const { sin, cos, PI } = Math
const tau = PI * 2
const ember = 0xff822f,
  arc = 0x7ce5ff,
  ice = 0xb993ff

function frigate() {
  const k = new Kit()
  k.shell(0x425677, [
    [-8, 0.07, 0, 0.1],
    [-4, 1.35, 0.21, 0.67],
    [2, 1.8, 0.2, 1.15],
    [6, 1.4, 0.2, 0.84],
  ])
  for (const side of [-1, 1]) {
    k.plate(
      0x74869d,
      [
        [side * 0.74, -4],
        [side * 4.6, 3],
        [side * 4.25, 4],
        [side * 0.7, 3],
      ],
      -0.1,
      0.48,
    )
    k.box(0x152843, side * 2.21, 0.2, 1.7, 1.13, 1.26, 7.2)
    k.pipe(arc, side * 2.21, 0.2, 5.34, 0.48, 0.41, 0.32, true)
    k.box(0x87d2ff, side * 2.84, 0.37, 1.32, 0.13, 0.16, 5.7, 0, true)
    for (let i = 0; i < 10; i++) {
      k.box(0xb2b2b4, side * 1.25, 0.65, -3 + i * 0.75, 0.86, 0.52, 0.62)
      k.box(i % 3 ? arc : ember, side * 1.72, 0.68, -3 + i * 0.75, 0.04, 0.12, 0.41, 0, true)
    }
  }
  k.box(0x40547a, 0, 1.35, 2.3, 1.2, 1.3, 2.7)
  k.box(0xffefa7, 0, 1.87, 2, 1.34, 0.16, 2.31, 0, true)
  return k.done()
}

// Displace by position, not vertex index, to keep the unindexed hull closed.
function basalt38() {
  const geo = new T.IcosahedronGeometry(1, 1),
    p = geo.attributes.position
  const tint = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const seam = sin(4 * x + 7 * y + 2 * z) * sin(6 * y - 5 * z)
    const r = 0.88 + 0.15 * seam + 0.12 * sin(3 * x - 4 * z)
    p.setXYZ(i, x * r, y * r, z * r)
    const ash = 0.45 + 0.21 * seam
    tint.set([ash + 0.36 * Math.max(0, -seam), ash, ash], i * 3)
  }
  geo.setAttribute('color', new T.BufferAttribute(tint, 3))
  geo.computeVertexNormals()
  return geo
}

export function theatre37(world) {
  const root = new T.Group()
  root.visible = false
  world.add(root)
  const mats = [],
    dummy = new T.Object3D(),
    tone = new T.Color(),
    origin = new T.Vector3(),
    end = new T.Vector3(),
    direction = new T.Vector3(),
    axis = new T.Vector3(0, 0, 1)
  function pool(geo, mat, n) {
    const m = new T.InstancedMesh(geo, mat, n)
    m.count = 0
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(m)
    mats.push(m)
    return m
  }
  // Add radiance to the transparent canvas. A spent tracer must not
  // continue writing opaque black into the CSS sky underneath.
  const luminous = {
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
  }
  const lit = new T.MeshBasicMaterial({
    transparent: true,
    ...luminous,
    depthWrite: false,
    fog: false,
  })
  const shade = new T.MeshStandardMaterial({ metalness: 0.61, roughness: 0.43, flatShading: true })
  const basalt = shade.clone()
  basalt.vertexColors = true
  basalt.metalness = 0.19
  basalt.roughness = 0.87
  const rock = pool(basalt38(), basalt, 100)
  const plate = pool(new T.BoxGeometry(1, 1, 1), shade, 156)
  const shard = pool(new T.OctahedronGeometry(1), shade, 84)
  rock.name = 'fleet41/rock'
  plate.name = 'fleet41/panel'
  shard.name = 'fleet41/shard'
  const ray = pool(new T.BoxGeometry(1, 1, 1), lit, 226)
  const wheel = pool(new T.TorusGeometry(1, 0.014, 4, 64), lit, 40)
  // A soft optically thin shock cloud with a hot core. One batch covers
  // hull breaches, engine trails, and the last converging salvo.
  const fire = pool(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      ...luminous,
      depthWrite: false,
      vertexShader: `
      varying vec3 tint;
      varying vec2 uv38;
      void main(){
        vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        c.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        uv38=position.xy;
        tint=instanceColor;
        gl_Position=projectionMatrix*c;
      }`,
      fragmentShader: `
      varying vec3 tint;
      varying vec2 uv38;
      void main(){
        float r2=dot(uv38,uv38);
        float w=max(0.,1.-r2);
        gl_FragColor=vec4(tint,w*w/(1.+7.*r2));
      }`,
    }),
    84,
  )
  function flare(x, y, z, width, height, color, energy) {
    pose(fire, x, y, z, width, height, 1)
    colour(fire, color, energy)
  }
  let hull, ark
  function batch(model, n, label) {
    return model.children.map((m) => {
      const mesh = pool(m.geometry, m.material, n)
      if (label) mesh.name = 'fleet41/' + label
      return mesh
    })
  }
  function pose(m, x, y, z, w, h, d, ax = 0, ay = 0, az = 0) {
    dummy.position.set(x, y, z)
    bend33(dummy.position)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(ax, ay, az)
    dummy.updateMatrix()
    if (Array.isArray(m)) for (const part of m) part.setMatrixAt(part.count++, dummy.matrix)
    else m.setMatrixAt(m.count++, dummy.matrix)
  }
  function colour(m, c, gain = 1) {
    m.setColorAt(m.count - 1, tone.set(c).multiplyScalar(gain))
  }
  function beam(x, y, z, X, Y, Z, r, c, glow = 1) {
    bend33(origin.set(x, y, z))
    bend33(end.set(X, Y, Z))
    direction.subVectors(end, origin)
    dummy.position.lerpVectors(origin, end, 0.5)
    dummy.scale.set(r, r, direction.length())
    dummy.quaternion.setFromUnitVectors(axis, direction.normalize())
    dummy.updateMatrix()
    ray.setMatrixAt(ray.count++, dummy.matrix)
    colour(ray, c, glow)
  }
  function blast(x, y, z, age, k, fade, n) {
    if (age < 0 || age > 3.7) return
    const life = fade * (1 - ease36(age / 3.7))
    const r = (1 - Math.exp(-age * 6)) * k * life
    const flash = life * Math.exp(-age * 3)
    flare(x, y, z + 4, k * 3.8, k * 2.7, 0xffc477, 1.8 * flash)
    flare(x, y, z + 5, k * 5, k * 0.31, 0xffeccc, 2 * flash)
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4 + age * 0.41,
        d = r * (0.41 + j * 0.13),
        s = r * (1.6 + 0.6 * sin(j * 1.2))
      flare(
        x + cos(a) * d,
        y + sin(a) * d + age * 3,
        z + 2 + j * 0.62,
        s,
        s * 0.95,
        j % 3 ? ember : 0xffc07a,
        life * (0.86 + 0.36 * cos(j + age * 8)) * Math.exp(-age * 0.91),
      )
    }
    const radius = k * (0.24 + 2.67 * (1 - Math.exp(-age * 3.1)))
    pose(wheel, x, y, z, radius, radius, radius, 0.32, 0.21)
    colour(wheel, ember, flash)
    for (let j = 0; j < n; j++) {
      const a = j * 2.399,
        radius = (1 - Math.exp(-age * 0.76)) * k * (1.55 + (j % 5) * 0.62)
      const px = x + radius * cos(a) * 0.71 + Math.sign(x) * radius * 0.32,
        py = y + radius * sin(a) + age * age * 0.73,
        pz = z + (j % 5) + age * 3
      pose(plate, px, py, pz, 0.42 * life, 0.29 * life, 1.3 * life, a, age * (j % 8), a)
      colour(plate, j % 2 ? 0x765345 : 0x495365)
      beam(px, py, pz, px - cos(a) * 1.91, py - sin(a) * 1.91, pz - 0.6, 0.119 * life, ember, life)
    }
  }
  const exposure = echoHull43({pool,pose,colour,luminous,beam,flare})
  const engage = fleet41({ batch, pose, beam, flare, blast, wheel, colour, plate })
  const act40 = epochStage40({ pool, pose, colour, beam, flare, blast, rock, shard, wheel })
  const act39 = show39({ pose, colour, beam, flare, blast, rock, plate, shard, wheel })
  return (j, g, calm, quality, aspect = 16 / 9) => {
    const epoch = !calm && quality ? epoch40(g) : null
    const moment = !calm && quality ? spectacle39(g) : null
    const cue = !calm && quality ? incident37(j, g) : null
    root.visible = !!epoch || !!moment || (!!cue && cue.fade > 0)
    if (!root.visible) return
    hull ??= batch(frigate(), 38, 'escort')
    for (const m of mats) m.count = 0
    const high = quality === 2
    // Fit the entire miniature around its bent depth plane. Do not squeeze
    // only the X axis: this would flatten the clock and the fracture rings.
    const fit = moment || epoch ? Math.max(0.47, Math.min(1, 0.26 + 0.51 * aspect)) : 1
    root.scale.setScalar(fit)
    if (fit < 1) {
      bend33(root.position.set(0, 0, epoch?.z ?? -53 + 2 * moment.age)).multiplyScalar(1 - fit)
    } else root.position.set(0, 0, 0)
    // The skyline enters and leaves beyond the vertical frustum as one
    // continuous object. Hull, planet, rigging, lights keep their proportions.
    const shot = moment || epoch
    if (epoch && (epoch.stage===2 || (epoch.stage!==3 && epoch.leg===1))) {
      // One continuous pass. Preserve physical radii, start beyond the far
      // plane and clear the camera with the last ring behind us. Correct
      // the bend only up to the cockpit, never wrap it around behind us.
      const t=epoch.age
      const dz=epoch.stage===4 ? 8*t+1.15*Math.min(t,0)**3+.78*Math.max(t-1,0)**3 :
        18*t+Math.min(t,0)**3+.28*Math.max(t,0)**3
      const before=bend33(origin.set(0,0,epoch.z))
      const after=bend33(end.set(0,0,Math.min(0,epoch.z+dz)))
      root.position.addScaledVector(after.sub(before),fit)
      root.position.z=dz*fit+(1-fit)*epoch.z
    } else if (shot) {
      // Docking cranes, falling ice and the rewind have different axes
      // of motion. The fifth chapter deliberately retraces the entry.
      const drift = 208 * (1 - shot.fade) ** 2
      const bank = shot.age < 0 || shot.stage === 4 ? 1 : -1
      const bearing = [0.39, 0.18, 1.18, 0.84, 0.67][shot.stage]
      root.position.x += shot.side * Math.sin(bearing) * drift
      root.position.y += bank * Math.cos(bearing) * drift
    }
    if (epoch) {
      act40(epoch, high, hull)
      flush()
      return
    }
    if (moment) {
      act39(moment, high, hull)
      flush()
      return
    }
    const { index, t, fade, leg } = cue
    if ((index === 3 || index === 8) && !ark) ark = batch(freighter(), 6, 'ark')
    // The violet spires, lava belts and folded clocks are tied to the local
    // lane tangent. No scenery crosses the playable corridor.
    if (j.active) {
      const count = high ? 32 : 18
      for (let n = 0; n < count; n++) {
        const s = n % 2 ? -1 : 1,
          phase = n * 2.399
        // Foreground solids occupy the first 65 units. Preserve the apparent
        // angular size and speed as they cross the camera, and leave space
        // behind the last crystal for the fleet's banking wings.
        const track = 18 + ((n * 43.14 + 5000 - t * (leg ? 37 : 24)) % 135)
        const depth = 18 + (track - 18) * 0.35
        const lens = (depth + 23) / (track + 23)
        const radius = (21 + 5 * cos(phase) * sin(n * 2) + track * 0.185) * lens
        const scale = fade * ease36((track - 18) / 22) * ease36((153 - track) / 22)
        const h = (3.3 + 1.92 * sin(n * 5)) * lens
        const px = s * (radius + 285 * (1 - scale) ** 2),
          py = 16 * sin(phase + 0.23 * t) * lens
        if (index === 1 || index === 6) {
          const a = index === 1 ? sin(phase) * 0.56 : 0.32 * t + phase
          pose(shard, px, py, -depth, h * 0.59, h * 3.1, h * 0.44, 0.13, 0.16, a)
          colour(shard, index === 1 ? 0x874ff3 : 0x3ed9c8)
          if (n % 2 === 0)
            beam(
              px + h * sin(a) * 3,
              py - h * cos(a) * 3,
              -depth,
              px - h * sin(a) * 3,
              py + h * cos(a) * 3,
              -depth,
              0.16 * scale,
              index === 1 ? ice : arc,
            )
          if (index === 6 && n % 6 === 0) {
            let X = px,
              Y = py
            for (let b = 1; b <= 8; b++) {
              const dx = px + s * 3 * sin(b * 78 + t * 21),
                dy = py + 2 * b
              beam(X, Y, -depth, dx, dy, -depth, 0.18 * scale, arc, 0.4 + 0.34 * cos(t * 7 + phase))
              X = dx
              Y = dy
            }
          }
        } else if (index === 2 || index === 7) {
          const drift = index === 7 ? 14 * sin(t * 0.65 + phase) : 0
          pose(rock, px, py + drift, -depth, h * 0.86, h * 0.69, h, 0.45 * t, phase, 0.2 * t)
          colour(rock, index === 2 ? 0x9e5430 : 0x4d3a44)
          if (index === 7 || n % 3 === 0) {
            const dy = index === 7 ? -h * 2.33 * cos(t * 0.65 + phase) : 0
            beam(
              px,
              py + drift,
              -depth,
              px + 0.4,
              py + drift + dy,
              -depth - h * 4.7,
              0.37 * scale,
              ember,
              0.7,
            )
            if (high) flare(px, py + drift, -depth, h * 2.2, h * 2.2, ember, 0.82)
          }
        } else if (index === 0 || index === 5) {
          // Parallel ranks of lit collector wings shear into a rolling scrap field.
          const roll = leg ? t * 0.47 + phase : s * 0.18
          const size = leg ? h : h * 0.91
          const u = cos(roll),
            v = sin(roll)
          pose(plate, px, py, -depth, size * 1.47, size * 0.19, size * 3.2, 0, 0, roll)
          colour(plate, leg ? 0x755445 : 0x405e80)
          for (const sign of [-1, 1]) {
            const dx = sign * size * 0.68 * u,
              dy = sign * size * 0.68 * v
            beam(
              px + dx,
              py + dy,
              -depth + size * 1.6,
              px + dx,
              py + dy,
              -depth - size * 1.6,
              0.14 * scale,
              leg ? ember : arc,
              0.65,
            )
          }
          if (high)
            for (const sign of [-1, 1]) {
              pose(
                plate,
                px,
                py,
                -depth + sign * size * 0.92,
                size * 1.7,
                size * 0.26,
                size * 0.14,
                0,
                0,
                roll,
              )
              colour(plate, leg ? 0xc19061 : 0x8296a3)
            }
        }
      }
      if (index === 4 || index === 9) {
        const layers = index === 4 ? 3 : 6
        for (let n = 0; n < layers; n++) {
          const dir = n % 2 ? -1 : 1,
            angle = dir * t * 0.27 + n * 0.57
          const radius = 24 + n * (leg ? 2.15 : 5) + 3 * cos(t * 0.64 + n) + 192 * (1 - fade) ** 2
          const Z = -31 - n * 10
          pose(wheel, 0, 0, Z, radius, radius, radius, 0.09 * dir, 0.18 * cos(angle), angle)
          colour(wheel, n % 2 ? ice : 0xffcd84, 0.29 * fade)
          for (let b = 0; b < 16; b++) {
            const a = angle + (tau * b) / 16,
              c = cos(a),
              s = sin(a),
              r = radius * (b % 4 ? 0.95 : 0.84)
            beam(
              r * c,
              r * s,
              Z,
              radius * c,
              radius * s,
              Z,
              (b % 4 ? 0.14 : 0.51) * fade,
              n % 2 ? ice : 0xffd789,
              0.85,
            )
          }
          if (index === 9) {
            for (let b = 0; b < 4; b++) {
              const a = angle + (tau * b) / 4,
                k = 0.46 + (n % 2) * 0.1
              const X = radius * cos(a),
                Y = radius * sin(a)
              pose(hull, X, Y, Z, k, k, k, angle, 1.2, a)
              if (high) {
                pose(wheel, X, Y, Z, 5.4, 5.4, 5.4, 0.4 * dir, angle * 0.6, a)
                colour(wheel, n % 2 ? ice : 0xffcd84, 0.31 * fade)
              }
            }
          }
        }
      }
    }
    const cut = !j.active && reprise43(g)
    if (cut) {
      cue.t = cut.local
      cue.reprise = true
    }
    engage(cue, j, high, hull, ark, aspect)
    if (cut?.strength > 0) exposure(cut, high, (t, output) =>
      engage({...cue, t}, j, high, hull, ark, aspect, output))
    flush()
  }
  function flush() {
    for (const m of mats) {
      m.visible = m.count > 0
      if (!m.visible) continue
      for (const attr of [m.instanceMatrix, m.instanceColor]) {
        if (!attr) continue
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, m.count * attr.itemSize)
        attr.needsUpdate = true
      }
    }
  }
}

export { incident37 }
