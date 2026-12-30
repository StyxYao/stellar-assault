import { bytes431 } from './bytes431.js'
// Resistive collars around quartz inclusions, all in one opaque pass.
// Bend the local ray inside the crystal, leaving projectile depth intact.
import * as T from 'three'
import { arc } from './route19.js'
import { unpack } from './meridian22.js'
let crystals
const anchor=new T.Object3D(), local=new T.Object3D(), basis=new T.Matrix4()
const drive={value:new T.Vector2()}
export function strata30(bytes){
  if(crystals)return crystals
  bytes??=bytes431(ASSETS.strata30.split(',')[1])
  const [geo]=unpack(bytes,true)
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.41,metalness:.68})
  mat.onBeforeCompile=s=>{
    s.uniforms.storm30=drive
    s.vertexShader='attribute float slot30; varying vec4 quartz; varying vec3 inside30;\n'+s.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      quartz=vec4(position,slot30);
      mat4 mv30=modelViewMatrix*instanceMatrix;
      inside30=normalize((vec4(normalize((mv30*vec4(position,1.)).xyz),0.)*mv30).xyz);`)
    s.fragmentShader='uniform vec2 storm30; varying vec4 quartz; varying vec3 inside30;\n'+s.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      float slot=quartz.w;
      bool quartzBody=slot>4.5 && slot<6.5;
      float fault=step(5.5,slot);
      if(quartzBody)diffuseColor.rgb=mix(vec3(.061,.019,.22),vec3(.17,.11,.39),fault);`).replace(
      '#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(quartzBody){metalnessFactor=.17;roughnessFactor=.21+.078*fault;}`).replace(
      '#include <opaque_fragment>',`
      vec3 p=quartz.xyz+inside30*(1.15+.53*fault);
      float line=dot(p,vec3(.87,.48,-.61))+.48*abs(p.z+.37*p.y);
      float aa=max(.012,fwidth(line));
      float sliver=1.-smoothstep(.008,.025+aa,abs(fract(line*.74)-.5));
      float twin=1.-smoothstep(.012,.036+aa,abs(fract((line-.5*p.x+.23*abs(p.y))*1.78)-.5));
      float focus=(1.-smoothstep(.15,.64,aa));
      float veins=focus*(sliver+.52*twin)*(.32+.68*max(0.,sin(line*1.4+p.x)));
      float pulse=storm30.y;
      float y=abs(quartz.y);
      float wave=pow(.5+.5*cos(.68*y-2.4*storm30.x),5.);
      vec3 icy=vec3(.13,.8,1.42);
      if(quartzBody){
        float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        vec3 tint=mix(vec3(.52,.06,1.32),icy,.5+.48*sin(line*.56+p.z));
        float liquid=.058+.15*grazing+.21*veins+.048*wave;
        float charge=pulse*(.27+.53*wave+veins)*(.2+.8*exp(-.17*y));
        outgoingLight+=tint*liquid+icy*charge;
      }else if(abs(slot-4.)<.5)outgoingLight+=icy*(.34+.9*pulse);
      else if(slot>6.5)outgoingLight+=vec3(1.,.35,.045)*.96;
      #include <opaque_fragment>`)
  }
  crystals=new T.InstancedMesh(geo,mat,24)
  crystals.frustumCulled=false
  crystals.name='Strata II'
  crystals.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return crystals
}
export function directStrata30(route,travel,t,quality,capital,calm,beams,opening=0){
  let count=0,charge=0
  for(const b of beams||[])if(b.type===1)
    charge=Math.max(charge,1-T.MathUtils.smoothstep(b.t,.12,1.3))
  drive.value.set(calm?0:t,calm?0:charge)
  for(let j=0;j<12;j+=quality===0?2:1)for(let side=-1;side<=1;side+=2){
    const n=2*j+(side+1)/2
    const z=38-((j*30+side*7+64+Math.sin(n)*3-travel%360+360)%360)
    if(z>30||z<(quality===0?-185:-285))continue
    arc(anchor,route,z)
    anchor.updateMatrix()
    const outer=n%5===1||n%5===4
    const offset=outer?40:24
    local.position.set(side*(offset+2.8*Math.sin(n*2.71))*(capital?1.48:1+.79*opening),8*Math.sin(n*3.8)-2,0)
    local.rotation.set(.26*Math.sin(n),n*1.78,side*(.23+.19*Math.cos(n*2.4)))
    local.scale.setScalar((outer?1.52:1.02)+.19*Math.sin(n*1.53))
    local.updateMatrix()
    crystals.setMatrixAt(count++,basis.multiplyMatrices(anchor.matrix,local.matrix))
  }
  crystals.count=count
  crystals.instanceMatrix.needsUpdate=true
  return drive.value
}
