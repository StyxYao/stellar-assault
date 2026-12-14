import { facade, alloy, geology } from './surface.js'
import * as T from 'three'
const tau = 2 * Math.PI
export const accents = [0x66ecff, 0xcf90ff, 0xff7524, 0xffdc95, 0xff895b]
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
// Components are batched per material. The same section can be detached in the collapse shots.
export function factory() {
  const panel = new T.BoxGeometry(),
    crystal = new T.OctahedronGeometry(1),
    boulder = new T.DodecahedronGeometry(1, 2)
  let mat = alloy(facade(random(221)))
  let neon = new T.MeshBasicMaterial(),
    rock = geology(boulder)
  const glass = new T.ShaderMaterial({
    vertexShader: `
 varying vec3 n,v,hue,pt;
 void main(){pt=position;hue=instanceColor;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
 v=-p.xyz;n=normalMatrix*mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n,v,hue,pt;
 void main(){vec3 N=normalize(cross(dFdx(v),dFdy(v)));float rim=pow(1.-abs(dot(N,normalize(v))),3.);
 float stria=pow(abs(cos(12.*pt.y+17.*pt.x)),38.);
 float edge=1.-smoothstep(.0,.032,min(abs(pt.x),min(abs(pt.y),abs(pt.z))));
 vec3 c=hue*(.03+.13*abs(N.x)+.64*rim+.23*stria+.52*edge)*(.48+.52*pt.y)+vec3(.01,.006,.024);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  })
  return (fill) => {
    const group = new T.Group(),
      buf = [[], [], [], []],
      dummy = new T.Object3D()
    fill((c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, type = 0) => {
      dummy.position.set(x, y, z)
      dummy.scale.set(w, h, d)
      dummy.rotation.set(rx, ry, rz, 'ZXY')
      dummy.updateMatrix()
      buf[type].push([dummy.matrix.clone(), new T.Color(c)])
    })
    buf.forEach((rows, k) => {
      if (!rows.length) return
      let m = new T.InstancedMesh(
        [panel, panel, crystal, boulder][k],
        [mat, neon, glass, rock][k],
        rows.length,
      )
      rows.forEach(([mx, col], i) => {
        m.setMatrixAt(i, mx)
        m.setColorAt(i, col)
      })
      group.add(m)
    })
    return group
  }
}
export function dress(batch, s) {
  const r = random(791 + s),
    key = accents[s],
    steel = 0x57687d,
    dark = 0x222c3a
  const ring = batch((box) => {
    const n = s === 4 ? 120 : 80
    for (let i = 0; i < n; i++) {
      let a = (i * tau) / n,
        x = Math.cos(a),
        y = Math.sin(a)
      function band(c, R, w, h, z, d, l = 0) {
        box(c, R * x, R * y, z, w, h, d, 0, 0, a, l)
      }
      if (s === 4) {
        band(i % 5 === 0 ? 0xffd08c : 0xba8767, 14, i % 5 === 0 ? 2.3 : 0.88, 0.082, 0, 0.19, 1)
        band(0x855034, 15.7, 1.2, 0.78, 0, 0.63)
        if (i % 10 === 0) band(0xc99568, 13, 0.18, 0.62, 0.33, 0.18, 1)
      } else {
        band(i % 3 ? steel : dark, 15, 2.8, 1.19, 0, 2.6)
        band(key, 13.5, 0.112, 1.04, 0.8, 0.19, 1)
        if (i % 4 === 0) band(dark, 16.2, 5.2, 0.85, 0, 4)
      }
      band(key, 16.7, 0.044, 1.336, 0.2, 0.05, 1)
      for (let j = 0; j < 6; j++) {
        let u = r(),
          v = r()
        band(
          j === 3 ? (i % 7 ? key : 0xff903c) : j % 2 ? 0x7c8795 : dark,
          14.75 + u * 1.7,
          0.08 + r() * 0.46,
          0.12 + 0.48 * r(),
          s === 4 ? 0.53 : 1.4,
          0.3 + v * 0.86,
          j === 3 ? 1 : 0,
        )
      }
    }
  })
  const field = batch((box) => {
    for (let i = 0; i < 155; i++) {
      const a = i * 2.4,
        R = 16 + 58 * r(),
        x = R * Math.cos(a),
        y = R * Math.sin(a),
        z = 48 - 190 * r()
      if (s === 1) {
        let h = 3 + 11 * r()
        box(i % 3 ? 0x9355ff : 0x42caff, x, y, z, h * 0.19, h, h * 0.22, r() * 0.9, 0, a - 1.22, 2)
      } else if (s === 2 || s === 4) {
        let w = 0.18 + 4 * r() ** 3
        box(s === 2 ? 0x5f3b31 : 0x515265, x, y, z, w, w * (0.32 + r()), w * r() + 0.12, r(), r(), a, 3)
        if (s === 2) box(key, x, y, z, w * 1.03, 0.04, w * 0.6, 0, a, 0, 1)
      } else if (s === 0) {
        box(dark, x, y, z, 0.5, 0.3, 8, 0, 0, a)
        box(key, x, y, z + 4, 0.32, 0.18, 0.06, 0, 0, a, 1)
      }
    }
    if (s === 0 || s === 3) {
      for (let i = 0; i < (s === 0 ? 42 : 160); i++) {
        const sign = i % 2 ? 1 : -1,
          x = sign * (s === 0 ? 17 + r() * 2 : 12 + r() * 95),
          z = s === 0 ? 34 - Math.floor(i / 2) * 6 : 32 - r() * 205
        let h = s === 0 ? 22 : 14 + Math.pow(r(), 2) * 58,
          base = s === 0 ? -12 : -26,
          w = s === 0 ? 4 : 2 + r() * 6
        box(i % 3 ? 0x485366 : 0x353e51, x, base + h / 2, z, w, h, 4)
        for (let j = 0; j < 7; j++) {
          let dx = x + (r() - 0.5) * w,
            ht = h * (0.32 + 0.85 * r())
          box(j % 2 ? steel : dark, dx, base + ht / 2, z + 2.1, w * 0.18, ht, 0.65)
          box(
            j % 4 ? key : 0xd7edff,
            dx,
            base + ht * 0.74,
            z + 2.46,
            0.055,
            ht * (0.09 + 0.37 * r()),
            0.05,
            0,
            0,
            0,
            1,
          )
        }
        for (let j = 0; j < 6; j++) {
          box(dark, x, base + h * (0.38 + j * 0.108), z, w * 1.09, 0.24, 5)
          if (j % 2) box(key, x, base + h * (0.38 + j * 0.108) + 0.14, z, w * 1.1, 0.035, 5.03, 0, 0, 0, 1)
        }
        for (let j = 0; j < 24; j++) {
          box(
            j % 5 ? key : 0x9fdaff,
            x - sign * (w * 0.5 + 0.02),
            base + r() * h,
            z + r() * 3.8 - 1.9,
            0.05,
            0.075,
            0.18 + r() * 0.25,
            0,
            0,
            0,
            1,
          )
        }
        if (s === 0) {
          box(dark, sign * 12, -9, z, 14, 2.1, 5.72)
          box(key, sign * 6, -7.92, z, 0.1, 0.05, 5.4, 0, 0, 0, 1)
          box(steel, sign * 15, 7, z, 12, 1.1, 0.8, 0, 0, sign * 0.7)
        } else {
          box(0xecc175, x, base + h + 1, z, 0.18, 5, 0.15)
          box(0xff5431, x, base + h + 3.5, z, 0.16, 0.25, 0.16, 0, 0, 0, 1)
        }
      }
    }
    if (s === 2)
      for (let i = 0; i < 230; i++) {
        const x = (i % 2 ? 1 : -1) * (13 + r() * 44),
          z = 42 - r() * 160,
          h = 4 + r() * 19
        box(0x392729, x, -13, z, 4 + r() * 4, h, 6, r() * 0.52, 0, (r() - 0.5) * 0.8, 3)
        box(0x3b2520, x, -12, z - 2, 6, h * 0.68, 4, r() * 0.46, 0, 0.19, 3)
      }
  })
  return { ring, field }
}
// A damaged truss, partitioned along its load-bearing joints.
export function truss(batch) {
  const r = random(8)
  return batch((box) => {
    box(0x333742, 0, 0, 0, 3.92, 1.64, 3)
    for (let i = 0; i < 24; i++) {
      let x = r() * 3.8 - 1.9
      box(i % 2 ? 0x68758a : 0x414756, x, 0, 0, r() * 0.4 + 0.06, 1.66 + r(), 3 + r())
      box(i % 4 ? 0xffaf40 : 0x88edff, x, 0.28, 2.01, 0.09, 0.09, 0.11, 0, 0, 0, 1)
    }
  })
}
export function instrument(batch) {
  const r = random(508)
  return batch((box) => {
    box(0xbe561a, 0, 0, 0, 1.72, 1.01, 1.16)
    for (let i = 0; i < 17; i++) {
      let x = i * 0.1 - 0.8
      box(i % 4 ? 0x2d333c : 0xb4c3d9, x, 0, 0, 0.08, 1.08, 1.29)
      box(i % 4 ? 0xffae33 : 0x70e4ff, x, r() * 0.45 - 0.23, 0.65, 0.05, 0.05, 0.03, 0, 0, 0, 1)
    }
    for (let i of [-1, 1]) {
      box(0xff7722, i * 0.86, 0, 0, 0.22, 1.22, 1.4)
      box(0xcddfe7, i * 0.97, 0, 0, 0.02, 0.42, 0.8)
    }
  })
}
