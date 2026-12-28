import * as T from 'three'
const pi = Math.PI,
  tau = pi * 2,
  sat = (x) => Math.min(1, Math.max(0, x)),
  smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
const a = new T.Object3D()
// Transparent, double-ended prisms. Each branch has two smaller children.
export function lattice() {
  const shell = new T.Group(),
    g = new T.OctahedronGeometry(1, 0)
  const mat = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { phase: { value: 0 }, glow: { value: 0 }, strength: { value: 1 } },
    vertexShader: `varying vec3 N,eye,p;varying vec3 colour;
 void main(){p=position;colour=instanceColor;
 vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);
 eye=q.xyz; N=normalMatrix*mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying vec3 N,eye,p,colour;uniform float phase,glow,strength;
 void main(){
 vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
 float edge=1.-smoothstep(.0,.046,min(min(abs(p.x),abs(p.y)),abs(p.z)));
 float split=pow(.5+.5*cos(p.y*22.+phase*2.+sin(p.x*9.)),4.);
 float fres=pow(1.-abs(dot(n,normalize(eye))),2.);
 float spec=pow(abs(dot(n,normalize(vec3(.44,.35,.77)))),9.);
 vec3 ink=mix(colour,vec3(1.,.19,.023),glow*.84);
 vec3 c=ink*(.07+split*.19+fres*.72)+vec3(.93,.84,.68)*(spec+edge*.8);
 gl_FragColor=vec4(c,strength*(.19+.41*edge+.11*fres));
 #include <colorspace_fragment>
 }`,
  })
  const crystals = new T.InstancedMesh(g, mat, 8 * 14 * 7)
  crystals.frustumCulled = false
  const hues = [0x64ceff, 0x775fff, 0xffac66, 0xe9faff, 0xbd59ff].map((x) => new T.Color(x))
  for (let i = 0; i < crystals.count; i++) crystals.setColorAt(i, hues[(i * 7 + Math.floor(i / 14)) % 5])
  shell.add(crystals)
  shell.userData.update = (t, crystal, merge, heat, pulse, q) => {
    let count = 0
    const u = mat.uniforms
    u.phase.value = t
    u.glow.value = heat
    u.strength.value = crystal ? 0.064 : 0.033 + 0.031 * (1 - merge)
    const layers = q === 0 ? 4 : 7
    for (let l = 0; l < layers; l++) {
      const dir = l % 2 ? -1 : 1
      const speed = l % 3 === 0 ? 0.11 : dir * (0.22 + l * 0.037)
      const angle = t * speed + 0.24 * l + 0.32 * Math.cos(0.57 * t + l)
      const breath = 1 + 0.058 * Math.cos(1.98 * t + l * 0.66) + pulse * 0.068 - heat * 0.13
      const R = (crystal ? 7.43 : 7.38) * Math.pow(0.771, l) * breath * (crystal ? 1 : 0.83 + 0.17 * merge)
      const Z = crystal ? -0.85 + l * 0.37 : -1.03 + l * 0.51
      const n = l % 2 ? 12 : 8
      for (let j = 0; j < n; j++) {
        const b = angle + (tau * j) / n
        const branch = (x, y, b, r, z, rank) => {
          const tx = x + Math.cos(b) * r,
            ty = y + Math.sin(b) * r
          a.position.set(tx, ty, z)
          a.rotation.set(
            0.39 * Math.sin(t * 0.86 + b * 4 + l),
            0.39 * Math.cos(t * 0.53 + 4 * b),
            b - pi / 2,
            'ZXY',
          )
          a.scale.set(r * 0.32, r * 0.68, r * 0.47)
          a.updateMatrix()
          crystals.setMatrixAt(count++, a.matrix)
          if (rank)
            for (const sign of [-1, 1])
              branch(
                tx * 0.85,
                ty * 0.85,
                b + sign * (1.23 + 0.54 * Math.cos(t * 0.81 + l)),
                r * 0.43,
                z + 0.16,
                rank - 1,
              )
        }
        branch(0, 0, b, R * 0.751, Z, q === 2 ? 2 : 1)
      }
    }
    crystals.count = count
    crystals.instanceMatrix.needsUpdate = true
  }
  return shell
}
// Each spiral is batched by hull. Trailing copies sample the same trajectory at earlier times.
// Copy visible facets into one untextured proxy per class. Never strip UVs
// from live hulls: emergency lighting and metal share cached blueprints.
// The distant echoes occupy only a few dozen pixels; drop tiny panel faces
// while preserving lit edges. Keep flat normals for the standard material.
function proxy(hull) {
  const pos=[], ink=[]
  for (const mesh of hull.children) {
    if (!mesh.isMesh) continue
    const {position,color}=mesh.geometry.attributes
    const P=position.array, C=color.array
    const lit=mesh.material.isMeshBasicMaterial
    const gain=lit?1.8:1
    for (let j=0;j<P.length;j+=9) {
      const x=P[j+3]-P[j],y=P[j+4]-P[j+1],z=P[j+5]-P[j+2]
      const a=P[j+6]-P[j],b=P[j+7]-P[j+1],d=P[j+8]-P[j+2]
      const area=(y*d-z*b)**2+(z*a-x*d)**2+(x*b-y*a)**2
      if(area<(lit?.000003:.0003))continue
      for(let k=j;k<j+9;k++){pos.push(P[k]);ink.push(C[k]*gain)}
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(ink,3))
  g.computeVertexNormals()
  return g
}
export function procession(make) {
  const root = new T.Group()
  for (let i = 0; i < 5; i++) {
    const hull = make(i)
    const geo = proxy(hull)
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.53,
      roughness: 0.32,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      emissive: [0xb71836, 0x823fff, 0xff6a12, 0xffd870, 0x41dfff][i],
      emissiveIntensity: 0.19,
    })
    mat.forceSinglePass = true
    const ships = new T.InstancedMesh(geo, mat, 10)
    ships.frustumCulled = false
    for(let k=0;k<10;k++)ships.setColorAt(k, new T.Color().setScalar(1.26 - 0.098*k))
    root.add(ships)
  }
  return root
}
export function spiral(root, t, quality, calm) {
  const count = [3, 6, 10][quality]
  for (const [i, ships] of root.children.entries()) {
    const hand = i % 2 ? -1 : 1
    ships.count = count
    for (let k = 0; k < count; k++) {
      const u = sat((t - 0.37 - i * 0.17 - k * 0.187) / 5.58),
        f = smooth(u)
      const ang = (tau * i) / 5 + hand * (f * (calm ? 2.6 : 7.8) + k * 0.092)
      const r = 18 * (1 - f) + 2.5 + i * 0.94
      const z = -16 * (1 - f) + Math.sin(2 * pi * f) * 8 + Math.sin(ang * 2) * 3
      a.position.set(r * Math.cos(ang), r * Math.sin(ang), z)
      a.rotation.set(0.31 * Math.sin(ang), 0.25 * Math.cos(ang), ang - 1.57 + f * hand * 0.84, 'ZXY')
      a.scale.setScalar(
        (0.74 + (0.44 - i * 0.043) * Math.sin(pi * f)) *
          smooth(u / 0.18) *
          (1 - smooth((u - 0.64) / 0.36)) *
          (k === 0 ? 1.14 : 0.62 - k * 0.043),
      )
      a.updateMatrix()
      ships.setMatrixAt(k, a.matrix)
    }
    ships.instanceMatrix.needsUpdate = true
    ships.material.opacity = 1 - smooth((t - 6.6) / 1.67)
  }
}
