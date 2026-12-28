import * as T from 'three'

// Spent shrapnel is detached from the flight corridor at ignition. Anchors
// passed by world.impulse have already been transformed with bend33.
export function slagField(root) {
  const capacity = 480
  const slots = Array.from({ length: capacity }, () => ({ life: 0 }))
  const plane = new T.PlaneGeometry(1, 2)
  const geo = new T.InstancedBufferGeometry()
  geo.setIndex(plane.index)
  geo.setAttribute('position', plane.attributes.position)
  function buffer(key) {
    const a = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
    geo.setAttribute(key, a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const head = buffer('head'), tail = buffer('tail')
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    premultipliedAlpha: true,
    vertexShader: `
      attribute vec4 head,tail;
      varying vec2 uv34;
      varying float cooling;
      void main(){
        vec4 a=modelViewMatrix*vec4(tail.xyz,1.);
        vec4 b=modelViewMatrix*vec4(head.xyz,1.);
        vec2 d=a.xy*b.z-b.xy*a.z;
        vec2 dir=dot(d,d)>.000001?normalize(d):vec2(1.,0.);
        float t=position.x+.5;
        vec4 p=mix(a,b,t);
        p.xy+=head.w*(vec2(-dir.y,dir.x)*position.y+dir*(3.*position.x));
        uv34=vec2(t,position.y);
        cooling=tail.w;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 uv34;
      varying float cooling;
      void main(){
        float t=uv34.x;
        float tip=exp(-75.*(t-.77)*(t-.77));
        float d=abs(uv34.y)/(.32+.68*t);
        float halo=exp(-4.5*d*d);
        float core=exp(-31.*d*d);
        float power=t*(1.-smoothstep(.8,1.,t))*(1.-smoothstep(.35,1.,cooling));
        vec3 rgb=mix(vec3(1.,.48,.074),vec3(.66,.042,.004),cooling)*(.82*halo+1.6*core);
        rgb+=vec3(1.,.92,.71)*tip*core*2.7*(1.-cooling);
        gl_FragColor=vec4(rgb*power,clamp(power*halo*.64,0.,1.));
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, material)
  mesh.name = 'slag34'
  mesh.frustumCulled = mesh.visible = false
  mesh.renderOrder = 2
  root.add(mesh)
  let rotor = 0, limit = capacity
  return {
    emit(x, y, z, size, target, quality, rand) {
      const nextLimit = quality ? capacity : 120
      for (let i = nextLimit; i < limit; i++) slots[i].life = 0
      limit = nextLimit
      const major = target.big || target.mini
      const jets = major ? 17 : target.heavy ? 10 : 7
      const perJet = quality >= 2 ? 6 : quality ? 4 : 2
      const seed = rand() * 6.283
      for (let j = 0; j < jets; j++) {
        // Several fragments emerge from one breach. Secondary pockets
        // ignite off-axis as the hull comes apart.
        const angle = seed + j * 2.4 + rand() * .38
        const delay = major && j % 3 ? .08 + .16 * rand() : 0
        const dx = delay * size * Math.cos(angle) * 5
        const dy = delay * size * Math.sin(angle) * 5
        for (let k = 0; k < perJet; k++) {
          const p = slots[rotor++ % limit]
          const theta = angle + (rand() - .5) * (.25 + k * .13)
          const speed = size * (7 + 19 * rand()) * (k ? 1 : 1.38)
          p.x = x + dx
          p.y = y + dy
          p.z = z
          p.vx = Math.cos(theta) * speed
          p.vy = Math.sin(theta) * speed
          p.vz = speed * (rand() - .31)
          p.fall = size * (.28 + rand() * 2.2)
          p.radius = size * (.058 + .052 * rand())
          p.life = (k ? .38 : .29) + rand() * (major ? .68 : .42)
          p.t = -delay - (k ? rand() * .078 : 0)
        }
      }
    },
    draw(dt, hide) {
      let n = 0
      if (hide) rotor = 0
      for (let i = 0; i < limit; i++) {
        const p = slots[i]
        if (!p.life) continue
        const t = p.t += dt
        if (hide || t >= p.life) { p.life = 0; continue }
        if (t <= 0) continue
        // Analytic drag gives equal streak lengths at 30 and 120 fps.
        const u = t / p.life, t0 = Math.max(0, t - .058 + .026 * u)
        const d = -Math.expm1(-3.8 * t) / 3.8, d0 = -Math.expm1(-3.8 * t0) / 3.8
        head.setXYZW(n, p.x+p.vx*d, p.y+p.vy*d-p.fall*t*t, p.z+p.vz*d, p.radius*(1-.47*u))
        tail.setXYZW(n++, p.x+p.vx*d0, p.y+p.vy*d0-p.fall*t0*t0, p.z+p.vz*d0, u)
      }
      geo.instanceCount = n
      mesh.visible = n > 0
      if (n) for (const a of [head, tail]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, n*4)
        a.needsUpdate = true
      }
    },
  }
}
