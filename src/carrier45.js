import * as T from 'three'
import {bend33,attitude33} from './corridor33.js'

// Keep the long hull away from special traffic and the two gate openings.
// Passes start beyond the fog, end behind the lens. The first starts in view.
const passes=[[-5,11,1],[117,128,-1],[193,210,1],[211,232,-1],[302,331,1]]
export function position45(hull,time){
 for(const [begin,end,sign] of passes){
  if(time<begin || time>=end) continue
  const u=(time-begin)/(end-begin), z=-376+474*u
  bend33(hull.position.set(sign*(54+1.5*Math.cos(u*4)),15+Math.sin(u*6),z))
  attitude33(hull,-z,.017*sign,.005,.055*sign)
  return true
 }
 return false
}
// The entire convoy lane is swept clear in lane coordinates. Never teleport
// rocks at the bow when the ship arrives or turn off the field to hide them.
export function clearLane45(p,size){
 const y=p.y-15, pad=28+size
 if(Math.abs(y)<pad && Math.abs(p.x)>16){
   const amount=T.MathUtils.smoothstep(Math.abs(p.x),16,25)
   p.y+=(Math.sign(y||1)*pad-y)*amount
 }
 return p
}

let geometry,material
function exhaust(){
 if(!geometry){
  geometry=new T.InstancedBufferGeometry()
  const cone=new T.CylinderGeometry(.042,1.19,1,18,1,true)
  cone.translate(0,.5,0).rotateX(Math.PI/2)
  geometry.setIndex(cone.index)
  geometry.setAttribute('position',cone.attributes.position)
  geometry.setAttribute('uv',cone.attributes.uv)
  geometry.setAttribute('port',new T.InstancedBufferAttribute(new Float32Array([-6.64,-3.98,-1.32,1.32,3.98,6.64]),1))
  geometry.instanceCount=6
  material=new T.ShaderMaterial({
   uniforms:{clock:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute float port; uniform float clock; varying vec3 flow;
   void main(){
    vec3 p=position; float v=p.z;
    float phase=clock*9.+port;
    p.z*=22.+4.*cos(phase*.6)+5.*(1.-abs(port)/7.);
    p.x+=port;
    p.z+=40.39;
    flow=vec3(v,phase,port);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`varying vec3 flow;
   void main(){
    float u=flow.x; float f=pow(1.-u,2.);
    float wave=pow(.5+.5*cos(35.*u-flow.y),4.);
    vec3 col=mix(vec3(.04,.31,1.),vec3(.61,1.,1.),exp(-u*7.));
    gl_FragColor=vec4(col,f*(.6+.3*wave));
   }`
  })
 }
 const m=new T.Mesh(geometry,material)
 m.frustumCulled=false
 return m
}
export function install45(m,flare){
 const group=new T.Group()
 group.name='stern45'
 group.add(exhaust())
 for(const side of [-1,1]){
  const aura=flare(0x247bff,13)
  aura.position.set(3.96*side,0,40.9)
  group.add(aura)
  for(let i=0;i<3;i++){
   const hot=flare(0xb2fbff,4.7)
   hot.position.set(side*(1.32+2.66*i),0,40.7)
   group.add(hot)
  }
 }
 m.add(group)
 return m
}
export function thrust45(m,t,calm){
 const g=m.getObjectByName('stern45')
 const clock=calm?0:t
 g.children[0].material.uniforms.clock.value=clock
 for(let i=1;i<g.children.length;i++)
  g.children[i].scale.setScalar((i%4===1?13:4.7)*(1+.065*Math.sin(clock*17+i)))
}
