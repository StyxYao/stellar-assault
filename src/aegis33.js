// Reuse the normal shield sphere. Each local pilot owns a single uniform
// block, including in split-control play and after switching airframes.
import * as T from 'three'
import { rollCooldown } from './sim.js'
export function guardShell33() {
  return new T.ShaderMaterial({
    uniforms: { remaining: { value: 1 }, motion: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 viewNormal,eye,local;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        eye=-v.xyz;
        local=normalize(position);
        viewNormal=normalMatrix*normal;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec3 viewNormal,eye,local;
      uniform float remaining,motion;
      float cell(vec2 p){
        vec2 stepH=vec2(1.,1.73205);
        vec2 a=mod(p,stepH)-.5*stepH,b=mod(p+.5*stepH,stepH)-.5*stepH;
        vec2 h=abs(dot(a,a)<dot(b,b)?a:b);
        float wall=.5-max(dot(h,vec2(.5,.866025)),h.x);
        float aa=max(.02,fwidth(wall));
        return (1.-smoothstep(0.,aa+.025,wall))*(1.-smoothstep(.13,.36,aa));
      }
      void main(){
        vec3 N=normalize(viewNormal),P=normalize(local);
        float grazing=clamp(1.-abs(dot(N,normalize(eye))),0.,1.);
        float edge=pow(max(grazing,0.),2.4);
        float sweep=smoothstep(.55,1.,1.-abs(P.z-(-1.+2.*remaining)));
        float arc=abs(N.x)+.08*cos(P.y*19.);
        float side=smoothstep(.19,.67,arc);
        float wire=cell(P.xy*6.1);
        float veil=mix(.28,sweep,motion);
        float energy=edge*(.29+.78*side)+wire*(.018+.18*veil)*side
                       +pow(grazing,1.5)*veil*.23;
        vec3 ink=mix(vec3(.02,.49,.95),vec3(.26,1.,.71),side*.67+veil*.31);
        gl_FragColor=vec4(ink,min(.87,energy)*smoothstep(0.,.15,remaining));
        #include <colorspace_fragment>
      }`,
  })
}
export function tuneGuard33(mat, p, calm) {
  mat.uniforms.remaining.value = Math.min(1, p.cool / rollCooldown)
  mat.uniforms.motion.value = calm ? 0 : 1
}
