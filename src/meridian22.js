import { bytes431 } from './bytes431.js'
// Six-second emergency shutters. A modelled 30-degree arc and its driven
// leaf are repeated around the bearing. No per-frame geometry allocation.
import * as T from 'three'
import { campaign37 } from './transit36.js'
import {arc} from './route19.js'
import {carbonUV,normalMap,wear} from './lighting.js'
const tau=Math.PI*2, smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const epochs=[14,45,73,96,132,160,244,278,305,335]
export function shutter(t,stage) {
  const index=epochs.findIndex(at=>t>=at-9 && t<at+1)
  if(index<0)return null
  const age=t-epochs[index]+9
  const phase=Math.min(6,Math.max(0,age-1.35))
  // The minute hand winds back on the sixth tick.
  const tooth=Math.floor(phase)
  const spin=(tooth+smooth((phase-tooth)/.24)-6*smooth((age-7.35)/.65))*Math.PI/6
  const depth=-165+age*11+69*smooth((age-5.65)/3.42)+Math.max(0,age-8.6)*22
  return {index,age,spin,depth,open:smooth((age-6.75)/1.74),side:(index+stage)%2?1:-1,
    glow:smooth(age/1.3)*(1-smooth((age-8.7)/1.24)),phase}
}
export function unpack(bytes,slots=false){
  const mats=[0x233144,0xb8c5ce,0xdb9144,0x111829,0xeaffff,0xff5720,0x546784,0xffd18d].map(c=>new T.Color(c))
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const cabins=view.getUint32(0)===0x53413233
  if(!cabins && view.getUint32(0)!==0x53413232)throw Error('Meridian geometry header')
  let offset=4
  const parts=[]
  for(let j=0;j<(cabins?1:2);j++){
    const count=view.getUint32(offset,true)*3;offset+=4
    if(!count||count*10>bytes.length-offset)throw Error('Meridian geometry size')
    const p=new Float32Array(count*3),n=new Int8Array(count*3),color=new Float32Array(count*3),ink=new Float32Array(count)
    const ids=slots?new Uint8Array(count):null
    for(let i=0;i<count;i++,offset+=10){
      for(let d=0;d<3;d++){
        p[3*i+d]=view.getInt16(offset+d*2,true)/(cabins?1000:1600)
        n[3*i+d]=view.getInt8(offset+6+d)
      }
      const k=view.getUint8(offset+9)
      if(ids)ids[i]=k
      mats[k].toArray(color,i*3)
      ink[i]=k===7?2:k===4?1:k===5?.5:0
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(p,3))
    geo.setAttribute('normal',new T.BufferAttribute(n,3,true))
    geo.setAttribute('color',new T.BufferAttribute(color,3))
    if(ids)geo.setAttribute('slot30',new T.BufferAttribute(ids,1))
    geo.setAttribute('conduit',new T.BufferAttribute(ink,1))
    carbonUV(geo,.78)
    parts.push(geo)
  }
  if(offset!==bytes.length)throw Error('Meridian geometry tail')
  return parts
}
export function meridian(scene) {
  const rig=new T.Group()
  rig.visible=false
  scene.add(rig)
  const palette=[0x68dfff,0xdda6ff,0xff8c44,0xffda8c,0x76fbff]
  const warm=new T.Color(0xffa057)
  const tint={value:new T.Color()},drive={value:0}
  const sweep={value:0}
  const metal=new T.MeshStandardMaterial({roughness:.49,metalness:.71,vertexColors:true,
    normalMap,roughnessMap:wear,normalScale:new T.Vector2(.27,.27),envMapIntensity:1.2})
  metal.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{tint,drive,sweep})
    s.vertexShader=`attribute float conduit;
      varying vec4 signal;
      `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      signal=vec4(conduit,float(gl_InstanceID),position.y,position.x);`)
    s.fragmentShader=`varying vec4 signal;
      uniform vec3 tint;
      uniform float drive,sweep;
      `+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float ceramic=smoothstep(.31,.55,vColor.r);
      roughnessFactor=clamp(roughnessFactor*(1.12-.38*ceramic),.18,.69);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor=mix(.81,.36,ceramic)*(1.-step(.3,signal.x));`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float ch=signal.x;
      float delay=sweep-signal.y-.082*signal.z;
      float windowOn=smoothstep(-.16,.21,delay);
      // Bounce is confined to each pressure rack. Vary the amber return as
      // the acknowledgement travels from its cabin seals to the outer gantry.
      vec2 panel=max(abs(signal.wz-vec2(23.13,0.))-vec2(2.27,2.21),vec2(0.));
      float bounce=windowOn/(1.+1.72*dot(panel,panel));
      float crest=1.-smoothstep(.0,.63,abs(delay-.18));
      float relayPass=(1.-smoothstep(0.,.71,abs(delay-.62)))*smoothstep(26.,30.,signal.w);
      totalEmissiveRadiance+=drive*(vec3(.16,.054,.009)*bounce*(.35+crest)+tint*relayPass*.14)*(1.-step(.3,ch));
      vec3 cabin=vec3(1.,.51,.14)*(.09+windowOn*2.7);
      totalEmissiveRadiance+=drive*(ch>1.5?cabin:ch>.8?tint*(1.+relayPass*1.1):ch*vec3(1.,.17,.025));`)
  }
  const scratch=new T.Object3D()
  let bearing,leaf,lantern,relay
  const pulseMat=new T.ShaderMaterial({uniforms:{tint,drive},transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform vec3 tint;uniform float drive;varying vec2 v;
   void main(){float r=length(v-.5)*2.;float a=exp(-30.*abs(r-.70))*.32+exp(-146.*abs(r-.699))*.33;
   gl_FragColor=vec4(tint,a*min(1.5,drive));
   #include <colorspace_fragment>
   }`})
  const pulse=new T.Mesh(new T.PlaneGeometry(29.25,29.25),pulseMat)
  rig.add(pulse)
  const meshes=uri=>unpack(bytes431(uri.split(',')[1]))
  function batch(geo){
    const group=new T.InstancedMesh(geo,metal,12)
    group.frustumCulled=false
    rig.add(group)
    // A late quality change can occur mid-opening. Discard the last leaf's offset.
    scratch.position.set(0,0,0)
    for(let i=0;i<12;i++){
      scratch.rotation.set(0,0,i*tau/12)
      scratch.updateMatrix()
      group.setMatrixAt(i,scratch.matrix)
    }
    group.instanceMatrix.needsUpdate=true
    return group
  }
  function make(fine){
    if(!bearing){
      ;[bearing,leaf]=meshes(ASSETS.meridian22).map(batch)
      leaf.instanceMatrix.setUsage(T.DynamicDrawUsage)
    }
    if(!fine || lantern || !ASSETS.lantern23)return
    lantern=batch(meshes(ASSETS.lantern23)[0])
    if(ASSETS.relay23)relay=batch(meshes(ASSETS.relay23)[0])
  }
  return function draw(game,route,settings,key){
    rig.visible=false
    if(!game || !route.active || settings.quality===0 || settings.calm || !ASSETS.meridian22)return
    const s=game.stage, shot=shutter(game.timer,s)
    if(!shot)return
    // Suppress the entire decorative shutter pass, including the last
    // half-second after the image fades. Keep the other flight modes and
    // the underlying ten-station schedule intact.
    if(((s===3 && epochs[shot.index]===160)||(s===4 && epochs[shot.index]===45)) && campaign37(game))return
    make(settings.quality===2)
    rig.visible=true
    const {index,age,depth,spin,open,side,glow,phase}=shot
    const scale=[1.22,1.08,1.27,1.18,1.42][s]
    arc(rig,route,depth)
    rig.scale.setScalar(scale)
    // A failed earlier expedition left the foundry gate lying on its side.
    if(s===2){
      // Keep the uppermost arc below the ventral camera even on the descent.
      const pass=smooth((depth+84)/56)
      rig.position.y-=17+5*open+21*pass
      rig.rotation.x+=1.03
      rig.position.x+=side*(11+13*pass)
    }
    if(s===3)rig.rotation.y+=side*.31
    rig.rotation.z+=side*(.25+.077*age)
    bearing.rotation.z=spin*.25*side
    leaf.rotation.z=-spin*side-age*.15
    tint.value.set(palette[s])
    if(lantern){
      lantern.visible=settings.quality===2
      lantern.rotation.z=bearing.rotation.z
      lantern.position.z=-2.2*open
      sweep.value=2*phase+.35
    }
    if(relay){
      relay.visible=settings.quality===2
      relay.rotation.z=bearing.rotation.z
      // Keep the bridge fixed in depth when the pressure cabins pull back.
      relay.position.z=0
    }
    const beat=Math.exp(-5.5*(phase%1))
    drive.value=glow*(.7+.62*beat+open*1.3)
    for(let j=0;j<12;j++){
      const angle=j*tau/12, r=open*(j%2?3.5:2.3)
      scratch.position.set(Math.cos(angle)*r,Math.sin(angle)*r,.85+r*.62)
      scratch.rotation.set(0,0,angle+.085*open)
      scratch.updateMatrix()
      leaf.setMatrixAt(j,scratch.matrix)
    }
    leaf.instanceMatrix.needsUpdate=true
    pulse.position.z=1.65+open*2.5
    pulse.scale.setScalar(1+.27*open)
    // Light washes across the player's hull rather than flashing the screen.
    const az=phase*tau/6+bearing.rotation.z+rig.rotation.z
    const spill=settings.quality===2 ? .34*glow*(1-open) : 0
    key.color.set(palette[s]).lerp(warm,spill)
    key.position.set(side*7+Math.cos(az)*6*spill,5+Math.sin(az)*6*spill,Math.max(-6,Math.min(6,depth)))
    key.intensity=glow*(.27+2.7*Math.exp(-Math.pow((age-8.67)*2.5,2)))
    return {index,open,phase,side,age,glow,depth}
  }
}
