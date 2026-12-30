// Sabotage happens on the same hardware the pilot passes through. All poses
// are sampled from the transit clock, so pause, replay and late LAN joins
// don't depend on a local particle timer or the previous gate's state.
import * as T from 'three'
import { Kit } from './models.js'
import { ease36 as ease } from './transit36.js'

const { cos, sin, PI, abs, max, min } = Math
const step = 2*PI/28
const wrap = n => (n+56)%28
const seed = n => {
  const h=sin(n*47.31+12.7)*13543.1
  return h-Math.floor(h)
}
const vec = () => new T.Vector3()
export function gateMode43(j) {
  if (!j.active || !j.gate) return ''
  if (j.wreck) return 'wreck'
  if (j.stage===2 && j.leg===1 && !j.arrival) return 'breach'
  if (j.stage===3 && j.leg===0 && j.arrival) return 'collapse'
  if (j.stage===4 && j.leg===1 && j.arrival) return 'rewind'
  return ''
}

// One 1/28th stator arc. Cut all four original concentric rails, so there is
// never an unbroken torus floating inside the hole left by a torn-out jaw.
function rail() {
  const k = new Kit()
  for (const r of [21.6,24,28,30.5]) {
    for (const [width,z,color] of [[.6,-.7,0x27394e],[.16,.02,0x95acbf]]) {
      k.add(new T.TorusGeometry(r,width,6,5,step),color,0,0,z,0,0,-step/2)
    }
    for (const sign of [-1,1]) {
      const a=sign*(step/2-.008)
      k.box(0x728596,r*cos(a),r*sin(a),-.65,1.31,.26,1.57,a)
      // Breaker contacts on the cut faces only become visible as they separate.
      k.box(0xff9143,r*cos(a),r*sin(a),-.68,.88,.33,.85,a,true)
    }
  }
  k.box(0x253449,26,0,-1.1,9.34,1.78,1.31)
  for (const s of [-1,1]) k.box(0x788398,26,s*1.4,-1.58,8,.3,.37,.32*s)
  return k.done().children
}

const additive = {
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,premultipliedAlpha:true,
}
// The impact source is behind the flying shrapnel. Orient the corona in
// camera space and use depth testing so a closer pilot can eclipse it.
function flares() {
  const geometry = new T.PlaneGeometry(2,2)
  const state = new T.InstancedBufferAttribute(new Float32Array(64*3),3)
  geometry.setAttribute('spark43',state)
  const material = new T.ShaderMaterial({
    ...additive,
    vertexShader:`
      attribute vec3 spark43;
      varying vec2 p; varying vec3 f;
      void main(){
        f=spark43; p=position.xy;
        vec4 v=modelViewMatrix*instanceMatrix[3];
        v.xy+=p*instanceMatrix[0].x;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 p; varying vec3 f;
      float spike(float x){return 1./(1.+x*x);}
      void main(){
        float r=length(p), a=atan(p.y,p.x), t=f.x;
        float ring=.07+.79*t;
        float grain=.54+.26*sin(14.*a+11.*r)+.2*sin(31.*a-16.*t);
        vec3 tint=mix(vec3(1.,.21,.021),vec3(.17,.57,1.),f.z);
        vec3 core=mix(vec3(1.6,.96,.42),vec3(.82,1.35,1.75),f.z);
        float shock=spike((r-ring+.018*grain)*75.)*grain*(1.-t);
        float streak=spike(p.y*114.)*(1.-abs(p.x));
        float lens=spike(r*8.)+.3*spike(r*3.);
        float star=spike(r*21.)*(1.+abs(cos(6.*a+2.*t)));
        vec3 radiance=tint*(2.9*lens+1.24*shock)+core*(3.9*star+.56*streak);
        gl_FragColor=vec4(radiance*f.y*(1.-smoothstep(.67,1.,r)),0.);
      }`,
  })
  const mesh = new T.InstancedMesh(geometry,material,64)
  mesh.renderOrder=7
  const matrix = new T.Matrix4()
  return {
    mesh,
    add(point,radius,age,power,reverse) {
      if(power<=.0001)return
      const i=mesh.count++
      mesh.setMatrixAt(i,matrix.makeScale(radius,radius,1).setPosition(point))
      state.setXYZ(i,min(1,max(0,age)),power,+reverse)
    },
    finish(){state.needsUpdate=mesh.instanceMatrix.needsUpdate=true},
  }
}

// An ion stream outruns the initial field and cuts off at the struck hull.
// It is a world-space ribbon; the muzzle, head and contact are not screen FX.
function cannon() {
  const mat=new T.ShaderMaterial({
    ...additive,
    uniforms:{power:{value:0}},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        vec3 axis=mat3(modelViewMatrix)*instanceMatrix[0].xyz;
        vec3 side=normalize(vec3(-axis.y,axis.x,.00001));
        vec4 v=modelViewMatrix*instanceMatrix[3];
        v.xyz+=p.x*axis+p.y*side*instanceMatrix[1].y;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float power;
      float line(float x){ return 1./(1.+x*x); }
      void main(){
        float y=p.y;
        float hot=line(y*38.)+.34*line(y*12.);
        float iris=line((abs(y)-.11)*82.);
        vec3 c=vec3(2.1,1.8,1.1)*hot+vec3(1.,.13,.018)*(iris*.62+.7*line(y*4.7));
        gl_FragColor=vec4(power*c*(1.-y*y)*(1.-smoothstep(.935,1.,abs(p.x))),0.);
      }`,
    side:T.DoubleSide,
  })
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),mat,3)
  mesh.renderOrder=6
  const matrix = new T.Matrix4(), mid=vec(), dir=vec()
  return {
    mesh,
    beam(a,b,width,power) {
      mat.uniforms.power.value=power
      mid.lerpVectors(a,b,.5)
      dir.subVectors(b,a).multiplyScalar(.5)
      matrix.makeScale(1,width,1).setPosition(mid)
      dir.toArray(matrix.elements,0)
      mesh.setMatrixAt(mesh.count++,matrix)
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}

function filaments() {
  const geo=new T.BufferGeometry()
  const points = new T.BufferAttribute(new Float32Array(4096*3),3)
  const colors = new T.BufferAttribute(new Float32Array(4096*3),3)
  geo.setAttribute('position',points)
  geo.setAttribute('color',colors)
  const mesh=new T.LineSegments(geo,new T.ShaderMaterial({
    ...additive,vertexColors:true,
    vertexShader:`varying vec3 radiance;void main(){
      radiance=color; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec3 radiance;void main(){gl_FragColor=vec4(radiance,0.);}`,
  }))
  mesh.renderOrder=5
  let count=0
  return {
    mesh,
    point(v,power,cold) {
      points.setXYZ(count,v.x,v.y,v.z)
      colors.setXYZ(count++,power*(cold?.24:1),power*(cold?.72:.42),power*(cold?1:.078))
    },
    finish(){
      geo.setDrawRange(0,count)
      points.needsUpdate=colors.needsUpdate=true
      count=0
    }
  }
}

// Slice the existing jaws and their luminous inserts together. The original
// unbroken gate remains available for the other seventeen crossings.
export function gate43(hull, rings, lamps) {
  const original=hull.children.slice()
  const root=new T.Group()
  root.name='gate43'
  hull.add(root)
  function add(mesh,name) {
    mesh.name='gate43/'+name
    mesh.frustumCulled=false
    if(mesh.instanceMatrix) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
    return mesh
  }
  const limbs=rings.map(m=>add(new T.InstancedMesh(m.geometry,m.material,28),'jaw'))
  const hoop=rail().map(m=>add(new T.InstancedMesh(m.geometry,m.material,28),'rail'))
  // Incandescent edges cool down after the strike. Fade into the wash
  // without changing the scale of a surviving fragment.
  const chip=new T.DodecahedronGeometry(1)
  const heat=new T.InstancedBufferAttribute(new Float32Array(192*4),4)
  chip.setAttribute('heat43',heat)
  const debris=add(new T.InstancedMesh(chip,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 heat43;
      varying vec4 glow;
      varying vec3 n;
      varying vec3 eye;
      void main(){
        vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
        eye=-v.xyz;
        n=normalMatrix*mat3(instanceMatrix)*normal;
        glow=heat43;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec4 glow;
      varying vec3 n;
      varying vec3 eye;
      void main(){
        vec3 face=normalize(n);
        float edge=1.-abs(dot(face,normalize(eye)));
        float light=.08+.77*max(0.,dot(face,normalize(vec3(.37,.85,.4))));
        vec3 c=vec3(.34,.48,.59)*light+glow.rgb*(.46+edge*edge*1.74);
        gl_FragColor=vec4(c,glow.a);
      }`,
  }),192),'shards')
  debris.renderOrder=4
  const sparks=filaments(), light=flares(), ray=cannon()
  add(light.mesh,'flare')
  add(ray.mesh,'cannon')
  add(sparks.mesh,'filaments')
  const cut=new Float32Array(28)
  const pivots=Array.from({length:28},()=>new T.Matrix4())
  const jaw = new T.Matrix4(), rotation=new T.Euler(0,0,0,'ZYX')
  const a=vec(), b=vec(), cur=vec(), prev=vec(), start=vec(), end=vec()
  const bit=new T.Object3D()
  const seedAngle=(time,calm,leg,left) => {
    const spin = time*(calm?.34:1)*(leg?-.145:.076)
    return wrap(Math.round(((left?PI-.51:.25)-spin)/step))
  }
  // Local-space centres of the two cut faces match the contact shoes on the
  // rail. Filaments stretch as the adjacent faces move independently.
  function bridge(i,age,reverse,calm,quality) {
    const next=wrap(i+1)
    if (!cut[i]&&!cut[next]) return
    const radius=i%2?24:28
    a.set(radius*cos(step/2),radius*sin(step/2),3.2).applyMatrix4(pivots[i])
    b.set(radius*cos(step/2),-radius*sin(step/2),3.2).applyMatrix4(pivots[next])
    const d=a.distanceTo(b)
    const power=ease(d/2)*(1-ease((d-8)/11))
    if(!power)return
    const flicker=calm?1:.82+.18*sin(age*21+i*4)
    const n=quality===2?14:8
    const jitter=calm?0:Math.floor(age*18)
    const intensity=(calm?.21:1)*power*flicker
    light.add(a,3.8,1,intensity*.39,reverse)
    for(let k=0;k<=n;k++) {
      const f=k/n, w=sin(PI*f)*min(1.3,d*.24)
      cur.lerpVectors(a,b,f)
      cur.x+=w*(seed(k+jitter+41*i)-.5)
      cur.y+=w*(seed(77*k+19*i+jitter)-.5)
      cur.z+=w*(.7+.6*sin(i+age*4+k))
      if(k){
        sparks.point(prev,1.54*intensity,true)
        sparks.point(cur,1.54*intensity,true)
      }
      prev.copy(cur)
    }
  }

  function strike(index,age,reverse,calm,quality,secondary,offline=false) {
    const angle=index*step
    const x=cos(angle), y=sin(angle)
    // Follow the jaw while current still flows; let ejected metal coast
    // ballistically from the point where the cannon first punched through.
    end.set(26,0,3.15).applyMatrix4(pivots[index])
    const gain=calm?.27:1
    if (!reverse && !offline && age>-.46 && age<.62) {
      const beam=ease((age+.46)/.19)*ease((.62-age)/.38)
      const front=ease((age+.46)/.46)
      const source=secondary?-69:86
      start.set(238*x-source*y,238*y+source*x,-29)
      a.lerpVectors(start,end,ease((age-.04)/.6))
      b.lerpVectors(start,end,front)
      ray.beam(a,b,secondary?3.15:4.7,beam*gain)
      if (!calm && quality===2) {
        a.addScaledVector(cur.set(-y,x,.1),2.9)
        ray.beam(a,b,1.31,beam*gain)
      }
      light.add(b,6.2,1,beam*gain*.61,false)
    }
    if (age<0 || age>5.65) return
    const flash=reverse?ease((1.3-age)/1.3):ease((2.2-age)/2.2)
    light.add(end,12+min(1,age)*9,age*.91,gain*flash*(.84+1.32*Math.exp(-age*6)),reverse)
    if (!quality || calm) return
    const count=quality===2?96:44
    for(let i=0;i<count;i++){
      const id=i+(secondary?301:71)
      const life=2.5+3.1*seed(id+47)
      const t=age-.42*seed(id)**3
      if(t<=0 || t>=life)continue
      const v=seed(id+8)
      const thrust=(.28+.72*v)*(5.9*t+1.6*(1-Math.exp(-4*t)))
      const theta=(seed(id+5)-.5)*(offline?2.65:3.9)
      const radial=(offline?Math.hypot(end.x,end.y):26)+thrust*cos(theta)
      const tangent=thrust*sin(theta)
      a.set(radial*x-tangent*y,radial*y+tangent*x,(offline?end.z:2.65)+thrust*(seed(id+83)-.42)*1.4)
      const w=(1-ease((t-life+.87)/.87))*ease(t/.11)
      if(i%3!==0) {
        bit.position.copy(a)
        bit.rotation.set(5*id+t*v,7*id+1.8*t,theta+age*1.3)
        const r=.16+.52*seed(id+78)**2
        bit.scale.set(r,r*(.16+.45*v),r*1.89)
        bit.updateMatrix()
        const hot=(.22+1.5*v*v)*Math.exp(-.69*t)
        heat.setXYZW(debris.count,hot*(reverse?.16:1),hot*(reverse?.67:.34),hot*(reverse?1:.036),w)
        debris.setMatrixAt(debris.count++,bit.matrix)
        if(i%13===0)light.add(a,1.4+v*1.4,1,hot*w*.56,reverse)
      }
      const len=reverse?.44:.31
      b.set(26*x,26*y,2.65).lerp(a,1-len/(.26+t))
      sparks.point(b,.015*w,reverse)
      sparks.point(a,w*(.73+1.6*v),reverse)
    }
  }
  function draw(j,calm,quality) {
    const mode=gateMode43(j)
    root.visible=!!mode
    for(const m of original)m.visible=!mode
    if(!mode){cut.fill(0);return}
    const wreck=mode==="wreck", left=mode==='breach', reverse=mode==='rewind'
    const age=j.delta+4.8
    const index=seedAngle(j.time-age,calm,j.leg,left)
    const second=wrap(index+(left?8:reverse?14:16))
    const gain=calm?.52:1
    for(let i=0;i<28;i++){
      const d=wrap(i-index+14)-14, e=wrap(i-second+14)-14
      const near=abs(d)<=abs(e)
      const dist=near?d:e
      const r=seed(i*13+7)
      const delay=.18*abs(dist)+.04*abs(dist)*r
      const t=reverse?3-age:age-(near?0:3)
      const travel=max(0,t-delay)
      const start=1-Math.exp(-travel*3.4)
      // One lock breaks and its neighbours flex on the port bus. The second shot
      // scorches the rail, without shearing away a second quadrant.
      const detach=wreck ? (.52+.48*r)*(.44+.56*ease((age+2)/6)) :
        left ? start*(near ? (dist===0 ? 1 : abs(dist)===1 ? .32 : 0) : abs(dist)===0 ? .19 : 0) :
        reverse ? ease((3-age)/(1.22+abs(dist)*.23)) :
        start*(1-ease((abs(dist)-(left?3:4))/3))
      const f=detach*gain
      const impulse=reverse?1:min(1,travel/(near?3.45:1.67))
      const twist=reverse?.18+.34*r:left?.26+r*.34:.13+r*.22
      const alpha=i*step
      const spread=(r-.5)*.11+dist*.039
      const spin=spread*f*(1+impulse)
      const angle=alpha+spin
      // The exit folds inward like two halves of a broken iris. Displace
      // alternating jaws fore/aft to keep a clear passage down the axis.
      const radial=wreck ? (6+21*r+impulse*6) : left?(2+1.5*r+1.2*impulse):reverse?(9+13*r):(-4.5-4.3*impulse+1.3*r)
      const z=(i%2?1:-1)*(2+5*r+impulse*5)*(wreck?2.3:left?.43:1)
      const tilt=f*(.49+impulse)*(wreck?.43+.56*r:left?.14:twist)
      rotation.set(tilt*(near?1:-1),tilt*(r>.5?1:-1),angle+tilt*(r-.5))
      const pose=pivots[i].makeRotationFromEuler(rotation)
      cur.set(-26,0,0).applyMatrix4(pose)
      cur.x+=cos(angle)*(26+radial*f)
      cur.y+=sin(angle)*(26+radial*f)
      cur.z+=z*f
      pose.setPosition(cur)
      cut[i]=wreck ? 1 : left ? detach : min(1,detach*2.7)
      for(const m of hoop)m.setMatrixAt(i,pose)
      const lift=lamps[2*i+1]*20
      jaw.makeTranslation(lift,0,-.6*lift).premultiply(pose)
      for(const m of limbs)m.setMatrixAt(i,jaw)
    }
    for(const m of hoop)m.instanceMatrix.needsUpdate=true
    for(const m of limbs)m.instanceMatrix.needsUpdate=true
    debris.count=ray.mesh.count=light.mesh.count=0
    for(let i=0;i<28;i++)bridge(i,age,reverse,calm,quality)
    if(reverse){
      // Reverse the flight of the fragments and lock the recovered bus.
      strike(index,3-max(0,age),true,calm,quality,false)
      strike(second,3-max(0,age),true,calm,quality,true)
      const pulse=ease(age/.32)*ease((3.48-age)/.55)
      for(let i=0;i<28;i+=7){
        a.set(25,0,4).applyMatrix4(pivots[wrap(index+i)])
        light.add(a,9,.8,pulse*(calm?.16:.42),true)
      }
      const lock=ease((age-2.93)/.07)*ease((3.94-age)/.94)
      for(const i of [index,second]){
        a.set(26,0,4).applyMatrix4(pivots[i])
        light.add(a,20,age-3,lock*(calm?.31:1.45),true)
      }
    }else{
      if(wreck){
        strike(index,age-.85,false,calm,quality,false,true)
        strike(second,age-4.5,false,calm,quality,true,true)
        // Outboard arcing of torn power feeds follows the tumbling metal.
        for(let i=0;i<28;i+=3){
          a.set(26,0,3).applyMatrix4(pivots[i])
          const glow=.46+.42*sin(age*6+i*9)
          light.add(a,8+seed(i)*6,.6,glow*(calm?.18:.92),false)
        }
      }else strike(index,age,false,calm,quality,false)
      if(!wreck)strike(second,age-3,false,calm,quality,true)
    }
    heat.needsUpdate=debris.instanceMatrix.needsUpdate=true
    light.finish()
    sparks.finish()
  }
  return { draw,cut }
}
