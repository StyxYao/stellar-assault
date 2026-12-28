// Boss-space charge mechanisms. One instanced batch for the five silhouettes.
// Derived only from the same countdown as the HUD, including pause and retry.
import * as T from 'three'
import { furyCycle } from './fury29.js'
import { tell } from './encounters.js'
const tau=Math.PI*2
const hues=[0xff6031,0xbe83ff,0xff912b,0xffea98,0x55eaff].map(x=>new T.Color(x))
const pose=new T.Object3D(), colour=new T.Color()
const {cos,sin}=Math
export function buildHerald() {
  // A rib with a hollow shadow down the middle and a sharpened leading edge.
  const rib=new T.OctahedronGeometry(1,0)
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec3 p,light;
    void main(){
      p=position;light=instanceColor;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying vec3 p,light;
    void main(){
      float crest=exp(-abs(p.x)*9.);
      float tip=smoothstep(.28,.84,p.y);
      float rim=smoothstep(.44,.84,abs(p.x)+abs(p.y)*.44);
      vec3 tint=mix(light,vec3(length(light)),.68*tip);
      gl_FragColor=vec4(tint*(.085+.72*crest+.65*rim+tip),1.);
      #include <colorspace_fragment>
    }`})
  const m=new T.InstancedMesh(rib,mat,96)
  m.frustumCulled=false
  m.setColorAt(0,hues[0])
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.instanceColor.setUsage(T.DynamicDrawUsage)
  return m
}
export function herald(m,body,b,stage,calm) {
  const age=b.t-b.release29
  const release=age>=0 && age<.53
  const k=release?age/.53:0
  const wind=release?1:tell(b)
  m.visible=wind>0 && !b.stun
  if(!m.visible)return
  m.position.copy(body.position)
  m.quaternion.copy(body.quaternion)
  m.scale.setScalar(1+.18*(calm?0:k))
  const phase=(furyCycle(b)+(release?2:0))%3
  const power=wind*wind
  const t=calm?0:b.t
  const out=calm ? 0 : k*(2-k)
  const energy=(.29+.84*power)*(calm?.53:1)*(1-k)
  let count=0
  function rib(x,y,z,a,w,h,v) {
    pose.position.set(x,y,z+out*3.9)
    pose.rotation.set(.11*sin(t+a),.17*cos(t*2+a),a-Math.PI*.5)
    pose.scale.set(w,h,w*.54)
    pose.updateMatrix()
    m.setMatrixAt(count,pose.matrix)
    colour.copy(hues[stage]).multiplyScalar(energy*v)
    m.setColorAt(count++,colour)
  }
  for (const d of [-1,1]) {
    if(stage===0) {
      // A pair of orbital lifts brake in sequence and draw in their rails.
      const x=d*(7.8-3.3*power+phase*.54+out*2)
      for(let i=0;i<18;i++){
        const y=(i-8.5)*.91
        const hot=Math.exp(-.7*(Math.abs(y)-7.5*(1-wind))**2)
        rib(x,y,1.5,d*.34*Math.sign(y),.13,.31+.62*hot,.37+hot)
        rib(x+d*.72,y,1.4,Math.PI*.5,.048,.45,.36)
      }
    } else if(stage===1) {
      // Opposed induction coils fold inward above the two gauntlets.
      for(let j=0;j<2;j++)for(let i=0;i<20;i++){
        const a=t*d*(j?1.2:-1.9)+tau*i/20
        const r=1.14+j*.67+1.52*(1-power)+out*3
        rib(d*(5.4+phase*.52)+r*cos(a),-.6+r*sin(a),4+j*.19,a+.93,.108,.29+j*.13,i%5?.46:1.62)
      }
    } else if(stage===2) {
      // Gullet ribs lock from the outside in, then the maw snaps shut.
      for(let i=0;i<19;i++){
        const u=(i-9)/9
        const arc=Math.sqrt(1-.91*u*u)
        const y=d*(4.9-2.56*power+out*1.9)*arc
        const heat=.5+.5*cos(u*10+phase*2-wind*9)
        rib(u*6.7,y,4.3,d*(Math.PI*.5+u*.73),.29,.29+heat*arc*1.32,.36+heat)
        rib(u*6.7,1.42*y,3.1,-d*u*.61,.082,.42,.48)
      }
    } else if(stage===3) {
      // Three pinions on each side, opened one pair at a time.
      for(let wing=0;wing<3;wing++)for(let i=0;i<14;i++){
        const u=i/13
        const a=(wing-1)*(.24+wind*.59)+.31-.63*u+.22*phase
        const r=3+u*(7+2*power+out*3)
        rib(d*r*cos(a),r*sin(a),.4+u,d>0?a-.47:Math.PI-a+.47,.155,1.45-u*.82,(wing===phase?1.25:.46)*(1-.53*u))
      }
    } else {
      // The two hands run in opposite directions and arrest at release.
      const angle=d*((1-wind)**2*4.7+phase*Math.PI/3+.38)
      for(let i=0;i<30;i++){
        const a=d*(i+.5)*Math.PI/30
        const r=8.5+out*2.6
        rib(r*cos(a),r*sin(a),1.1,a,.056,i%5?.25:.69,i%5?.45:1.46)
      }
      const r=d>0?5.25:4.43
      rib(r*cos(angle),r*sin(angle),4,angle,.23,r-2,1.2)
    }
  }
  m.count=count
  m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
}
