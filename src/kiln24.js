import { bytes431 } from './bytes431.js'
import * as T from 'three'
import { unpack } from './meridian22.js'
import { normalMap, wear } from './lighting.js'
import { arc } from './route19.js'

// Shared hydraulic cycle drives the banks of induction coils, relief vents
// and embers. Instance translations wrap only beyond the player and fog.
export function kilns(field) {
  const root = new T.Group()
  root.name = 'Kiln24'
  root.visible = false
  const clock = { value: 0 },
    power = { value: 0 }
  const count = 8,
    pointCount = 73
  const anchor = new T.Object3D(),
    local = new T.Object3D(),
    matrix = new T.Matrix4()
  let towers, vents
  const cycle = `float pulse(float t,float id){
    float f=fract(t*.31+id*.382);
    return smoothstep(.07,.34,f)*(1.-smoothstep(.36,.84,f));
 }`
  function prepare() {
    const binary = bytes431(ASSETS.kiln24.split(',')[1])
    const [body] = unpack(binary)
    const steel = new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.72,
      roughness: 0.56,
      normalMap,
      roughnessMap: wear,
      normalScale: new T.Vector2(0.33, 0.33),
      envMapIntensity: 1.31,
    })
    steel.onBeforeCompile = (s) => {
      s.uniforms.forgeTime = clock
      s.uniforms.power24 = power
      s.vertexShader =
        'attribute float conduit; varying vec3 bank24;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nbank24=vec3(position.y,conduit,float(gl_InstanceID));',
        )
      s.fragmentShader =
        `varying vec3 bank24; uniform float forgeTime,power24;
        ${cycle}
        ` +
        s.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
        float load=.18+power24*pulse(forgeTime,bank24.z);
        float coil=exp(-.17*abs(bank24.x-2.))*load;
        float bands=abs(bank24.y-.5)<.02 ? 1. : 0.;
        vec3 heat=vec3(1.,.088,.009);
        totalEmissiveRadiance+=heat*(coil*.32+bands*(.49+1.67*load));
        if(bank24.y>1.5) totalEmissiveRadiance+=vec3(2.4,.61,.085)*(.64+load);
        else if(bank24.y>.8)totalEmissiveRadiance+=vec3(.23,1.6,2.7);
        `,
        )
    }
    towers = new T.InstancedMesh(body, steel, count)
    const puff = new T.BufferGeometry()
    puff.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    puff.setIndex([0, 1, 2, 0, 2, 3])
    // The vertex buffer is a single copy. Expand a deterministic spray on GPU.
    const quads = new T.InstancedMesh(
      puff,
      new T.ShaderMaterial({
        uniforms: { clock },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
       uniform float clock; varying vec2 uv24; varying vec3 tint;
       ${cycle}
       void main(){
         int n=gl_InstanceID%${pointCount};
         float j=float(n),id=float(gl_InstanceID/${pointCount});
         float charge=pulse(clock,id), a=j*2.399963+id;
         float seed=fract(sin(j*.76+id)*789.23);
         float t=fract(clock*(.44+.39*seed)+j*.618034);
         float r=1.72+(.5+seed)*t*t*1.83;
         vec3 p=vec3(cos(a)*r,5.35+t*(4.+9.*charge),sin(a)*r);
         vec2 span=vec2(.026+.054*seed,.16+.21*charge);
         float heat=sin(3.14159*t)*(.33+charge);
         tint=vec3(3.1,.41+.64*seed,.05)*heat;
         if(n==0){
           p=vec3(0.,6.35,0.);
           span=vec2(5.4,2.8+charge*2.);
           tint=vec3(1.84,.24,.017)*(.29+.91*charge);
         }
         vec4 eye=modelViewMatrix*instanceMatrix*vec4(p,1.);
         uv24=position.xy;
         eye.xy+=uv24*span;
         gl_Position=projectionMatrix*eye;
       }`,
        fragmentShader: `varying vec2 uv24; varying vec3 tint;
      void main(){float s=max(0.,1.-dot(uv24,uv24));
        gl_FragColor=vec4(tint,s*s*s);
        #include <colorspace_fragment>
      }`,
      }),
      count * pointCount,
    )
    // Instance matrix advances once per tower, particles use gl_InstanceID.
    quads.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(count * 16), 16, false, pointCount)
    // Three's stock sphere builder assumes one matrix per quad when sorting.
    quads.boundingSphere = new T.Sphere(new T.Vector3(0, 0, -106), 280)
    vents = quads
    for (const mesh of [towers, vents]) {
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      root.add(mesh)
    }
  }
  function draw(route, travel, t, show, calm, opening=0) {
    root.visible = !!(show && ASSETS.kiln24)
    if (!root.visible) return
    if (root.parent !== field) field.add(root)
    if (!towers) prepare()
    clock.value = calm ? 0 : t
    power.value = calm ? 0 : 1
    vents.visible = !calm
    for (let j = 0; j < count; j++) {
      const z = 26 - ((j * 34 + 66 - (travel % 272) + 272) % 272)
      arc(anchor, route, z)
      anchor.updateMatrix()
      const side = j % 2 ? -1 : 1
      local.position.set(side * (13.94 + 13*opening + 1.08 * Math.cos(j * 2.1)), -2.9 + 1.1 * Math.sin(j * 3.89), 0)
      local.rotation.set(0, j * 0.73, -side * 0.062)
      local.scale.setScalar(0.88 + 0.11 * Math.cos(j * 2.6))
      local.updateMatrix()
      matrix.multiplyMatrices(anchor.matrix, local.matrix)
      towers.setMatrixAt(j, matrix)
      vents.setMatrixAt(j, matrix)
    }
    towers.instanceMatrix.needsUpdate = vents.instanceMatrix.needsUpdate = true
  }
  draw.prime431 = () => {
    if (!ASSETS.kiln24) return null
    if (!towers) prepare()
    return root
  }
  return draw
}
