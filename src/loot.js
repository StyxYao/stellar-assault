import * as T from 'three'
import { Kit } from './models.js'
const items = {
  repair: ['修复', 0x47ff9a],
  power: ['强化', 0x42eaff],
  flux: ['充能', 0xffdb30],
  rail: ['磁轨', 0xbafa62],
  spread: ['散射', 0xff932e],
  laser: ['光束', 0x74fff4],
  missile: ['追踪', 0xe790ff],
  pod: ['救援', 0x9dffbc],
  ring: ['星门', 0xffbd57],
}
const dark = 0x162139,
  alloy = 0x657893,
  silver = 0xeefaff,
  tau = Math.PI * 2
export function collectible(kind, flare) {
  const body = new Kit(),
    rotor = new Kit(),
    c = items[kind][1],
    root = new T.Group()
  body.chamfer = true
  rotor.chamfer = true
  const radial = (kit, n, r, z, w, h, d, col, lit = false, start = 0) => {
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n + start
      kit.box(col, Math.cos(a) * r, Math.sin(a) * r, z, w, h, d, a, lit)
    }
  }
  if (kind === 'ring') {
    for (let s of [-1, 1]) {
      body.hoop(alloy, 1.78, 0.095, s * 0.24, false, 36)
      body.hoop(c, 1.67, 0.045, s * 0.24, true, 36)
      radial(body, 12, 1.84, 0.31 * s, 0.35, 0.21, 0.15, silver)
    }
    radial(rotor, 36, 1.79, 0, 0.095, 0.086, 0.52, c, true)
    radial(body, 6, 1.99, 0, 0.29, 0.55, 0.83, dark)
    radial(body, 6, 1.99, 0.43, 0.18, 0.37, 0.04, c, true)
  } else if (kind === 'pod' || kind === 'repair') {
    const rescue = kind === 'pod'
    body.add(new T.CapsuleGeometry(0.37, 0.57, 4, 12), rescue ? 0x13595b : silver)
    for (const d of [-1, 1]) {
      body.box(dark, 0, d * 0.37, 0, 0.78, 0.16, 0.68)
      body.box(c, 0, d * 0.47, 0, 0.73, 0.08, 0.56, 0, true)
      body.box(alloy, 0.43 * d, 0, 0, 0.16, 1.13, 0.42)
      body.box(c, 0.43 * d, 0, 0.23, 0.073, 0.82, 0.05, 0, true)
      if (rescue) {
        body.box(silver, d * 0.66, -0.06, 0, 0.36, 0.28, 0.26, -0.42 * d)
        rotor.box(c, d * 0.75, 0.19, 0.12, 0.12, 0.18, 0.22, 0, true)
      }
    }
    if (rescue) {
      body.add(new T.SphereGeometry(0.31, 14, 8), 0x1ba5b4, 0, 0.12, 0.16)
      body.box(0xb9fff5, 0, 0.16, 0.48, 0.38, 0.055, 0.03, 0, true)
    } else {
      body.pipe(dark, 0, 0, 0.32, 0.342, 0.34, 0.19)
      for (let i = 0; i < 2; i++) rotor.box(c, 0, 0, 0.45, 0.16, 0.54, 0.07, (i * Math.PI) / 2, true)
    }
  } else if (kind === 'power' || kind === 'flux') {
    const boost = kind === 'power'
    for (let d of [-1, 1]) {
      body.pipe(alloy, 0, 0, 0.25 * d, 0.52, 0.58, 0.16, false, boost ? 6 : 10)
      body.hoop(c, 0.51, 0.034, d * 0.32, true, boost ? 6 : 16)
    }
    body.pipe(dark, 0, 0, 0, 0.5, 0.5, 0.63)
    radial(rotor, boost ? 6 : 10, 0.6, 0, 0.17, boost ? 0.36 : 0.17, 0.56, alloy)
    radial(rotor, boost ? 6 : 10, 0.63, 0.31, 0.14, boost ? 0.28 : 0.09, 0.05, c, true)
    if (boost) {
      body.add(new T.OctahedronGeometry(0.41), c, 0, 0, 0.47, 0, 0, 0, true)
      radial(body, 4, 0.4, 0.44, 0.17, 0.14, 0.27, silver)
    } else {
      for (let i = 0; i < 3; i++) rotor.hoop(c, 0.18 + i * 0.09, 0.032, 0.62 - 0.096 * i, true, 20)
      body.pipe(silver, 0, 0, 0.46, 0.11, 0.11, 0.51, true)
    }
  } else {
    const salvo = kind === 'spread',
      long = kind === 'laser'
    body.box(dark, 0, -0.25, 0, 1.06, 0.47, 0.44)
    for (const d of [-1, 1]) {
      body.box(silver, 0.48 * d, -0.24, 0, 0.13, 0.58, 0.5)
      body.box(c, 0.49 * d, -0.21, 0.26, 0.07, 0.37, 0.04, 0, true)
    }
    const n = kind === 'rail' ? 1 : salvo ? 5 : long ? 2 : 3
    for (let i = 0; i < n; i++) {
      const j = i - (n - 1) / 2,
        angle = salvo ? j * 0.37 : 0,
        x = j * (salvo ? 0.14 : long ? 0.39 : 0.31)
      const height = long ? 1.07 : 0.84 - 0.13 * Math.abs(j),
        r = salvo ? 0.103 : 0.14
      const part = (col, y, a, b, h, lit = false) =>
        rotor.add(
          new T.CylinderGeometry(a, b, h, 8),
          col,
          x + Math.sin(angle) * y,
          y - 0.18,
          0.1,
          0,
          0,
          -angle,
          lit,
        )
      part(alloy, height * 0.36, r, r, height * 0.78)
      part(c, height * 0.37, r * 1.01, r * 1.01, height * 0.46, true)
      part(silver, height * 0.72, r, r * 1.18, 0.12)
      part(c, height * 0.93, long ? r * 0.75 : 0.014, r, height * 0.34, true)
    }
    body.box(c, 0, -0.41, 0.25, 0.68, 0.083, 0.06, 0, true)
  }
  // Machined retention lugs, insulated feeds and individual emitter tips.
  // All pieces join the two existing batches; no per-item lights or draws.
  if (kind === 'power' || kind === 'flux') {
    const count = kind === 'power' ? 6 : 10
    radial(rotor, count, .625, .352, .163, .056, .04, dark)
    radial(rotor, count, .66, .383, .045, .035, .02, silver)
    radial(body, count, .54, .11, .062, .064, .47, dark, false, Math.PI / count)
    body.hoop(silver, .48, .016, .37, false, kind === 'power' ? 6 : 24)
    if (kind === 'power') {
      body.hoop(dark,.338,.041,.61,false,6)
      rotor.hoop(c,.348,.018,.65,true,6)
    }
  } else if (kind === 'pod' || kind === 'repair') {
    for (const d of [-1,1]) {
      for (let j=-1; j<=1; j++) body.box(dark,d*.435,j*.13,.261,.088,.043,.025,-d*.38)
      body.box(dark,d*.225,.48,.28,.14,.07,.08)
      body.box(c,d*.225,.48,.33,.08,.035,.03,0,true)
    }
    if (kind === 'repair') {
      body.hoop(alloy,.315,.023,.43,false,16)
      radial(body,4,.295,.454,.034,.06,.024,silver,false,Math.PI/4)
    } else body.hoop(silver,.29,.018,.29,false,16)
  } else if (kind !== 'ring') {
    for (const d of [-1,1]) {
      body.box(dark,d*.37,-.24,.27,.084,.44,.063)
      for (let j=0;j<3;j++) body.box(silver,d*.37,-.39+j*.105,.32,.083,.036,.041,-d*.33)
      body.box(alloy,d*.41,-.57,.01,.2,.12,.38)
      body.box(c,d*.41,-.64,.14,.11,.025,.08,0,true)
    }
    body.box(alloy,0,-.53,0,.6,.13,.42)
    for(let i=-2;i<=2;i++)body.box(i===0?silver:c,i*.106,-.53,.235,.061,.042,.04,0,true)
    if (kind === 'laser') {
      for (const d of [-1,1]) {
        rotor.box(dark,d*.198,.37,.201,.067,.61,.08)
        rotor.box(c,d*.198,.41,.247,.03,.43,.03,0,true)
        rotor.box(silver,d*.198,.68,.18,.26,.064,.18)
      }
    }
    if (kind === 'rail') {
      for (const d of [-1,1]) {
        rotor.box(alloy,d*.28,.24,.17,.136,.96,.19)
        rotor.box(c,d*.28,.26,.283,.053,.77,.032,0,true)
        for(let j=0;j<4;j++) rotor.box(silver,d*.335,.04+j*.147,.22,.18,.043,.16,d*.2)
      }
      rotor.add(new T.ConeGeometry(.12,.51,6),silver,0,.69,.094)
    }
    if (kind === 'missile') {
      for(let j=-1;j<=1;j++) for(const d of [-1,1])
        rotor.box(silver,j*.31+d*.107,.045,.19,.071,.225,.074,d*.28)
    }
  }
  const rim = rotor.done()
  root.add(body.done(), rim, flare(c, kind === 'ring' ? 0.01 : 2.12))
  root.children[2].position.z = -0.48
  if (kind === 'ring')
    for (let j = 0; j < 6; j++) {
      const lamp = flare(c, 1.2)
      lamp.position.set(1.96 * Math.cos((tau * j) / 6), 1.96 * Math.sin((tau * j) / 6), 0.5)
      root.add(lamp)
    }
  return root
}
export function spin(m, a, t, camera) {
  const k = a.kind,
    u = t ? 2.2 * t + a.id : 0
  m.quaternion.copy(camera.quaternion)
  if (k !== 'ring') {
    m.rotateY(0.38 * Math.sin(u))
    m.rotateX(0.18 + 0.21 * Math.cos(u * 0.72))
    m.rotateZ(0.115 * Math.sin(u * 0.93))
    m.children[2].scale.setScalar(2.41 + 0.46 * Math.cos(2 * u))
  } else m.rotateZ(u * 0.19)
  const r = m.children[1]
  if (['power', 'flux', 'ring'].includes(k)) r.rotation.z = u * (k === 'power' ? -0.68 : 1)
  else if (k === 'repair') r.scale.setScalar(1 + 0.13 * Math.sin(u * 2.1))
  else r.position.y = 0.082 * Math.sin(u * 1.36)
}
export function badge(c, kind, x, y, z, scale, small, t, radius, owner = '', blocked = false, change = false) {
  const [title, color] = items[kind],
    col = '#' + color.toString(16).padStart(6, '0')
  if (z > 75 && kind !== 'pod') return
  const q = Math.min(1.2, Math.max(0.77, scale))
  c.save()
  const name = owner + (blocked ? (owner ? '' : '锁 ') : change ? '换 ' : '') + title
  const width = Math.max(42, 13 * name.length + 8)
  c.translate(x, y)
  c.scale(q, q)
  const offset = -Math.max(20, radius / q) - 9
  c.shadowBlur = 0
  // Show the intake window for optional modules. A locked or reserved
  // module gets a muted label and no guidance, even during slowdown.
  if (change && z < 36) {
    const r = Math.max(14, radius/q + 3)
    c.strokeStyle = col
    c.lineWidth = 1.65
    c.globalAlpha = .52 + .25 * Math.max(0,1-z/36)
    for(const side of [0,Math.PI]) {
      const half=.22+.65*Math.max(0,1-z/36)
      c.beginPath()
      c.arc(0,0,r,side-half,side+half)
      c.stroke()
    }
    c.globalAlpha=1
  }
  c.fillStyle = '#030e1ada'
  c.beginPath()
  c.roundRect(-width/2, offset - 9, width, 18, 4)
  c.fill()
  c.fillStyle = blocked ? '#a2adbc' : col
  c.fillRect(-13, offset + 8, 26, 1.4)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '700 13px "PingFang SC",sans-serif'
  c.fillText(name, 0, offset)
  c.restore()
}
