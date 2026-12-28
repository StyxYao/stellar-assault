// Forty facets in each folded echo. The crease runs along local Y, from
// the previous branch point to the next generation. No extra draw per wing.
import * as T from 'three'
export function shard30() {
  const fan=new T.PlaneGeometry(1,1,4,5)
  const p=fan.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)
    p.setZ(i,.21*(1-2*Math.abs(x))*(1-2.2*y*y)-.19*y*y+.13*x*y)
  }
  fan.computeVertexNormals()
  fan.computeBoundingSphere()
  return fan
}
const hues=[0xff704a,0x936bff,0xffac4e,0x60b9ff,0x70faff]
export function petal30(texture,stage){
  const material=new T.MeshBasicMaterial({map:texture,alphaTest:.38,fog:false,side:T.DoubleSide})
  if(stage===5)return material
  const wave={value:new T.Vector3()},hue={value:new T.Color(hues[stage])}
  material.userData.wave=wave
  material.onBeforeCompile=s=>{
    s.uniforms.tint30=hue
    s.uniforms.pulse30=wave
    s.vertexShader='varying vec3 chamber30,face30;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      chamber30=(instanceMatrix*vec4(position,1.)).xyz;
      face30=normalize(normalMatrix*mat3(instanceMatrix)*normal);`)
    s.fragmentShader='uniform vec3 tint30,pulse30; varying vec3 chamber30,face30;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n30=normalize(face30);
      float radius30=length(chamber30.xy);
      float azimuth30=atan(chamber30.y,chamber30.x+.0001);
      float phi30=5.*azimuth30+radius30*.68+pulse30.x;
      float roll30=.5+.5*cos(phi30);
      float lobes30=roll30*roll30*roll30;
      float ridge30=abs(dot(n30,normalize(vec3(-.5,.72,.55))));
      float edge30=pow(1.-abs(n30.z),3.);
      float sweep30=1.-smoothstep(.03,.38,abs(radius30-pulse30.y));
      float sparkle30=pow(ridge30,12.)*(.12+.88*lobes30);
      vec3 prism30=mix(tint30,vec3(1.,.42,.095),pulse30.z);
      float metal30=dot(outgoingLight,vec3(.33,.55,.12));
      outgoingLight=mix(outgoingLight,metal30*(.45+prism30),.34);
      outgoingLight*=.74+.55*ridge30;
      outgoingLight+=prism30*(.042+metal30*.45+sparkle30*.34+edge30*.16)*(.22+lobes30);
      outgoingLight+=vec3(.56,.81,1.)*sweep30*(.025+.27*metal30+.067*lobes30);
      #include <opaque_fragment>`)
  }
  return material
}
