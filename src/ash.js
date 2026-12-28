import * as T from 'three'
// A bounded pool of camera-facing cloud lobes. Hot interiors cool before the dust disperses.
export function ashField(scene, count = 36) {
  const sheet = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {},
      vertexShader: `varying vec2 v; varying vec3 params;
   void main(){v=position.xy;params=instanceColor;
   vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
   p.xy+=v*instanceMatrix[0][0];gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 v; varying vec3 params;
   float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
   float noise(vec2 p){vec2 f=fract(p);p=floor(p); f=f*f*(3.-2.*f);return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);}
   void main(){
    float a=params.x; float d=length(v); if(d>1.)discard;
    // Roll the plume at its rim, leaving the interior close to the ignition point.
    float curl=(1.-d)*a*1.25;
    vec2 uv=(v+vec2(-v.y,v.x)*curl)*(3.5-a*1.15)+params.y;uv.y-=a*.62;
    mat2 rot=mat2(1.53,1.36,-1.36,1.53);
    float n=.56*noise(uv)+.26*noise(rot*uv+a)+.13*noise(rot*rot*uv)+.05*noise(rot*rot*rot*uv);
    float body=1.-d+(n-.54)*1.15;
    float fire=(1.-smoothstep(.03,.55,a))*smoothstep(.24,.88,body);
    vec3 c=mix(vec3(.016,.018,.029),vec3(.31,.25,.21),clamp(n*1.55+v.y*.27-.45,0.,1.));
    // Dark, cooling folds in front of an incandescent backlit edge.
    float edge=1.-smoothstep(.015,.19,abs(body-.42));
    float folds=smoothstep(.29,.65,n+.1*v.y);
    float rim=edge*folds*(1.-smoothstep(.05,.71,a));
    c*=.55+.45*folds;
    c+=vec3(1.,.17,.018)*fire*(1.1+1.54*folds)+vec3(.7,.83,.33)*pow(fire,3.);
    c+=vec3(1.,.4,.065)*rim;
    float opacity=smoothstep(.03,.7,body)*(1.-smoothstep(.6,1.,d))*(1.-a)*params.z;
    gl_FragColor=vec4(c,opacity);
    #include <colorspace_fragment>
   }`,
    }),
    count,
  )
  scene.add(sheet)
  sheet.frustumCulled = false
  sheet.renderOrder = 1
  sheet.count = 0
  const m = new T.Matrix4(),
    col = new T.Color(),
    queue = []
  function puff(x, y, z, size, age, key, density) {
    if (age < 0 || age >= 1 || sheet.count === count) return
    const r = size * (0.25 + Math.sqrt(age) * 1.19),
      i = sheet.count++
    sheet.setMatrixAt(i, m.makeScale(r, r, r).setPosition(x, y, z))
    sheet.setColorAt(i, col.setRGB(age, key, density))
  }
  return {
    reset() {
      sheet.count = 0
    },
    plume(x, y, z, size, t, seed, density, n = 9) {
      for (let j = 0; j < n; j++) {
        const k = seed + j * 13.277,
          age = (t - (j % 4) * 0.061) / (1.15 + 0.33 * Math.sin(k))
        if (age < 0 || age >= 1) continue
        let r = size * (0.44 + Math.sin(k * 2) * 0.3) * (1 - Math.exp(-age * 5))
        puff(
          x + r * Math.sin(k),
          y + r * Math.cos(k) + age * size * 0.38,
          z + size * (0.27 * Math.sin(k * 9) + age * 0.4),
          size * (0.48 + 0.21 * Math.cos(k * 4)),
          age,
          k,
          density,
        )
      }
    },
    add(a, f, seed = 0) {
      queue.push({
        x: a.x * f,
        y: a.y * f,
        z: -a.z + f * 0.74,
        r: f * (a.big ? 7.2 : a.mini ? 4.8 : a.heavy ? 2.6 : 1.36),
        t: 0,
        seed,
        big: a.big || a.mini,
      })
      if (queue.length > 9) queue.shift()
    },
    draw(dt, hide) {
      this.reset()
      if (hide) queue.length = 0
      for (let j = queue.length - 1; j >= 0; j--) {
        const p = queue[j]
        p.t += dt * (p.big ? 0.78 : 1.42)
        if (p.t > 1.7) {
          queue.splice(j, 1)
          continue
        }
        this.plume(p.x, p.y, p.z + p.t * 2.6, p.r, p.t, p.seed, p.big ? 0.84 : 0.68, p.big ? 13 : 4)
      }
      this.update()
    },
    update() {
      sheet.visible = sheet.count > 0
      if (!sheet.count) return
      sheet.instanceMatrix.needsUpdate = true
      if (sheet.instanceColor) sheet.instanceColor.needsUpdate = true
    },
  }
}
