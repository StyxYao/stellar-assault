// One instanced batch per surface. Object-space coordinates travel with
// each moon and each deck. No noise texture downloads or frame history.
import * as T from 'three'
export function surfaces40(pool) {
  function surface(geometry, count, fragment) {
    return pool(
      geometry,
      new T.ShaderMaterial({
        uniforms: { collapse44: { value: 0 }, clock40: { value: 0 }, light40: { value: 0 } },
        vertexShader: `
      varying vec3 p,n,v,hue;
      void main(){
        p=position;
        vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
        mat3 m=mat3(instanceMatrix);
        vec3 nn=normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
        n=normalize(normalMatrix*m*nn);
        v=-eye.xyz;
        hue=instanceColor;
        gl_Position=projectionMatrix*eye;
      }`,
        fragmentShader:
          `
      varying vec3 p,n,v,hue;
      uniform float clock40,light40,collapse44;
      float hash(vec3 q){
        q=fract(q*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float terrain(vec3 q){
        vec3 c=floor(q),f=fract(q);
        f=f*f*(3.-2.*f);
        vec3 d=vec3(0.,1.,0.);
        return mix(mix(mix(hash(c),hash(c+d.yxx),f.x),
                       mix(hash(c+d.xyx),hash(c+d.yyx),f.x),f.y),
                   mix(mix(hash(c+d.xxy),hash(c+d.yxy),f.x),
                       mix(hash(c+d.xyy),hash(c+1.),f.x),f.y),f.z);
      }
      void main(){
        vec3 N=normalize(n),V=normalize(v);
        vec3 sun=normalize(vec3(sign(v.x)*.65,.68,-.23));
        float rim=1.-clamp(dot(N,V),0.,1.);
        float l=dot(N,sun);
        vec3 rgb;
        ` +
          fragment +
          `
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      }),
      count,
    )
  }
  const moon = surface(
    new T.SphereGeometry(1, 64, 40),
    4,
    `
    // Fracture along the crust, leaving an incandescent front moving
    // from the centre to the limb. The mesh itself keeps its full radius.
    float radius44 = sqrt(max(0.,rim*(2.-rim)));
    float wave44 = collapse44*1.7-.27;
    float edge44 = 2.;
    if(collapse44>0.) {
      edge44=radius44-wave44+.4*(terrain(p*7.)-.5)+.12*(terrain(p*21.)-.5);
      if(edge44<0.) {
        float core=0.32*smoothstep(0.,.44,collapse44)*(1.-smoothstep(.71,1.,collapse44));
        if(radius44>core+.046) discard;
        gl_FragColor=vec4(vec3(.002,.001,.009)+vec3(.67,.44,1.)*exp(-abs(radius44-core)*72.)*min(core*20.,1.),1.);
        return;
      }
    }
    vec3 q=p*4.6;
    float a=terrain(q);
    q+=a*.69;
    float b=terrain(q*2.3),c=terrain(q*6.2),d=terrain(q*16.);
    float h=a*.45+b*.31+c*.17+d*.07;
    float vein=abs(.48-h);
    float fissure=exp(-vein*124.)*.68+exp(-vein*31.)*.28;
    float dawn=smoothstep(-.25,.56,l+h*.37);
    vec3 base=mix(vec3(.009,.015,.032),vec3(.23,.27,.34),dawn*(.28+h*.52+c*.24));
    float band=abs(p.y+.19*p.x+.10);
    float shadow=.39+.61*smoothstep(.04,.08,band);
    float fronts=exp(-6.*abs(p.y-.53*sin(clock40*.5)));
    rgb=base*shadow*(.58+.74*d)+hue*(fissure*(.21+.64*light40+.43*fronts)+pow(rim,3.)*1.7);
    rgb+=vec3(.55,.78,1.)*pow(rim,8.)*(.27+dawn);
    if(collapse44>0.) {
      rgb+=smoothstep(0.,.18,collapse44)*(vec3(2.3,.39,.08)*exp(-edge44*9.)+
        vec3(3.1,2.4,1.4)*exp(-edge44*52.)+hue*3.*fissure*exp(-edge44*3.));
    }
  `,
  )
  const deck = surface(
    new T.BoxGeometry(),
    128,
    `
    vec3 u=abs(p);
    vec2 uv=u.y>max(u.x,u.z)?p.xz:u.x>u.z?p.zy:p.xy;
    vec2 grid=(uv+.5)*vec2(12.,37.);
    float id=hash(vec3(floor(grid),3.));
    vec2 r=abs(fract(grid)-.5);
    float joint=smoothstep(.393,.49,max(r.x,r.y));
    float paint=step(.82,id)*step(.36,abs(uv.x));
    float edge=pow(max(abs(uv.x),abs(uv.y))*2.,38.);
    float stripe=1.-smoothstep(.005,.018,abs(abs(uv.x)-.35));
    float windows=step(.63,id)*step(.25,r.x)*(1.-smoothstep(.09,.23,r.y));
    float scan=pow(.5+.5*cos(uv.y*13.-clock40*3.),5.);
    vec3 steel=mix(vec3(.086,.128,.19),vec3(.46,.31,.13),paint);
    rgb=steel*(.39+max(0.,l)+.29*rim)*(.57+id*.7)*(1.-.65*joint);
    rgb+=hue*(.19*edge+.65*windows+stripe*(.2+scan+light40));
  `,
  )
  return {
    moon,
    deck,
    light(t, k) {
      for (const m of [moon, deck]) {
        m.material.uniforms.clock40.value = t
        m.material.uniforms.light40.value = k
      }
    },
  }
}
