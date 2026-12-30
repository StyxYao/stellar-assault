import { bytes431 } from './bytes431.js'
// Geometry and finish are shared by the campaign, theatre and flight recorder.
// Object scale remains with each caller. The flare positions are existing hardpoints.
import * as T from 'three'
import { unpack } from './meridian22.js'
import { normalMap, wear } from './lighting.js'

let body, surface
export function ark26() {
  if (!body) {
    const bytes = bytes431(ASSETS.ark26.split(',')[1])
    ;[body] = unpack(bytes)
    body.scale(.2,.2,.2)
    body.computeBoundingSphere()
    surface = new T.MeshStandardMaterial({
      vertexColors:true, metalness:.59, roughness:.48,
      roughnessMap:wear, normalMap, normalScale:new T.Vector2(.24,.24),
      envMapIntensity:1.37
    })
    surface.onBeforeCompile = s => {
      s.vertexShader = 'attribute float conduit; varying float lamp26;\n'+
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlamp26=conduit;')
      s.fragmentShader = 'varying float lamp26;\n'+s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
          if(lamp26>1.5) totalEmissiveRadiance+=vec3(1.65,.68,.16);
          else if(lamp26>.75) totalEmissiveRadiance+=vec3(.16,2.0,2.2);
          else if(lamp26>.25) totalEmissiveRadiance+=vec3(1.45,.15,.03);`
      )
    }
  }
  const hull = new T.Group()
  hull.name = 'Ark26'
  hull.add(new T.Mesh(body,surface))
  return hull
}

// One merged set of three exhaust cones. Each ring has its own phase so the
// damaged outrigger can sputter without pulsing the centreline engine or HUD.
let wake
export function engine26() {
  if (!wake) {
    const p=[], seed=[], ix=[]
    for (const side of [-1,0,1]) {
      const base=p.length/3, r=side?.146:.257
      for (let j=0;j<=10;j++) {
        const u=j/10
        for(let k=0;k<12;k++) {
          const a=k*Math.PI/6
          p.push(side*1.64+r*Math.cos(a),r*Math.sin(a),side?1.58:2.36)
          seed.push(side,u)
          const i=base+12*j+k, next=base+12*j+(k+1)%12
          if(j<10)ix.push(i,next,i+12,next,next+12,i+12)
        }
      }
    }
    wake=new T.BufferGeometry()
    wake.setAttribute('position',new T.Float32BufferAttribute(p,3))
    wake.setAttribute('nozzle',new T.Float32BufferAttribute(seed,2))
    wake.setIndex(ix)
    wake.boundingSphere=new T.Sphere(new T.Vector3(0,0,2.8),2.4)
  }
  const material=new T.ShaderMaterial({
    uniforms:{state26:{value:new T.Vector3()}},
    blending:T.AdditiveBlending, depthWrite:false, transparent:true, side:T.DoubleSide,
    vertexShader:`
      uniform vec3 state26;
      attribute vec2 nozzle;
      varying vec3 vDrive;
      void main() {
        float side=nozzle.x, u=nozzle.y, t=state26.x;
        float wear=state26.y*(.17+.83*step(.5,side));
        float beat=sin(t*26.+side*2.+u*4.);
        float power=clamp(1.-wear*(.66+.24*sin(t*18.))+.044*beat, .09, 1.1);
        vec3 p=position;
        vec2 center=vec2(side*1.64,0.);
        p.xy=center+(p.xy-center)*(1.-u)*(.96+.12*cos(u*20.-t*14.+side));
        p.z+=u*power*(1.92-.79*abs(side));
        vDrive=vec3(u,wear,power);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform vec3 state26;
      varying vec3 vDrive;
      void main() {
        float u=vDrive.x;
        float heat=clamp(vDrive.y+state26.z,0.,1.);
        vec3 c=mix(vec3(.05,.68,1.),vec3(1.,.28,.04),heat);
        float pulse=.8+.2*cos(26.*u-state26.x*18.);
        gl_FragColor=vec4(c+vec3(.48,.38,.21)*(1.-u),pulse*(1.-u)*(.62+.38*vDrive.z));
      }`
  })
  material.forceSinglePass=true
  const m=new T.Mesh(wake,material)
  m.name='convoyDrive'
  return m
}
