import * as T from 'three'
import { adjust } from './rosette.js'
import { scaleAt } from './sim.js'
import { forceShieldMax } from './arsenal.js'
// Beam strips face the eye, but depth-test at the two real endpoints. All friendly tracers share one draw.
const V = () => new T.Vector3(),
  pi = Math.PI,
  { sin, cos } = Math
const shades = [0x11cdff, 0xff9814, 0xcb3cff]
const blend = {
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
  forceSinglePass: true,
}
function strips(root) {
  const cap = 2048,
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
    vertexShader: `attribute vec3 startPos,endPos;attribute vec4 params;
 varying vec2 v;varying vec3 spec;
 void main(){
 vec4 a=viewMatrix*vec4(startPos,1.),b=viewMatrix*vec4(endPos,1.);
 vec2 d=b.xy*a.z-a.xy*b.z;
 vec2 u=normalize(d+vec2(.00001));
 vec4 p=mix(a,b,position.x+.5);
 float r=params.x;
 p.xy+=vec2(-u.y,u.x)*position.y*2.*r;
 if(params.y<3.)p.xy-=u*position.x*r;
 gl_Position=projectionMatrix*p;v=vec2(position.x+.5,position.y*2.);spec=params.yzw;
 }`,
    fragmentShader: `varying vec2 v;varying vec3 spec;
 void main(){
 float x=v.x,y=abs(v.y),kind=mod(spec.x,3.),boost=spec.y;
 vec3 col=kind<.5?vec3(.013,.58,1.):kind<1.5?vec3(1.,.32,.011):vec3(.6,.042,1.);
 float a=0.,core=0.;
 if(spec.x>=12.){
 col=vec3(.84,.12,1.);a=exp(-y*y*8.)*x+exp(-abs(x-.85)*11.-y*y*3.);
 core=exp(-y*y*41.-abs(x-.84)*14.);
 }else if(spec.x>=9.){
 col=vec3(.025,.98,.78);a=exp(-y*y*5.)*(.64+.17*cos(x*60.));
 core=exp(-y*y*90.)*.88;
 }else if(spec.x>=6.){
 col=vec3(1.,.31,.04);a=exp(-y*y*7.)*sin(x*3.14159);core=exp(-y*y*38.)*x;
 }else if(spec.x>=3.){
 a=exp(-y*y*7.)*.85;core=exp(-y*y*65.)*.69;
 }else{
 float nose=abs(x-.81);
 float tip=exp(-nose*nose*100.-y*y*10.);
 float fade=smoothstep(0.,.47,x)*(1.-smoothstep(.83,1.,x));
 float w=.12+.16*x;
 if(kind<.5){
 a=.8*exp(-y*y*9.)+.64*exp(-pow(abs(y-.37+.15*x)*15.,2.));
 core=.9*exp(-y*y*118.);
 }else if(kind<1.5){
 float d=length(vec2(nose*2.8,y));
 a=.91*exp(-y*y*5.)+1.1*exp(-abs(d-.36)*24.);
 core=exp(-y*y*44.)+.75*exp(-d*6.);
 }else{
 float blade=abs(y-.67*pow(1.-x,1.2)-.05);
 a=.83*exp(-y*y*5.)+1.3*exp(-blade*17.);
 core=.98*exp(-blade*36.)+.93*exp(-y*y*112.);
 }
 a=a*fade+tip;core=core*fade+tip*.76;
 if(boost>.1)a+=.58*exp(-abs(y-.58)*21.)*fade;
 }
 vec3 color=col*a+vec3(.66,.86,1.)*core*.63+boost*vec3(.69,.36,.09)*core;
 float mask=clamp(max(color.r,max(color.g,color.b)),.001,1.);
 gl_FragColor=vec4(color/mask,spec.z*mask);
 #include <colorspace_fragment>
 }`,
  })
  const m = new T.Mesh(geo, mat)
  m.renderOrder = -1
  m.frustumCulled = false
  root.add(m)
  let n = 0
  return {
    line(a, b, size, kind, boost = 0, opacity = 1) {
      if (n >= cap || opacity <= 0.001) return
      A.setXYZ(n, a.x, a.y, a.z)
      B.setXYZ(n, b.x, b.y, b.z)
      data.setXYZW(n++, size, kind, boost, opacity)
    },
    finish() {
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
    a = V(),
    b = V(),
    origin = V(),
    forcePos = V()
  const shells = [shell(), shell()],
    bursts = []
  world.add(root)
  root.add(...shells)
  function launch(k, o) {
    if (o.orbit || !['bomb', 'force', 'phase', 'lance', 'impact'].includes(k)) return
    if (k === 'impact' && (o.round === undefined || o.guarded)) return
    const z = o.z || 0,
      f = scaleAt(z)
    bursts.push({
      k: k === 'bomb' || k === 'force' || k === 'phase' ? 'skill' : k,
      x: o.x * f,
      y: o.y * f,
      z: -z,
      f,
      type: o.round ?? o.type,
      t: 0,
      life: k === 'impact' ? 0.21 : k === 'lance' ? 0.38 : 0.86,
    })
    if (bursts.length > 44) bursts.shift()
  }
  function draw(g, t, dt, opt) {
    root.visible = !!g && g.phase === 'run' && !(g.entry > 0)
    if (!root.visible) {
      bursts.length = 0
      return
    }
    for (const s of shells) s.visible = false
    const line = ribbons.line,
      calm = opt.calm,
      dense = opt.quality > 0 && !calm
    const amp = calm ? 0.55 : g.team.length > 1 ? 0.76 : 1
    const o = g.orbit
    if (o) {
      bursts.length = 0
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
          const f = scaleAt(m.z),
            tail = Math.max(
              (g.team[m.owner]?.z || 0) + 0.83,
              m.z - ([0, 3.6, 14.2, 8.5][m.weapon] || [5.7, 4.2, 5.1][m.kind]) * (m.charged ? 1.24 : 1),
            ),
            l = Math.max(0.24, m.z - tail),
            ff = scaleAt(m.z - l)
          a.set((m.x - (m.vx * l) / m.vz) * ff, (m.y - (m.vy * l) / m.vz) * ff, -m.z + l)
          b.set(m.x * f, m.y * f, -m.z)
          if (m.target?.echo !== undefined) {
            adjust(b, m.target.echo, Math.min(1, m.z / m.target.z))
            adjust(a, m.target.echo, Math.min(1, tail / m.target.z))
          }
          line(
            a,
            b,
            [0.31, 0.46, 0.382][m.kind] * f * (m.charged ? 1.19 : 1),
            m.kind + (m.weapon ? 3 * (m.weapon + 1) : 0),
            Number(!!m.charged),
            amp * (m.timeline ? 0.42 : m.kind === 2 ? 0.68 : 0.9),
          )
        }
      for (const p of g.team)
        if (p.hp > 0) {
          const f = scaleAt(p.z),
            x = p.x * f,
            y = p.y * f,
            z = -p.z
          origin.set(x, y, z)
          if (p.weapon === 2 && p.beam?.segments) {
            for (const s of p.beam.segments) {
              const sf = scaleAt(s.z),
                ef = scaleAt(s.tz)
              a.set(s.x * sf, s.y * sf, -s.z)
              b.set(s.tx * ef, s.ty * ef, -s.tz)
              if (s.echo !== undefined) adjust(b, s.echo, 1)
              line(a, b, 0.62 * sf, p.type + 9, 0, amp * 0.9)
            }
          }
          if (p.type === 1) {
            if (p.force !== 'broken' && p.shield > 0) {
              const ratio = Math.min(1, p.shield / forceShieldMax(p))
              if (p.force === 'attached') {
                field(p.slot, origin, 1.72 + 0.24 * ratio, 0, amp * ratio, t)
              } else {
                const ff = scaleAt(p.forceZ || p.z)
                forcePos.set((p.forceX ?? p.x) * ff, (p.forceY ?? p.y) * ff, -(p.forceZ || p.z))
                field(p.slot, forcePos, 1.95, 0, amp, t)
                line(origin, forcePos, 0.22, 0, 0, amp * 0.38)
              }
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
            const cf = scaleAt(c.z)
            origin.set(c.x * cf, c.y * cf, -c.z)
            if (c.od) wave(origin, 1.52, 1, amp * 0.52, t)
            if (c.beam) {
              const ef = scaleAt(c.beam.tz)
              a.set(c.x * cf, c.y * cf, -c.z)
              b.set(c.beam.tx * ef, c.beam.ty * ef, -c.beam.tz)
              if (c.beam.echo !== undefined) adjust(b, c.beam.echo, 1)
              line(a, b, 0.52 * cf, p.type + 9, 0, amp * 0.85)
            }
          }
          if (p.odLinks)
            for (const l of p.odLinks) {
              const f1 = scaleAt(l.z1),
                f2 = scaleAt(l.z2)
              a.set(l.x1 * f1, l.y1 * f1, -l.z1)
              b.set(l.x2 * f2, l.y2 * f2, -l.z2)
              if (l.e1 !== undefined) adjust(a, l.e1, 1)
              if (l.e2 !== undefined) adjust(b, l.e2, 1)
              line(a, b, 0.16, 2, 0, amp * 0.55)
            }
        }
      for (let j = bursts.length - 1; j >= 0; j--) {
        const e = bursts[j],
          u = (e.t += dt) / e.life
        if (u >= 1) {
          bursts.splice(j, 1)
          continue
        }
        const { x, y, z, type, f } = e
        if (e.k === 'lance') {
          for (let side of [-1, 1])
            curve(58, 0.24, 1, amp * (1 - u), (v, q) => {
              const ang = q * 31 - u * 11,
                r = 0.47 + q * 0.96
              v.set(
                x * (1 + (0.023 * q * 80) / f) + side * r * cos(ang),
                y * (1 + (0.023 * q * 80) / f) + side * r * sin(ang),
                z - q * 80,
              )
            })
        } else if (e.k === 'impact') {
          if (!dense) continue
          const n = [6, 10, 4][type]
          for (let k = 0; k < n; k++) {
            const th = (k * pi * 2) / n + type * 0.7,
              r = f * (0.32 + u * [1.04, 1.46, 1.85][type]),
              dx = cos(th) * r,
              dy = sin(th) * r
            line(
              a.set(x + dx * u, y + dy * u, z + 0.42 * f),
              b.set(x + dx, y + dy, z + 0.42 * f),
              0.15 * f,
              type + 3,
              0,
              (1 - u) * amp,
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
    ribbons.finish()
    function field(i, pos, r, kind, power, time) {
      const m = shells[i],
        u = m.material.uniforms
      m.visible = true
      m.position.copy(pos)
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
  return { draw, launch }
}
