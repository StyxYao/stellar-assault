// One section of a phased accelerator, repeated around the bore. Use the
// same camera and lane tangent as the gameplay geometry throughout the jump.
import * as T from 'three'
import { Kit } from './models.js'
import { arc } from './route19.js'
import { bendUniform33 } from './corridor33.js'
const tau=2*Math.PI
function accelerator(){
  const carrier=new T.Group(), stator=new Kit(),k=new Kit()
  for(const r of [21.6,24,28,30.5]){
    stator.hoop(0x27394e,r,.6,-.7,false,128)
    stator.hoop(0x95acbf,r,.16,.02,false,128)
  }
  carrier.add(stator.done())
  k.chamfer=true
  k.box(0x324154,25.9,0,0,8.2,4.7,3)
  k.box(0xb0bccc,23.4,0,1.25,4.1,3.65,1.6,0,false,.22)
  k.box(0x495465,30,0,0,4,3.2,4.2)
  k.chamfer=false
  for(const d of [-1,1]){
    k.box(0x141b2a,26,d*1.45,2,8,.5,.7)
    k.box(0xe07833,26.8,d*1.45,2.39,2.9,.34,.11)
    k.box(0xe6ffff,23,d*1.45,2.4,2.55,.16,.12,0,true)
    for(let i=0;i<6;i++) k.box(i%3?0x92bace:0xfc9541,28+i*.65,d*.7,2.22,.31,.75,.2,0,i===2)
    k.box(0x7791ad,24,d*2.13,0,4,.27,7)
  }
  k.box(0x172136,22,0,2,3,1.76,.84)
  k.box(0x7affff,21.25,0,2.46,1.3,1.32,.12,0,true)
  for(const m of k.done().children){
    const ring=new T.InstancedMesh(m.geometry,m.material,28)
    for(let i=0;i<28;i++)ring.setMatrixAt(i,new T.Matrix4().makeRotationZ(i*tau/28))
    carrier.add(ring)
  }
  return carrier
}
const shared=`
uniform float clock36, gate36, drive36, flash36, inside36, calm36, departure36;
uniform vec3 hue36;
float spike(float x){return 1./(1.+x*x);}
float hash(float n){return fract(sin(mod(n,913.)*13.71)*4163.235);}
`
export function slipstream36(world,camera){
  const root=new T.Group(), gate=new T.Group(), hull=accelerator()
  root.visible=false
  world.add(root)
  root.add(gate)
  gate.add(hull)
  const uniforms={lane:{value:bendUniform33},inv:{value:camera.projectionMatrixInverse},axes:{value:camera.matrixWorld},hue36:{value:new T.Color()}}
  for(const key of ['clock36','gate36','inside36','drive36','flash36','departure36','calm36'])uniforms[key]={value:0}
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,vertexShader:`
      uniform mat4 inv,axes;
      varying vec3 ray;
      void main(){
        ray=mat3(axes)*(inv*vec4(position.xy,1.,1.)).xyz;
        gl_Position=vec4(position.xy,.999995,1.);
      }`,
    fragmentShader:shared+`
    uniform vec4 lane;
    varying vec3 ray;
    void main(){
      vec2 p=ray.xy/max(.1,-ray.z)-lane.xy;
      float r=max(.001,length(p)),a=atan(p.y,p.x);
      float t=clock36, d=log(r);
      float f=a+sin(2.*a-1.2*d+.35*t)*.22+.65*d-.18*t;
      float gas=.51+.22*sin(5.*f+sin(7.*a+d*4.))+.16*sin(11.*f-d)+.1*sin(23.*f+cos(14.*f));
      float wall=smoothstep(.06,.75,r);
      vec3 light=mix(vec3(.29,.073,.63),hue36,smoothstep(.15,.89,gas));
      vec3 rgb=vec3(.003,.006,.025)+light*(.025+pow(max(0.,gas),3.)*(.28+wall)*.64);
      float fog=spike(16.*r);
      rgb+=hue36*fog*(.42+drive36)+vec3(.8,.94,1.)*spike(99.*r);
      // Vary the length and density of each radial filament independently.
      for(int i=0;i<3;i++){
        float b=(a/6.2831853+.5)*float(320+i*192)+float(i)*13.4;
        float h=hash(floor(b)),v=hash(floor(b)+31.);
        float z=fract(d*.39+v-t*(.54+.54*h)+.5)-.5;
        float width=.015+.08*h+.14*drive36;
        float line=spike((fract(b)-.5)*18.)*spike(z/width);
        rgb+=mix(hue36,vec3(.82,.89,1.),v)*line*h*h*(.17+wall+drive36*1.48);
      }
      rgb*=.72+.28*calm36;
      gl_FragColor=vec4(rgb,inside36);
    }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=-1000
  root.add(sky)
  const aperture=new T.Mesh(new T.PlaneGeometry(86,86),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p; void main(){p=position.xy/20.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:shared+`
      varying vec2 p;
      void main(){
        float r=length(p),a=atan(p.y,p.x),t=clock36;
        float v=(1.-r)*75.+2.2*sin(11.*a+t);
        float s=sin(3.*a+2.6*t);
        vec3 c=mix(vec3(1.,.36,.054),hue36,departure36);
        vec3 col=c*(spike((r-1.)*8.)*.46+spike((r-1.)*48.)*1.7);
        col+=vec3(1.2,1.8,2.)*spike((r-1.)*220.);
        col+=c*(.5+.46*s)*spike((r-.946)*113.)*2.;
        col+=c*spike((r-1.61)*149.)*smoothstep(-.45,-.28,cos(28.*a+t));
        col+=c*(.24+.24*cos(v+6.*t))*spike(v*.15)*(1.-smoothstep(.95,1.,r));
        col+=c*min(.8,spike(r*3.)*(.5+drive36));
        gl_FragColor=vec4(col,gate36);
      }`
  }))
  aperture.position.z=3.62
  gate.add(aperture)
  const wash=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}`,
    fragmentShader:shared+`
      varying vec2 p;
      void main(){
        float r=length(p);
        vec3 c=mix(hue36,vec3(.85,.96,1.),.68);
        gl_FragColor=vec4(c*(flash36*(.37+spike(p.y*10.)+r*r*.55)+drive36*.15*r*r),calm36);
      }`
  }))
  wash.frustumCulled=false
  wash.renderOrder=125
  root.add(wash)
  return (j,route,calm)=>{
    root.visible=j.active
    if(!j.active)return
    const t=j.time*(calm?.34:1)
    uniforms.clock36.value=t
    uniforms.hue36.value.set([0x48c6ff,0xad93ff,0xfd9367,0x6fffee,0x698dff][j.stage])
    uniforms.gate36.value=j.gate
    uniforms.inside36.value=j.inside
    uniforms.drive36.value=j.drive
    uniforms.flash36.value=j.flash
    uniforms.departure36.value=+!j.arrival
    uniforms.calm36.value=calm?.12:1
    gate.visible=j.gate>0
    sky.visible=j.inside>0
    wash.visible=j.drive>0
    if(gate.visible){
      arc(gate,route,-j.dist)
      hull.rotation.z=t*.076
      gate.scale.setScalar(.02+.98*j.gate)
    }
  }
}
