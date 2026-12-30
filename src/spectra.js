import { bend33 } from './corridor33.js'
import { ionBank } from './ion19.js'
import { phaseBank } from './phase29.js'
import { missileRack } from './missile19.js'
import * as T from 'three'
import { adjust, firingPlane } from './rosette.js'
import { scaleAt } from './sim.js'
import { forceShieldMax } from './arsenal.js'
// Beam strips face the eye, but depth-test at the two real endpoints. All friendly tracers share one draw.
const stripPoint = new T.Vector3()
const V = () => new T.Vector3(),
  pi = Math.PI,
  { sin, cos } = Math
const boltLength = [5.7, 4.2, 5.1]
const boltRadius = [0.33, 0.44, 0.39]
const shades = [0x11cdff, 0xff9814, 0xcb3cff]
const blend = {
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
  forceSinglePass: true,
}
function strips(root) {
  const cap = 3072,
    geo = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(1, 1)
  geo.setIndex(quad.index)
  geo.setAttribute('position', quad.attributes.position)
  const attr = (id, n) => {
    let a = new T.InstancedBufferAttribute(new Float32Array(cap * n), n).setUsage(T.DynamicDrawUsage)
    geo.setAttribute(id, a)
    return a
  }
  const A = attr('startPos', 3),
    B = attr('endPos', 3),
    data = attr('params', 4)
  const mat = new T.ShaderMaterial({
    ...blend,
    uniforms: { clock: { value: 0 } },
    vertexShader: `attribute vec3 startPos,endPos;attribute vec4 params;
 varying vec2 v;varying vec3 spec;
 void main(){
 vec4 a=viewMatrix*vec4(startPos,1.),b=viewMatrix*vec4(endPos,1.);
 vec2 d=b.xy*a.z-a.xy*b.z;
 vec2 u=normalize(d+vec2(.00001));
 vec4 p=mix(a,b,position.x+.5);
 float r=params.x;
 p.xy+=vec2(-u.y,u.x)*position.y*2.*r;
 // Keep a visible nose when aiming straight down the camera axis.
 if(params.y<3. || (params.y>=6. && params.y<9.) || params.y>=15.)p.xy-=u*position.x*r;
 gl_Position=projectionMatrix*p;v=vec2(position.x+.5,position.y*2.);spec=params.yzw;
 }`,
    fragmentShader: `varying vec2 v;varying vec3 spec;uniform float clock;
 float g(float d){return exp(-d*d);}
 void main(){
 float x=v.x,y=abs(v.y),kind=mod(spec.x,3.),boost=spec.y;
 vec3 col=kind<.5?vec3(.013,.58,1.):kind<1.5?vec3(1.,.32,.011):vec3(.6,.042,1.);
 float a=0.,core=0.;
 // 15..17 flying sparks, 12..14 missile engines, 9..11 clone lasers.
 if(spec.x>=15.){
 float bead=g((x-.76)*7.5);
 float taper=y/(.095+.21*x+.12*bead);
 a=(x+.75*bead)*g(taper)*(1.-smoothstep(.8,1.,x));
 core=g(y*6.)*bead*(1.-smoothstep(.88,1.,x));
 col=mix(col*.62,col,x);
 }else if(spec.x>=12.){
 // Bright combustion chamber and a train of diminishing shock diamonds.
 // A pressure wave travels aft. The white nozzle stays anchored.
 float pulse=g(5.*fract(3.35*x+.25+clock*4.7)-2.5);
 float jet=g(y/(.08+.28*x+.12*pulse));
 col=mix(col,vec3(.18,.91,1.),(.21+.62*boost)*x);
 a=x*(.46*g(y*1.9)+jet*(.81+pulse));
 core=x*jet*(.86*pulse+.74*x)+g(y*3.)*g((x-.93)*9.);
 }else if(spec.x>=9.){
 col=vec3(.025,.98,.78);a=exp(-y*y*5.)*(.64+.17*cos(x*60.-clock*44.));
 core=exp(-y*y*90.)*.88;
 }else if(spec.x>=6.){
 // Fan rounds have hollow amber chevrons with a separate copper wake.
 col=mix(vec3(1.,.205,.012),vec3(1.,.035,.32),boost*.72);
 float vane=g((y-1.32*(.96-x))*10.)*smoothstep(.43,.68,x);
 float pin=g(y*6.)*g((x-.77)*6.);
 a=.72*x*g(y*3.)+vane+pin+boost*.59*g((y-1.3*(.73-x))*13.)*smoothstep(.21,.5,x);
 float wake=g((x-.34+.1*sin(clock*21.))*9.)*g(y*4.);
 core=pin+.39*vane+.38*wake;
 }else if(spec.x>=3.){
 float strength=mix(1.-boost,1.,x);
 a=(.57*exp(-y*y*6.)+.27*g((y-.32)*5.))*strength;
 core=exp(-y*y*65.)*.65*strength;
 }else{
 // Blue needle, gold sabot, violet fork. Keep space between adjacent rails.
 float fin=kind<.5?.42-.22*x:kind<1.5?max(.03,.4-abs(x-.7)*1.32):.77-.63*x;
 float lance=g(y*7.)*smoothstep(.12,.68,x);
 float rail=g((y-fin)*12.)*smoothstep(.08,.5,x)*(1.-smoothstep(.72,.95,x));
 float tip=g((x-.82)*10.)*g(y*3.);
 a=.42*x*g(y*2.4)+rail*(.73-.28*boost)+tip;
 float runner=g((x-.48+.15*sin(clock*19.))*13.);
 core=lance*.81+tip+.46*rail*runner;
 // Detached, chromatic vanes on reinforced rounds.
 if(boost>.1){
   float flare=g((y-1.42*(.97-x))*15.)*smoothstep(.36,.63,x);
   a+=.88*flare;
   col=mix(col,kind<.5?vec3(.32,.04,1.):vec3(1.,.05,.39),smoothstep(.19,.54,y));
 }
 }
 float fade=(spec.x<3. || (spec.x>=6. && spec.x<9.)) ? 1.-smoothstep(.88,1.,x) : 1.;
 vec3 hot=spec.x>=6. && spec.x<9. ? vec3(1.,.9,.32) : vec3(.77,.97,1.);
 vec3 color=(col*a+hot*core)*fade;
 float mask=clamp(max(color.r,max(color.g,color.b)),.001,1.);
 gl_FragColor=vec4(color/mask,spec.z*mask);
 #include <colorspace_fragment>
 }`,
  })
  const m = new T.Mesh(geo, mat)
  m.name = 'tracers34'
  m.renderOrder = -1
  m.frustumCulled = false
  root.add(m)
  let n = 0
  return {
    firstTip: () => m.visible ? Array.from(B.array.subarray(0,3)) : null,
    line(a, b, size, kind, boost = 0, opacity = 1) {
      if (n >= cap || opacity <= 0.001) return
      bend33(stripPoint.copy(a))
      A.setXYZ(n, stripPoint.x, stripPoint.y, a.z)
      bend33(stripPoint.copy(b))
      B.setXYZ(n, stripPoint.x, stripPoint.y, b.z)
      data.setXYZW(n++, size, kind, boost, opacity)
    },
    finish(t, calm) {
      mat.uniforms.clock.value = calm ? 0 : t
      m.visible = n > 0
      geo.instanceCount = n
      for (const attr of [A, B, data]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, n * attr.itemSize)
        attr.needsUpdate = true
      }
      n = 0
    },
  }
}
function shell() {
  const mat = new T.ShaderMaterial({
    ...blend,
    side: T.FrontSide,
    uniforms: { tone: { value: new T.Color() }, clock: { value: 0 }, power: { value: 0 } },
    vertexShader: `varying vec3 n,e,local;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;n=normalMatrix*normal;local=position;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n,e,local;uniform float power,clock;uniform vec3 tone;
 void main(){
 float rim=1.-abs(dot(normalize(n),normalize(e)));
 vec2 p=vec2(atan(local.z,local.x)*4.41,local.y*7.);
 vec2 b=vec2(1.,1.732);
 vec2 a=mod(p,b)-b*.5,d=mod(p+b*.5,b)-b*.5;
 vec2 q=abs(dot(a,a)<dot(d,d)?a:d);
 float edge=max(q.x,dot(q,vec2(.5,.866)));
 float sweep=exp(-abs(local.y+sin(clock*3.)) * 13.);
 float h=smoothstep(.44,.5,edge);
 float energy=.86*rim*rim+h*(.105+.4*rim)+sweep*(.08+.51*h);
 gl_FragColor=vec4(tone,energy*power);
 #include <colorspace_fragment>
 }`,
  })
  return new T.Mesh(new T.SphereGeometry(1, 52, 34), mat)
}
export function spectra(world) {
  const root = new T.Group(),
    ribbons = strips(root),
    ions = ionBank(root),
    phase = phaseBank(root),
    missiles = missileRack(root),
    a = V(),
    b = V(),
    origin = V()
  const shells = [shell(), shell()],
    bursts = Array.from({ length: 44 }, () => ({ life: 0 })),
    start = V(),
    end = V()
  let cursor = 0
  world.add(root)
  root.add(...shells)
  const induction = [null,null]
  function launch(k, o) {
    if (k === 'resonate') {
      induction[o.slot || 0] = { x:o.x, y:o.y, z:o.z, age:0 }
      return
    }
    if (o.orbit || !['bomb', 'force', 'phase', 'lance', 'impact'].includes(k)) return
    if (k === 'impact' && (o.round === undefined || o.guarded || o.ion)) return
    const z = o.z || 0,
      f = scaleAt(z)
    const e = bursts[cursor++ % bursts.length]
    e.k = k === 'bomb' || k === 'force' || k === 'phase' ? 'skill' : k
    e.x = o.x * f
    e.y = o.y * f
    e.z = -z + (o.big ? 2.53 : 0.67) * f * Number(k === 'impact')
    e.f = f
    e.type = o.round ?? o.type
    e.seed = cursor * 2.4
    e.critical = !!o.critical
    e.missile = o.missile
    e.t = 0
    e.life = k === 'impact' ? (o.missile ? 0.31 : 0.23) : k === 'lance' ? 0.38 : 0.86
  }
  function draw(g, t, dt, opt) {
    root.visible = !!g && g.phase === 'run' && !(g.entry > 0)
    if (!root.visible) {
      induction.fill(null)
      phase.finish(t, dt, 0, true, true)
      missiles.finish()
      for (const e of bursts) e.life = 0
      cursor = 0
      ribbons.finish(0, true)
      return
    }
    for (const s of shells) s.visible = false
    const line = ribbons.line,
      calm = opt.calm,
      dense = opt.quality > 0 && !calm
    const amp = calm ? 0.55 : g.team.length > 1 ? 0.76 : 1
    const o = g.orbit
    if (o) {
      for (const e of bursts) e.life = 0
      const kind = g.team[0].type
      for (const m of o.bolts)
        if (!m.enemy)
          line(a.copy(m.pos).addScaledVector(m.v, -Math.min(m.age, 0.054)), m.pos, 0.52, kind, 0, amp)
      if (o.pulse > 0) {
        const u = 1 - o.pulse / 0.85
        field(0, o.pos, 1 + 49 * u, kind, (1 - u) * amp * 1.4, t)
        wave(o.pos, 1 + 49 * Math.sqrt(u), kind, (1 - u) * amp, t)
      }
    } else {
      for (const m of g.shots)
        if (!m.hostile) {
          if (m.weapon === 3) {
            missiles.add(m, g, line, amp, dense, calm)
            continue
          }
          const f = scaleAt(m.z),
            size = m.wing ? .5 : 1,
            spread = m.weapon === 1,
            salvo = m.kind === 0 && m.charged,
            // A three-row OD volley projects onto itself. Stagger the wakes
            // and limit their exposure without moving the collision points.
            length = m.salvo28 ? 31 : m.timeline ? (m.pulse37 ? 3.1 : spread ? 5.7 : 12) : m.rail29 ? 7.3 : spread ? 4.2 : m.weapon === 2 ? 14.2 : boltLength[m.kind],
            tail = Math.max(
              m.launch28 ?? ((g.team[m.owner]?.z || 0) + 0.83),
              m.z - length * size * (salvo ? 0.64 + 0.11 * (m.id % 3) : m.charged ? 1.12 : 1),
            ),
            l = Math.max(0.24, m.z - tail),
            ff = scaleAt(m.z - l)
          a.set(
            (m.x - (m.vx * l) / m.vz) * ff,
            (m.y - (m.vy * l) / m.vz) * ff,
            -m.z + l,
          )
          b.set(m.x * f, m.y * f, -m.z)
          firingPlane(a)
          firingPlane(b)
          let exposure = m.kind === 2 ? 0.74 : 0.94
          if (m.timeline) exposure = m.salvo28 ? (calm?.68:1.36) : calm ? .4 : spread ? .57 : .79
          else if (salvo && spread) {
            const offset = Math.abs(m.x - (g.team[m.owner]?.x || 0))
            exposure = Math.min(0.86, 0.19 + 0.022 * l + m.z * 0.019 + 0.23 * Math.min(1, offset / 1.6))
          } else if (salvo) exposure = 0.57
          line(
            a,
            b,
            (m.salvo28 ? 1.12 : m.timeline ? (m.pulse37 ? .58 : spread ? .33 : .44) : spread ? 0.39 : boltRadius[m.kind]) * size * f * (salvo ? 0.93 : m.charged ? 1.15 : 1),
            m.kind + (m.weapon ? 3 * (m.weapon + 1) : 0),
            Number(!!(m.charged||m.salvo28)),
            amp * exposure,
          )
          if (m.timeline && dense && (m.salvo28 || m.rail29) && l>1 && g.shots.length<180) {
            // Short, converging secondary filaments travel with the five allies.
            for (const side of [-1,1]) {
              start.copy(a)
              start.x += side*f*(m.salvo28 ? .47 : .19)
              start.y += side*f*.14*Math.sin(m.id+g.timer*14)
              line(start,b,.12*f,6+m.kind,1,amp*exposure*.7)
            }
          }
          if (dense && g.shots.length < 220 && l > 1 && !m.timeline && !m.clone) {
            const count = g.shots.length > 100 ? 1 : m.charged ? 3 : 2
            for (let i = 0; i < count; i++) {
              const phase = (m.id * 0.618 + i * 0.38 + g.timer * 5) % 1
              const angle = m.id * 2.4 + i * 3
              const drift = (0.14 + 0.43 * phase) * size * f
              start.lerpVectors(b, a, phase)
              start.x += drift * cos(angle)
              start.y += drift * sin(angle)
              end
                .subVectors(b, a)
                .multiplyScalar(0.08 + 0.11 * phase)
                .add(start)
              line(
                start,
                end,
                0.09 * size * f,
                15 + (spread ? 1 : m.charged && i === 0 ? 2 : m.kind),
                0,
                exposure * amp * sin(pi * phase),
              )
            }
          }
        }
      for (const p of g.allies || []) {
        if (p.beam && p.beamT > 0) {
          const light = Math.min(1, p.beamT / .08) * .74
          ions.pilot(p, g, t, amp * light, (x, y, z, r, color, echo) => flash(x, y, z, r, color, echo, light))
        }
        if (!dense || !p.muzzle37 || g.shots.length > 180) continue
        // A short iris of white-hot sparks opens at the emitter. The core
        // stays clear even when the whole escort fires in the same frame.
        const u = 1 - p.muzzle37 / .14, f = scaleAt(p.z + 1)
        origin.set(p.x * f, p.y * f, -p.z - 1)
        const count = p.weapon === 1 ? 5 : 3
        for (let j = 0; j < count; j++) {
          const angle = j * 2 * pi / count + p.echo + u * .4
          const r = f * (.25 + u * .65)
          end.set(origin.x + r*cos(angle), origin.y + r*sin(angle), origin.z - .42*u)
          line(origin, end, .16*f, 15+p.type, 0, amp*(1-u))
        }
      }
      for (const p of g.team)
        if (p.hp > 0) {
          const f = scaleAt(p.z),
            x = p.x * f,
            y = p.y * f,
            z = -p.z
          origin.set(x, y, z)
          // The GPU wake turns with each actual wing. A second, detached
          // spray carries momentum aft in world space as the roll settles.
          if (p.perfect > 0 && dense && !g.shift25 && !g.cross25) {
            const age = Math.max(0, 1 - p.perfect / .52)
            const scale = g.team.length > 1 ? .76 : 1
            const direction = p.dir || 1
            const count = opt.quality === 2 ? 18 : 10
            for (let j = 0; j < count; j++) {
              const seed = (j * .61803399) % 1
              const q = (age - .13 - seed * .23) / .64
              if (q <= 0 || q >= 1) continue
              const angle = (j % 2) * pi - direction * (seed * 2.61 + q * .44)
              const r = scale * (1.23 + q * (.74 + seed))
              start.set(
                x + cos(angle) * r - (p.vx || 0) * q * .064,
                y + sin(angle) * r - (p.vy || 0) * q * .064,
                z + .64 + q * (1.9 + seed),
              )
              end.set(start.x + direction * sin(angle) * .13, start.y - direction * cos(angle) * .13,
                start.z + .25 + seed * .26)
              line(start, end, .067 * scale, 15 + p.type, 0, amp * sin(pi * q) * .84)
            }
          }
          ions.pilot(p, g, t, amp, flash)
          if (p.type === 1) {
            if (p.force !== 'broken' && p.shield > 0) {
              const ratio = Math.min(1, p.shield / forceShieldMax(p))
              field(p.slot, origin, 1.72 + 0.24 * ratio, 0, amp * ratio, t)
            }
            if (p.charge > 0.21) {
              const u = p.charge
              for (let j = 0; j < 3; j++)
                curve(15, 0.046 + u * 0.05, 1, amp * u, (v, q) => {
                  const angle = t * 3 + j * 2.094 + q * 1.54,
                    r = 1.48 - u * 0.83
                  v.set(x + r * cos(angle), y + r * sin(angle), z - 1.6 - q * 0.53)
                })
            }
          }
          if (p.type === 2 && p.cloak > 0) {
            const cloakMax = p.variant === 1 ? 4 : 3
            const fade = Math.min(1, p.cloak * 3, (cloakMax - p.cloak) * 5)
            for (let side of [-1, 1])
              for (let j = 0; j < 3; j++)
                curve(dense ? 28 : 14, 0.14 - j * 0.019, 2, fade * amp * 0.91, (v, q) => {
                  const theta = 1.45 * q + j * 0.31
                  v.set(
                    x + side * (0.4 + (3.7 - j * 0.57) * sin(theta)),
                    y + 0.25 + Math.sin(q * 3 + t * 2 + j * 0.56) * q * 1.34 + (1 - j) * q * 0.82,
                    z - 1 + 4.25 * q * q,
                  )
                })
          }
          for (const c of p.clones || []) {
            phase.clone(c, amp)
            const cf = scaleAt(c.z)
            origin.set(c.x * cf, c.y * cf, -c.z)
            if (c.od) wave(origin, 0.96, 1, amp * 0.32, t)
            if (c.beam) {
              const ef = scaleAt(c.beam.tz)
              const sf = scaleAt(c.beam.z)
              a.set(c.beam.x * sf, c.beam.y * sf, -c.beam.z)
              b.set(c.beam.tx * ef, c.beam.ty * ef, -c.beam.tz)
              if (c.beam.echo !== undefined) adjust(b, c.beam.echo, 1)
              line(a, b, (c.od ? .52 : .78) * cf, p.type + 9, 0, amp * 0.85)
              if (c.beam.targetId)
                phase.contact(c.beam.tx,c.beam.ty,c.beam.tz,c.beam.echo,.42,2,amp*.57)
            }
          }
        }
      for (let j=0;j<induction.length;j++) {
        const e=induction[j]
        if (!e) continue
        if ((e.age+=dt)>=.71 || !g.boss?.crystal) induction[j]=null
        else phase.induction(e.x,e.y,e.z,e.age,amp)
      }
      for (let j = bursts.length - 1; j >= 0; j--) {
        const e = bursts[j]
        if (!e.life) continue
        const u = (e.t += dt) / e.life
        if (u >= 1) {
          e.life = 0
          continue
        }
        const { x, y, z, type, f } = e
        if (e.k === 'lance') {
          wave(origin.set(x, y, z), f * (0.58 + 2.5 * u), 1, amp * (1 - u), t)
        } else if (e.k === 'impact') {
          if (calm) continue
          // Two hot ricochet fans, followed by low, cooling slag. Keep
          // every impact's timing independent of the current frame budget.
          const crowded = g.shots.length > 160 || g.team.length > 1
          const n = !dense ? 4 : crowded ? 7 : e.missile ? 20 : e.critical ? 15 : 12
          const reach = f * (e.missile ? 3.2 : e.critical ? 2.58 : 2.05)
          for (let k = 0; k < n; k++) {
            const late = k % 3 === 2
            const jitter = .5 + .5 * sin(k * 7.3 + e.seed)
            const q = late ? (u - .13 - jitter * .12) / .75 : u / (.65 + .22 * jitter)
            if (q <= 0 || q >= 1) continue
            const th = late ? e.seed + k * 2.4 :
              e.seed + (k % 2) * pi + sin(k * 4.73 + e.seed) * (e.missile ? 1.48 : .84)
            const speed = (.33 + .67 * jitter) * (late ? .56 : 1)
            const r = reach * speed
            const dx = cos(th) * r, dy = sin(th) * r
            const dz = f * (1.34 + cos(k * 3.7))
            const fall = f * (late ? 1.14 : .31)
            const prev = Math.max(0, q - .23 + .09 * q)
            const rear = 1 - (1 - prev) ** 3, tip = 1 - (1 - q) ** 3
            line(
              a.set(x + dx * rear, y + dy * rear - fall * prev * prev, z + dz * prev),
              b.set(x + dx * tip, y + dy * tip - fall * q * q, z + dz * q),
              (.09 + .12 * speed) * f,
              15 + (late ? 1 : e.missile ? (k % 4 ? 1 : 0) : type),
              0,
              (1 - q * q) * amp * (crowded ? .76 : 1),
            )
          }
        } else {
          origin.set(x, y, z)
          if (type === 1) wave(origin, 2 + Math.sqrt(u) * 21, type, (1 - u) * amp, t)
          else
            for (let side of [-1, 1])
              for (let k = 0; k < (dense ? 5 : 3); k++) {
                curve(dense ? 24 : 12, 0.178 + 0.052 * k, type, (1 - u * u) * amp, (v, q) => {
                  const d = u * (0.35 + 0.65 * q),
                    phase = d * 5 + k * 1.27,
                    r = Math.sin(pi * d) * (0.7 + k * 0.15)
                  if (type === 0)
                    v.set(x + side * (0.7 + r * 9 + d * 2), y + sin(phase) * r * 5, z - 1.7 - d * d * 64)
                  else
                    v.set(x + side * (0.8 + d * 8 + r * cos(phase) * 3), y + r * sin(phase) * 4, z - d * 13)
                })
              }
        }
      }
    }
    ions.finish(t, calm)
    phase.finish(t, dt, amp, calm, !!o, !o && opt.quality === 2 && g.shots.length < 180)
    missiles.finish()
    ribbons.finish(t, calm)
    function flash(x, y, z, r, color, echo, intensity = 1) {
      phase.contact(x, y, z, echo, r, color, amp * intensity)
    }
    function field(i, pos, r, kind, power, time) {
      const m = shells[i],
        u = m.material.uniforms
      m.visible = true
      bend33(m.position.copy(pos))
      m.scale.setScalar(r)
      u.tone.value.set(shades[kind])
      u.clock.value = time
      u.power.value = power
    }
    function curve(n, width, kind, alpha, fn) {
      fn(a, 0)
      for (let i = 1; i <= n; i++) {
        fn(b, i / n)
        line(a, b, width, kind + 3, 0, alpha * (0.12 + (0.88 * i) / n))
        a.copy(b)
      }
    }
    function wave(pos, r, kind, power, time) {
      for (let j = 0; j < 2; j++)
        curve(dense ? 90 : 44, 0.14 + r * 0.018, kind, power, (v, q) => {
          const ang = q * 2 * pi + time * 0.45,
            radius = r * (1 - 0.054 * j)
          v.set(
            pos.x + radius * cos(ang),
            pos.y + radius * sin(ang) * (0.26 - 0.44 * j),
            pos.z + radius * sin(ang) * 0.85,
          )
        })
    }
  }
  return { draw, launch, firstTip: ribbons.firstTip, firstMissile: missiles.firstOrigin }
}
