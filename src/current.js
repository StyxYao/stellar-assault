import * as T from 'three'
import { random } from './production.js'
// Midpoint subdivision with smaller secondary discharges.
export function coronaArc(scene) {
  const geo = new T.BufferGeometry(),
    src = new T.BufferAttribute(new Float32Array(6 * 1200), 3)
  geo.setAttribute('position', src)
  const m = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      color: 0xbebaff,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  scene.add(m)
  m.frustumCulled = false
  return (t, on) => {
    m.visible = on
    if (!on) return
    let n = 0
    const rand = random(374 + Math.floor(t * 7))
    function stroke(a, b, depth) {
      if (!depth) {
        src.setXYZ(n++, ...a)
        src.setXYZ(n++, ...b)
        return
      }
      const r = Math.hypot(...a.map((x, i) => x - b[i])) * 0.38
      const mid = a.map((x, i) => (x + b[i]) * 0.5 + (rand() - 0.5) * r)
      stroke(a, mid, depth - 1)
      stroke(mid, b, depth - 1)
      if (depth === 5)
        stroke(
          mid,
          mid.map((x) => x + (rand() - 0.5) * r * 2.4),
          3,
        )
    }
    for (let j = 0; j < 5; j++) {
      const a = t * 0.26 + Math.PI * j * 0.4
      const R = 15 + Math.sin(t * 0.4) * 2
      stroke(
        [R * Math.cos(a), R * Math.sin(a), -23],
        [R * Math.cos(a + 0.94), R * Math.sin(a + 0.94), -51],
        7,
      )
    }
    src.needsUpdate = true
    geo.setDrawRange(0, n)
    m.material.opacity = 0.56 + 0.33 * Math.sin(5 * t)
  }
}
export function plasma(tint) {
  const geo = new T.ConeGeometry(0.124, 1, 12, 1, true)
  const mat = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(tint) } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform vec3 tint;
  void main(){float a=1.-v.y;
    gl_FragColor=vec4(tint+vec3(pow(a,8.)*.47),a*a*.83);
    #include <colorspace_fragment>
  }`,
  })
  const m = new T.Mesh(geo, mat)
  m.rotation.x = Math.PI * 0.5
  return m
}
