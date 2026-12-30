// One section of a phased accelerator, repeated around the bore. Use the
// same camera and lane tangent as the gameplay geometry throughout the jump.
import * as T from 'three'
import { theatre37 } from './theatre37.js'
import { Kit } from './models.js'
import { gate43, gateMode43 } from './gate43.js'
import { ease36, campaign37 } from './transit36.js'
import { arc } from './route19.js'
import { bendUniform33 } from './corridor33.js'
const tau = 2 * Math.PI
// Machined jaws and lamps share one angle and timer. The first chapter
// runs up both sides, the second fires in quarters, the third alternates
// banks, the fourth spreads like wings, the last winds a single clock hand.
function firingOrder(i, stage, reverse) {
  const a = (i + (reverse ? 7 : 21)) % 28
  const d = Math.min(a, 28 - a)
  switch (stage) {
    case 0:
      return d / 14
    case 1:
      return (reverse ? 6 - (i % 7) : i % 7) / 6
    case 2:
      return ((a % 14) + (a >= 14 ? 0.5 : 0)) / 13.5
    case 3:
      return Math.abs(d - 7) / 7
    default:
      return (reverse ? 27 - a : a) / 27
  }
}
function accelerator() {
  const carrier = new T.Group(),
    stator = new Kit(),
    k = new Kit()
  for (const r of [21.6, 24, 28, 30.5]) {
    stator.hoop(0x27394e, r, 0.6, -0.7, false, 128)
    stator.hoop(0x95acbf, r, 0.16, 0.02, false, 128)
  }
  carrier.add(stator.done())
  k.chamfer = true
  k.box(0x324154, 25.9, 0, 0, 8.2, 4.7, 3)
  k.box(0xb0bccc, 23.4, 0, 1.25, 4.1, 3.65, 1.6, 0, false, 0.22)
  k.box(0x495465, 30, 0, 0, 4, 3.2, 4.2)
  k.chamfer = false
  for (const d of [-1, 1]) {
    k.box(0x141b2a, 26, d * 1.45, 2, 8, 0.5, 0.7)
    k.box(0xe07833, 26.8, d * 1.45, 2.39, 2.9, 0.34, 0.11)
    k.box(0xe6ffff, 23, d * 1.45, 2.4, 2.55, 0.16, 0.12, 0, true)
    for (let i = 0; i < 6; i++)
      k.box(i % 3 ? 0x92bace : 0xfc9541, 28 + i * 0.65, d * 0.7, 2.22, 0.31, 0.75, 0.2, 0, i === 2)
    k.box(0x7791ad, 24, d * 2.13, 0, 4, 0.27, 7)
  }
  k.box(0x172136, 22, 0, 2, 3, 1.76, 0.84)
  k.box(0x7affff, 21.25, 0, 2.46, 1.3, 1.32, 0.12, 0, true)
  const rings = []
  const transform = new T.Matrix4()
  for (const m of k.done().children) {
    const ring = new T.InstancedMesh(m.geometry, m.material, 28)
    for (let i = 0; i < 28; i++) ring.setMatrixAt(i, new T.Matrix4().makeRotationZ((i * tau) / 28))
    ring.instanceMatrix.setUsage(T.DynamicDrawUsage)
    rings.push(ring)
    carrier.add(ring)
  }
  const lamps = new Float32Array(28 * 2)
  const last = new Float32Array(28).fill(-1)
  function fire(j, calm, quality) {
    let dirty = false
    const reverse = !!j.leg !== j.arrival
    for (let i = 0; i < 28; i++) {
      // Cascade, catch, then release the stored charge on the last cue.
      const phase = (j.delta + 5.7 - firingOrder(i, j.stage, reverse) * 3.67) / 0.61
      const active = ease36(phase)
      const crest = 4 * active * (1 - active)
      const lift =
        calm || !quality ? 0 : 1.65 * active + 0.46 * crest - 0.82 * ease36((j.delta + 1.34) / 0.79)
      lamps[2 * i] = calm ? ease36((j.delta + 5) / 3.2) : active
      lamps[2 * i + 1] = lift / 20
      if (Math.abs(lift - last[i]) < 0.0001) continue
      last[i] = lift
      dirty = true
      const a = (i * tau) / 28
      transform.makeRotationZ(a).setPosition(Math.cos(a) * lift, Math.sin(a) * lift, -0.6 * lift)
      for (const m of rings) m.setMatrixAt(i, transform)
    }
    if (dirty) for (const m of rings) m.instanceMatrix.needsUpdate = true
  }
  return { carrier, lamps, fire, damage: gate43(carrier, rings, lamps) }
}
const shared = `
uniform float clock36, gate36, drive36, flash36, inside36, calm36, departure36;
uniform vec3 hue36;
uniform float leg37,stage37,stretch37,lag37;
float spike(float x){return 1./(1.+x*x);}
float hash(float n){return fract(sin(mod(n,913.)*13.71)*4163.235);}
`
export function slipstream36(world, camera) {
  const battle = theatre37(world)
  const root = new T.Group(),
    gate = new T.Group(),
    { carrier: hull, lamps, fire, damage } = accelerator()
  root.visible = false
  world.add(root)
  root.add(gate)
  gate.add(hull)
  const uniforms = {
    lane: { value: bendUniform33 },
    cylinders39: { value: lamps },
    cut43: { value: damage.cut },
    rewind43: { value: 0 },
    recoil39: { value: new T.Vector4() },
    inv: { value: camera.projectionMatrixInverse },
    axes: { value: camera.matrixWorld },
    hue36: { value: new T.Color() },
  }
  for (const key of [
    'clock36',
    'gate36',
    'inside36',
    'drive36',
    'flash36',
    'departure36',
    'calm36',
    'leg37',
    'stage37',
    'stretch37',
    'lag37',
  ])
    uniforms[key] = { value: 0 }
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform mat4 inv,axes;
      varying vec3 ray;
      void main(){
        ray=mat3(axes)*(inv*vec4(position.xy,1.,1.)).xyz;
        gl_Position=vec4(position.xy,.999995,1.);
      }`,
      fragmentShader:
        shared +
        `
    uniform vec4 lane;
    varying vec3 ray;
    void main(){
      vec2 p=ray.xy/max(.1,-ray.z)-lane.xy;
      float r=max(.001,length(p)),a=atan(p.y,p.x);
      float t=clock36, d=log(r);
      // The return passage refracts in facets instead of following the
      // outbound spiral. Each sector keeps a distinct angular cadence.
      float lobe=4.+stage37;
      float fold=abs(fract(a*lobe/6.2831853+.5+.041*t)-.5);
      float crystal=spike((fold-.31)*27.);
      d+=leg37*(.26*fold+.046*sin(a*lobe+1.4*t));
      a+=leg37*(.45*sin(d*.79+.22*t)+.16*fold);
      float f=a+sin(2.*a-1.2*d+.35*t)*.22+.65*d-.18*t;
      float gas=.51+.22*sin(5.*f+sin(7.*a+d*4.))+.16*sin(11.*f-d)+.1*sin(23.*f+cos(14.*f));
      float wall=smoothstep(.06,.75,r);
      vec3 light=mix(vec3(.29,.073,.63),hue36,smoothstep(.15,.89,gas));
      vec3 rgb=vec3(.003,.006,.025)+light*(.025+pow(max(0.,gas),3.)*(.28+wall)*.64);
      if(leg37>.5){
        // A slow inner colonnade and a faster outer prism. Projection in
        // log-radius keeps the nearest ribs clear of the vanishing point.
        float plane=log(r*max(.65,cos(6.2831853*fold/lobe)));
        float cell=fract(plane*1.21-.31*t);
        float arch=spike((cell-.47)*92.)+.28*spike((cell-.55)*51.);
        float wake=spike((cell-.45)*11.);
        float seams=spike((fold-.43)*96.)+.24*spike((fold-.39)*120.);
        vec3 rim=mix(hue36,vec3(.72,.85,1.),.51);
        rgb=rgb*.29+hue36*(.009+wall*(.032+.085*crystal));
        rgb+=smoothstep(.16,.61,r)*(.47+.53*calm36)*(
          rim*((.21+crystal*.47)*arch+.24*seams)+
          hue36*(wake*.16+.084*spike(fold*41.))+
          rim*spike((fract(d*1.9-.62*t)-.5)*92.)*.069);

      }
      float fog=spike(16.*r);
      rgb+=hue36*fog*(.42+drive36)+vec3(.8,.94,1.)*spike(99.*r);
      // Vary the length and density of each radial filament independently.
      for(int i=0;i<3;i++){
        float b=(a/6.2831853+.5)*float(320+i*192)+float(i)*13.4;
        float h=hash(floor(b)),v=hash(floor(b)+31.);
        float z=fract(d*.39+v-t*(.54+.54*h)+.5)-.5;
        float width=.015+.08*h+.29*stretch37;
        float line=spike((fract(b)-.5)*18.)*spike(z/width);
        rgb+=mix(hue36,vec3(.82,.89,1.),v)*line*h*h*(.17+wall+drive36*1.48);
      }
      // Keep the shooting lane dark and preserve coloured lights at contact.
      rgb*=mix(.55,.94,smoothstep(.095,.49,r))*(.72+.28*calm36)*(1.-leg37*.14);
      rgb=rgb/(1.+rgb*.47);
      gl_FragColor=vec4(rgb,inside36);
    }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -1000
  root.add(sky)
  const aperture = new T.Mesh(
    new T.PlaneGeometry(86, 86),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      // The canvas is composited over a separate image. Preserve destination
      // alpha where no light is emitted, including the 2.58 s exit tail.
      premultipliedAlpha: true,
      vertexShader: `varying vec2 p; void main(){p=position.xy/20.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        shared +
        `
      uniform vec2 cylinders39[28];
      uniform float cut43[28],rewind43;
      varying vec2 p;
      void main(){
        float r=length(p),a=atan(p.y,p.x),t=clock36;
        float angle=a*(28./6.2831853)+28.5;
        int id=int(mod(floor(angle),28.));
        float slot=abs(fract(angle)-.5);
        vec2 actuator=cylinders39[id];
        float live=actuator.x;
        float crest=4.*live*(1.-live)*calm36;
        float spoke=r-actuator.y;
        float gap=1.-smoothstep(.38,.49,slot);

        float v=(1.-r)*75.+2.2*sin(11.*a+t);
        float s=sin(3.*a+2.6*t);
        vec3 c=mix(vec3(1.,.36,.054),hue36,departure36);
        c=mix(c,vec3(.38,.76,1.),rewind43);
        vec3 col=c*(spike((r-1.)*8.)*.46+spike((r-1.)*48.)*1.7);
        col+=vec3(1.2,1.8,2.)*spike((r-1.)*220.);
        col+=c*(.5+.46*s)*spike((r-.946)*113.)*2.;
        col+=c*spike((r-1.61)*149.)*smoothstep(-.45,-.28,cos(28.*a+t));
        col+=c*(.24+.24*cos(v+6.*t))*spike(v*.15)*(1.-smoothstep(.95,1.,r));
        col*=.115+live*(.30+gap*.34+drive36*.11);
        // Light strips at the piston roots, with two independent rails.
        vec3 hot=mix(c,vec3(1.,.93,.76),.62);
        float head=spike((spoke-1.093)*26.);
        float strip=spike((slot-.216)*22.)*smoothstep(1.08,1.18,spoke)*(1.-smoothstep(1.41,1.48,spoke));
        float latch=spike((spoke-1.48)*55.)*(1.-smoothstep(.18,.32,slot));
        col+=c*(head*.43+strip*.65+latch*.64)*live*gap;
        col+=hot*(strip+head*gap*.56+latch)*crest*1.35;
        col+=c*gap*spike((spoke-1.32+.22*live)*8.)*crest*.32;
        // The gate fills the screen as it passes the camera. Quench
        // the axis before contact and carry the flash on the rim.
        col+=c*spike(r*3.)*mix(.33,.045,drive36);
        col*=mix(.28+.72*smoothstep(.06,.61,r),1.,1.-drive36);
        // Suppress the luminous contact at a missing piston. Interpolate
        // over each joint so the fractured bore has no hard radial seam.
        float segment = angle-.5;
        int lower = int(mod(floor(segment),28.));
        float damage = mix(cut43[lower],cut43[(lower+1)%28],smoothstep(.2,.8,fract(segment)));
        col*=1.-damage*smoothstep(.36,.88,r);
        if(rewind43>0.){
          // The field winds back onto the severed rails. It follows the
          // empty sector into the lock without filling the flight path.
          float motor=cos(7.*a-3.2*t);
          float edge=r-.99-.23*damage;
          float track=spike((edge+.041*motor)*104.)+.34*spike(edge*28.);
          float charge=.4+.3*cos(a*28.+t*4.)+.3*motor;
          col+=mix(vec3(.33,.66,1.),vec3(.57,.17,1.),charge)*
             track*(.21+1.35*damage)*rewind43*(.4+.6*calm36);
        }
        gl_FragColor=vec4(col*gate36,0.);
      }`,
    }),
  )
  aperture.position.z = 3.62
  hull.add(aperture)
  const wash = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      // The canvas is composited over a separate image. Preserve destination
      // alpha where no light is emitted, including the 2.58 s exit tail.
      premultipliedAlpha: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}`,
      fragmentShader:
        shared +
        `
      uniform vec4 recoil39;
      varying vec2 p;
      void main(){
        float r=length(p);
        vec3 c=mix(hue36,vec3(.85,.96,1.),.68);
        float a=atan(p.y,p.x), b=a*109.;
        float seed=hash(floor(b));
        float streak=spike((fract(b)-.5)*11.)*seed*seed;
        float reach=smoothstep(.22+seed*.49,1.29,r);
        vec3 front=c*flash36*(.018+spike(p.y*16.)*.066+r*r*.099);
        front+=hue36*reach*(stretch37*(.16+streak*2.75)+lag37*.04);
        // The pulse leaves the reticle clear. Both the cone and the
        // trailing streamers live in the existing edge overlay pass.
        if(recoil39.z>0. && r>.42){
          float mask=smoothstep(.44,.85,r);
          float wave=spike((r-recoil39.x)*18.)+.34*spike((r-recoil39.x+.13)*32.);
          vec3 ion=mix(hue36,vec3(1.,.49,.17),.47*(1.-departure36));
          front+=c*mask*wave*(.18+.23*seed)*recoil39.y;
          if(recoil39.w>0.){
            // Fewer, differently weighted filaments. Cull the wrap at
            // each end instead of popping a long white spoke back on.
            float q=a*(82./6.2831853)+.04*recoil39.z;
            float h=hash(mod(floor(q),82.));
            float s=fract(recoil39.z*(.56+.79*h)+h*3.02);
            float core=spike((fract(q)-.5)*(16.+h*13.));
            float line=core*spike((r-.32-s*1.25)*5.)*
              smoothstep(.0,.11,s)*(1.-smoothstep(.81,1.,s));
            float trailing=spike((r-1.17)*4.7);
            front+=ion*mask*recoil39.w*(.039*trailing+line*(.11+1.18*h*h));
          }
        }
        gl_FragColor=vec4(calm36*front/(1.+front*1.44),0.);
      }`,
    }),
  )
  wash.frustumCulled = false
  wash.renderOrder = 125
  root.add(wash)
  return (j, route, calm, quality = 1, game = null) => {
    battle(j, game, calm, quality, camera.aspect)
    // Dead gate. Reuse the physical stator but never start a transit,
    // light the tunnel, trigger a destination, or move collision space.
    if (!j.active && campaign37(game) && game.stage===3 && game.spawnTime===360 &&
        game.timer>56 && game.timer<65.95) {
      const d=game.timer-64
      j={active:true,wreck:true,stage:3,leg:0,arrival:false,gate:1,delta:d,
        time:game.timer,dist:-d*(d<0 ? 23+5*d*d/8 : 88),
        kick44:0,inside:0,lag:0,surge:0,drive:0,flash:0,stretch:0}
    }
    root.visible = j.active
    if (!j.active) return
    // A bounded offset, never a multiplier on absolute time. This briefly
    // holds then releases the starfield without jumping the animation phase.
    const hold = j.arrival ? 0.57 : 0.73
    const slow = j.arrival ? 0.16 : -1.04
    const ramp = Math.max(0, Math.min(1, (j.delta - slow) / hold))
    const release = Math.max(0, Math.min(1, (j.delta - slow - hold) / 0.76))
    const t =
      (j.time - 0.58 * hold * (ramp * ramp * (3 - 2 * ramp) - release * release * (3 - 2 * release))) *
      (calm ? 0.34 : 1)
    uniforms.leg37.value = j.leg
    uniforms.stage37.value = j.stage
    uniforms.stretch37.value = j.stretch + .74*j.kick44
    uniforms.lag37.value = j.lag
    uniforms.clock36.value = t
    uniforms.hue36.value.set(
      (j.leg
        ? [0xffae55, 0x45e7d8, 0xff4c32, 0x81a4ff, 0xd979ff]
        : [0x48c6ff, 0xad93ff, 0xfd9367, 0x6fffee, 0x698dff])[j.stage],
    )
    uniforms.gate36.value = j.wreck ? 0 : j.gate
    uniforms.inside36.value = j.inside
    uniforms.drive36.value = j.drive
    uniforms.flash36.value = j.flash
    uniforms.departure36.value = +!j.arrival
    uniforms.calm36.value = calm ? 0.12 : 1
    gate.visible = j.gate > 0
    sky.visible = j.inside > 0
    const impact = ease36((j.delta + 0.16) / 0.59)
    const extended = !calm && quality > 0
    const tail = extended && j.arrival ? ease36(j.delta / 0.29) * ease36((2.58 - j.delta) / 2.31) : 0
    uniforms.recoil39.value.set(
      0.34 + impact * 1.21,
      j.surge + .85*j.kick44,
      extended ? Math.max(0, j.delta + 0.16) : 0,
      tail,
    )
    wash.visible = j.drive > 0 || j.stretch > 0 || j.lag > 0 || tail > 0
    if (gate.visible) {
      fire(j, calm, quality)
      damage.draw(j, calm, quality)
      const mode = gateMode43(j)
      uniforms.rewind43.value = mode==='rewind' ? ease36((-j.delta-.42)/1.31) : 0
      const approach = j.delta<0 ? 335 * (1-j.gate) ** 2 : 0
      arc(gate, route, -j.dist-approach)
      hull.rotation.z = t * (j.leg ? -0.145 : 0.076)
      gate.scale.setScalar(1)
    }
  }
}
