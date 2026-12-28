// Perfect dodge. Two short, swept ribbons latch onto the actual outermost
// vertices; the turns, roll and animated Vector flaps come from the pilot.
// Shared immutable strip batches, one private material per human airframe.
import * as T from 'three'
const systems = new WeakMap(),
  batches = new Map()
function strips(n) {
  if (batches.has(n)) return batches.get(n)
  const g = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry(2, 2, n > 2 ? 12 : 1)
  g.setIndex(plane.index)
  g.setAttribute('position', plane.attributes.position)
  const data = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < n; i++) data.push(side, i, (i * 0.618034) % 1, (i * 0.34727) % 1)
  }
  g.setAttribute('flow31', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  g.instanceCount = n * 2
  batches.set(n, g)
  return g
}

// The articulated panels are NOT necessarily the widest parts of a hull.
// Resolve in pilot-local space, without exhaust, cockpit sprites or skill FX.
function tips(ship) {
  const wing = Array(4).fill(null),
    point = new T.Vector3(),
    scores = [0, 0, 0, 0]
  function visit(node, parent, foil) {
    if (!node.visible || node.isSprite || node.name === 'exhaust') return
    node.updateMatrix()
    if (node.name === 'foil') foil = node
    const matrix = new T.Matrix4().multiplyMatrices(parent, node.matrix)
    const attr =
      node.isMesh &&
      !node.isInstancedMesh &&
      !node.material?.isShaderMaterial &&
      node.geometry.attributes.position
    if (attr) {
      for (let i = 0; i < attr.count; i++) {
        point.fromBufferAttribute(attr, i).applyMatrix4(matrix)
        const index = Number(point.x > 0) + (foil ? 2 : 0)
        const weight = Math.abs(point.x) + 0.055 * point.y + 0.025 * point.z
        if (weight <= scores[index]) continue
        scores[index] = weight
        if (!wing[index]) wing[index] = { local: new T.Vector3(), mount: null }
        wing[index].local.copy(point)
        wing[index].mount = foil
      }
    }
    for (const child of node.children) visit(child, matrix, foil)
  }
  const identity = new T.Matrix4()
  for (const part of ship.children) visit(part, identity, null)
  for (const [i, tip] of wing.entries()) {
    if (!tip) wing[i] = { local: new T.Vector3(i % 2 ? 1.6 : -1.6, 0.1, 1) }
    else if (tip.mount) tip.local.applyMatrix4(tip.mount.matrix.clone().invert())
  }
  return wing
}
function install(ship) {
  const wing = tips(ship)
  const u = {
    left31: { value: new T.Vector3() },
    right31: { value: new T.Vector3() },
    foilL31: { value: new T.Vector3() },
    foilR31: { value: new T.Vector3() },
    clock31: { value: 0 },
    power31: { value: 0 },
    twist32: { value: 0 },
    flash32: { value: 0 },
    length31: { value: 1 },
    drift31: { value: new T.Vector2() },
    colour31: { value: new T.Color() },
  }
  const material = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      uniform vec3 left31,right31,foilL31,foilR31;
      uniform float clock31,length31,twist32;
      uniform vec2 drift31;
      attribute vec4 flow31;
      varying vec4 v;
      // Sample the preceding 147 ms of wing rotation. The angle stays
      // continuous at roll recovery, even on an interpolated LAN snapshot.
      vec3 wake(vec3 mount,float q,float side,float inner){
        float now=min(clock31,.41);
        float then=clamp(clock31-q*min(clock31,.147),0.,.41);
        float angle=twist32*(now-then);
        mount.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*mount.xy;
        float fan=.19+.24*inner;
        return mount + vec3(vec2(side*fan,.12)*q*q + drift31*q, q*(2.58-.39*inner))*length31;
      }
      void main(){
        float side=flow31.x, idx=flow31.y, seed=flow31.z;
        vec3 tip=side<0.?left31:right31;
        if(idx==1.||idx==3.)tip=side<0.?foilL31:foilR31;
        tip+=vec3(.025*side,.055,0.);
        float tail=position.x*.5+.5;
        float width=.126;
        float gain=1.;
        vec3 pos,dir;
        if(idx<1.5){
          // The secondary wake follows the movable tips under pitch.
          pos=wake(tip,tail,side,idx);
          dir=wake(tip,tail+.005,side,idx)-wake(tip,tail-.005,side,idx);
          if(idx>.5){width=.08;gain=.69;}
        }else if(idx<3.5){
          // The dorsal emitter feeds two independently swept wing rails.
          vec3 root=vec3(.08*side,.41,.82);
          vec3 bend=vec3(-.14*side,.18,(idx==2.?-.25:.12));
          pos=mix(root,tip,tail)+bend*(4.*tail*(1.-tail));
          dir=tip-root+bend*(4.-8.*tail);
          width=idx==2.?.19:.12;
          gain=idx==2.?1.:.64;
        }else{
          float t=fract(flow31.w+clock31*(1.95+seed*1.24)+.21*side);
          vec3 scatter=vec3(side*(.16+.68*seed),.69*sin(idx*2.4),.86*flow31.w);
          vec3 origin=wake(tip,t,side,0.)+scatter*t*t;
          float h=.09+.12*seed;
          dir=wake(tip,t+h,side,0.)-wake(tip,t,side,0.)+scatter*h*(2.*t+h);
          pos=origin+dir*tail;
          gain=sin(3.14159*t)*.86;
          width=.039+.045*(1.-t);
        }
        vec4 point=modelViewMatrix*vec4(pos,1.);
        vec3 delta=mat3(modelViewMatrix)*dir;
        vec2 axis=point.xy*delta.z-delta.xy*point.z;
        vec2 normal=vec2(-axis.y,axis.x)/max(length(axis),.00001);
        point.xy+=normal*width*position.y;
        gl_Position=projectionMatrix*point;
        v=vec4(tail,position.y,idx,gain);
      }`,
    fragmentShader: `
      uniform float clock31,power31,flash32;
      uniform vec3 colour31;
      varying vec4 v;
      void main(){
        float x=v.x;
        float y=abs(v.y)/max(.24,1.-.74*x);
        float body=1.-smoothstep(.0,1.,x);
        float pulse=pow(max(0.,.5+.5*cos(12.*x-15.*clock31+v.z)),4.);
        if(v.z>3.5){
          body=sin(3.141593*x);
          pulse=1.;
        } else if(v.z>1.5) {
          // Sweep out from the core once, then leave a thin running charge.
          float lag=clock31-.046*(v.z-2.)-x*.145;
          float front=exp(-pow(abs(lag)*19.,2.));
          float live=smoothstep(.04,.13,lag);
          pulse=pow(max(0.,.5+.5*cos(7.*x-12.*clock31+v.z)),6.);
          body=front+live*(.105+.22*pulse);
          y=abs(v.y);
        }
        float edge=exp(-3.7*y*y);
        float streak=exp(-32.*y*y);
        vec3 colour=mix(colour31,vec3(.28,.65,1.),flash32);
        vec3 tint=mix(colour,vec3(1.),streak*(.42+.52*max(flash32,pulse)));
        float light=(.44*edge+.83*streak)*body*(.84+.41*pulse);
        gl_FragColor=vec4(tint,min(1.,light*v.w*power31));
        #include <colorspace_fragment>
      }`,
  })
  material.userData.__transparent = true
  const mesh = new T.Mesh(strips(1), material)
  mesh.name = 'riposte31'
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  ship.add(mesh)
  const sys = { mesh, wing, u }
  systems.set(ship, sys)
  return sys
}

export function riposte31(ship, p, game, settings) {
  let sys = systems.get(ship)
  if (
    !(p.riposte > 0) ||
    p.hp <= 0 ||
    game.phase !== 'run' ||
    game.entry > 0 ||
    game.shift25 > 0 ||
    game.cross25 > 0
  ) {
    if (sys) sys.mesh.visible = false
    return
  }
  sys ??= install(ship)
  const { wing, mesh, u } = sys,
    calm = settings.calm
  mesh.visible = true
  mesh.geometry = strips(calm ? 1 : settings.quality === 2 ? 13 : settings.quality ? 8 : 2)
  for (let i = 0; i < 4; i++) {
    const { local, mount } = wing[i],
      v = i === 3 ? u.foilR31.value : i === 2 ? u.foilL31.value : i ? u.right31.value : u.left31.value
    v.copy(local)
    if (mount) {
      mount.updateMatrix()
      v.applyMatrix4(mount.matrix)
    }
  }
  const left = Math.min(2.1, p.riposte)
  u.clock31.value = calm ? 0 : 2.1 - left
  const age = u.clock31.value
  const burst = calm ? 0 : Math.max(0, 1 - age / 0.52) ** 2
  // Body colour returns as the white discharge rolls off.
  u.twist32.value = calm || !settings.quality ? 0 : ((p.dir || 1) * 2 * Math.PI) / 0.41
  u.flash32.value = burst
  u.power31.value =
    (calm ? 0.49 : 0.77 + (0.28 * left) / 2.1 + 0.22 * burst) *
    Math.min(1, left * 4) *
    (p.cloak > 0 ? 0.48 : 1) *
    (p.odT > 0 ? 0.73 : 1)
  u.length31.value = calm ? 0.56 : 0.61 + (0.39 * left) / 2.1 + 0.28 * burst
  u.colour31.value.setHex([0x49ffbb, 0xffb34c, 0xf08bff][p.type])
  const gain = calm ? 0 : -0.024
  u.drift31.value.set(gain * (p.vx || 0), gain * (p.vy || 0))
}
