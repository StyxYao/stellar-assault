import { bytes431 } from './bytes431.js'
// Choir towers share one mesh, including their lights. At speed the central
// flight lane stays empty. Follow the same spline as the broken deck below.
import * as T from 'three'
import { arc } from './route19.js'
import { unpack } from './meridian22.js'
import { normalMap,wear } from './lighting.js'
let towers, clock
const anchor=new T.Object3D(), local=new T.Object3D(), basis=new T.Matrix4()
export function spires26(){
  if (towers) return towers
  const bytes=bytes431(ASSETS.spire26.split(',')[1])
  const [geo]=unpack(bytes)
  const skin=new T.MeshStandardMaterial({
    color:0xcbd1dc,vertexColors:true,metalness:.64,roughness:.49,
    roughnessMap:wear,normalMap,normalScale:new T.Vector2(.31,.31),envMapIntensity:1.03
  })
  geo.setAttribute('beaconId',new T.InstancedBufferAttribute(new Float32Array(24),1).setUsage(T.DynamicDrawUsage))
  clock={value:0}
  skin.onBeforeCompile=s=>{
    s.uniforms.turn26=clock
    s.vertexShader='attribute float conduit, beaconId; varying vec3 nave;\n'+s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nnave=vec3(conduit,position.y,beaconId);')
    s.fragmentShader='uniform float turn26; varying vec3 nave;\n'+s.fragmentShader.replace(
      '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float beacon=pow(.5+.5*cos(nave.y*.45-turn26*2.1+nave.z*1.32),8.);
      if(nave.x>1.5) totalEmissiveRadiance+=vec3(1.,.55,.16)*(.53+1.4*beacon);
      else if(nave.x>.75) totalEmissiveRadiance+=vec3(.23,.85,1.3)*(.7+beacon);
      // Cool recesses at the base, warm metal catching light near the crowns.
      reflectedLight.indirectDiffuse*=mix(vec3(.46,.61,.9),vec3(1.06,.97,.86),smoothstep(-14.,12.,nave.y));`)
  }
  towers=new T.InstancedMesh(geo,skin,24)
  towers.name='Choir IV'
  towers.frustumCulled=false
  towers.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return towers
}
export function directSpires26(route,travel,t,quality,capital,calm,opening=0,clearance=0){
  clock.value=calm?0:t
  let count=0
  const step=quality===0?2:1
  for(let j=0;j<12;j+=step)for(let dir=-1;dir<=1;dir+=2){
    const n=j*2+(dir+1)/2
    // Unequal lateral silhouettes keep the horizon open on alternate bends.
    const distant=(j+(dir+1)/2)%3===1
    const z=37-((j*30+dir*5+73+Math.sin(n*1.7)*3-travel%360+360)%360)
    if(z>29 || z < (quality===0?-185:-273)) continue
    arc(anchor,route,z)
    anchor.updateMatrix()
    const scale=(distant?1.45:.76)+.21*Math.cos(n*4.1)
    const x=(distant?51:25)+4.3*Math.cos(j*1.53+dir)
    local.position.set(dir*x*(capital?1.51:1+.72*opening),-4+Math.sin(n*2.33)*12,0)
    if(dir<0 && clearance) local.position.x-=clearance*T.MathUtils.smoothstep(z,-143,-48)*46
    local.scale.set(scale,scale*(.94+.21*Math.sin(j*1.98)),scale)
    local.rotation.set(0,n*1.77,dir*.045*Math.sin(j*1.23))
    local.updateMatrix()
    towers.geometry.attributes.beaconId.setX(count,n)
    towers.setMatrixAt(count++,basis.multiplyMatrices(anchor.matrix,local.matrix))
  }
  towers.geometry.attributes.beaconId.needsUpdate=true
  towers.count=count
  towers.instanceMatrix.needsUpdate=true
}
