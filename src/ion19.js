import { bendUniform33, bendGLSL33 } from './corridor33.js'
import * as T from 'three'
import { scaleAt } from './sim.js'
import { adjust } from './rosette.js'

// Radius includes the diffused corona. Keep a narrow saturated core to read over snow/sky.
const spectrum = [0x42bfff, 0x28f7ed, 0x4effab, 0xd3ff43, 0xffc62a, 0xff6940, 0xff448f, 0xd849ff]
const palette = spectrum.concat([0x45ebff, 0xff9b30, 0x5fffed, 0xbb78ff]).map((v) => new T.Color(v))
const styles = []
export function beamStyle(level, od = false, wing = false) {
  const i = Math.max(0, Math.min(7, (level | 0) - 1))
  const key = i + (wing ? 8 : 0) + (od ? 16 : 0)
  return (styles[key] ??= {
    color: od ? 8 : i,
    // Expand the luminous body, not just its halo. Retain clear negative space
    // between auxiliary beams and the pilot at the upper tiers.
    radius: (od ? 2.08 : (0.16 + i * 0.095 + i * i * 0.004) * (1.8 - .3 * i / 7)) * (wing ? 0.5 : 1),
    light: (od ? 1.25 : 0.62 + i * 0.068) * (wing ? 0.47 : 1),
  })
}
// Camera-facing strips with a travelling hot spot, ion filaments and chromatic splitting.
// The width varies linearly in world depth so the far end doesn't disappear.
export function ionBank(root) {
  const geometry = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(1, 1)
  geometry.setIndex(quad.index)
  geometry.setAttribute('position', quad.attributes.position)
  const capacity = 160
  const buffer = (key, n) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(n * capacity), n).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(key, a)
    return a
  }
  const A = buffer('iA', 4),
    B = buffer('iB', 4),
    C = buffer('iC', 4),
    D = buffer('iD', 3)
  const mat = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { lane33: { value: bendUniform33 }, seconds: { value: 0 }, motion: { value: 1 } },
    vertexShader: `
    ${bendGLSL33}
    attribute vec4 iA,iB,iC;
    attribute vec3 iD;
    varying vec4 coord, tint; varying vec3 desc;
    void main(){
      vec4 a=viewMatrix*vec4(bend33(iA.xyz),1.), b=viewMatrix*vec4(bend33(iB.xyz),1.);
      vec2 tangent=a.xy*b.z-b.xy*a.z;
      float u=position.x+.5;
      // Warp the muzzle and the impact with the world, never the shaft.
      vec4 v=mix(a,b,u);
      vec2 axis=tangent;
      vec2 normal=length(axis)>.000001 ? normalize(vec2(-axis.y,axis.x)) : vec2(0.,1.);
      v.xy+=normal*(2.*position.y)*mix(iA.w,iB.w,u);
      gl_Position=projectionMatrix*v;
      // Convert projected distance to beam radii in the fragment shader.
      // Interpolating plain u would drastically shorten the cap at long range.
      float span=length(tangent)/max(.001,abs(a.z*b.z));
      coord=vec4(u*abs(b.z), (1.-u)*abs(a.z), mix(iA.w,iB.w,u)/max(span,.00001), 2.*position.y);
      tint=iC;desc=iD;
    }`,
    fragmentShader: `
    varying vec4 coord, tint; varying vec3 desc;
    uniform float seconds,motion;
    float gauss(float x){return exp(-x*x);}
    void main(){
      float x=coord.x/max(.001,coord.x+coord.y);
      float edge=min(x,1.-x);
      // Converge onto both actual contact points. Even very short projected
      // segments have a middle section, with no cropped ends at either depth.
      float d=max(min(coord.x,coord.y)/max(.001,coord.z),edge*4.);
      float cap=smoothstep(0.,.22,d);
      float y=coord.w/mix(.08,1.,sqrt(smoothstep(0.,.81,d)));
      float r=abs(y);
      float ion=step(.5,desc.z), branch=step(1.5,desc.z);
      float drive=ion*(1.-branch);
      float t=seconds*motion+desc.y;
      float cells=clamp(.33*desc.x+1.,1.35,5.);
      // Packet fronts move down the shaft. No displacement of the beam axis,
      // full-frame exposure kicks, or low-frequency undulation of the rails.
      float phase=6.283185*(x*cells-t*mix(4.25,10.,drive));
      float pulse=exp2(4.*(cos(phase+1.4*r)-1.));
      float wake=exp2(2.*(cos(phase+1.1+2.2*r)-1.));
      float heat=mix(.22,.66*pulse+.34*wake,motion);
      float body=mix(.46,.32,drive);
      float hot=gauss(y/(.13+.14*heat+.034*drive));
      float fill=1.-smoothstep(body*.43,body+.09,r);
      float halo=gauss(y*2.1);
      vec3 dye=tint.rgb;
      vec3 col=dye*(.22*halo+(.43+.68*heat)*fill);
      col+=mix(dye,vec3(1.),.75)*hot*(.98+.59*heat);
      col+=vec3(.88,1.,1.)*gauss(y*12.)*.82;
      // Paired plasma rails carry directional accents independently of
      // the sustained bright core, which keeps the tier widths readable.
      col+=dye*gauss((r-body)*28.)*(.29+.95*heat);
      if(ion>.5){
        vec3 split=mix(vec3(.055,.13,1.),vec3(1.,.028,.51),smoothstep(-.6,.6,y));
        float train=6.283185*(x*cells*1.63-t*11.5);
        float rush=exp2(3.*(cos(train+5.*y)-1.));
        float rail=gauss((r-.55)*18.)+.46*gauss((r-.70)*39.);
        float jet=gauss((r-.45)*56.)+.55*gauss((r-.80)*61.);
        float dart=gauss((r-.24)*51.)*exp2(3.*(cos(phase+2.*y)-1.));
        float collar=gauss((r-.52)*3.8)*exp2(14.*(cos(phase+3.6*r)-1.));
        col+=split*(rail*(.24+1.45*heat)+.12*halo);
        col+=mix(dye,vec3(.54,1.,1.),.55)*(jet*(.16+1.23*rush)+.78*collar+.68*dart);
        col+=split*rush*gauss((r-.65)*6.)*.3;
        // A narrow, broken strand carries small white sparks outside each
        // rail. Neither the axis nor any of the branch endpoints move.
        float strand=.79+.082*sin(phase*.52+3.*y);
        float flecks=exp2(6.*(cos(phase*2.+7.*y)-1.));
        float thread=gauss((r-strand)*38.);
        col+=thread*(split*(.3+1.5*rush)+vec3(.81,1.,1.)*1.7*flecks);
        col+=mix(split,dye,.42)*gauss((r-strand)*13.)*flecks*.91;
      }
      float rim=cap*(1.-smoothstep(.74,1.,r));
      float alpha=max(max(col.r,col.g),col.b);
      gl_FragColor=vec4(col/max(.001,alpha),clamp(alpha*tint.w*rim,0.,1.));
      #include <colorspace_fragment>
    }`,
  })
  const m = new T.Mesh(geometry, mat)
  m.frustumCulled = false
  m.renderOrder = 1
  root.add(m)
  const a = new T.Vector3(),
    b = new T.Vector3()
  const chain = [
    { radius: 0.32, color: 10, light: 1 },
    { radius: 0.19, color: 11, light: 0.86 },
  ]
  const lance = { radius: 0, color: 9, light: 1.24 }
  let n = 0
  function draw(x, y, z, tx, ty, tz, style, mode, seed, alpha, startEcho, endEcho) {
    if (n >= capacity || alpha < 0.002) return
    const sf = scaleAt(z),
      ef = scaleAt(tz)
    adjust(a.set(x * sf, y * sf, -z), startEcho)
    adjust(b.set(tx * ef, ty * ef, -tz), endEcho)
    const distance = a.distanceTo(b)
    if (distance < 0.01) return
    const color = palette[style.color]
    A.setXYZW(n, a.x, a.y, a.z, style.radius * sf)
    B.setXYZW(n, b.x, b.y, b.z, style.radius * ef * (mode === 2 ? 1 : Math.max(0.48, 1 - distance * 0.0038)))
    C.setXYZW(n, color.r, color.g, color.b, style.light * alpha)
    D.setXYZ(n++, Math.min(17, Math.max(1.6, distance * 0.18)), seed, mode)
  }
  return {
    pilot(p, g, t, amp, flash) {
      const od = p.type !== 2 && (p.beam?.od ?? p.odT > 0)
      let j = 0
      if (p.weapon === 2 && p.beam?.segments) {
        for (const seg of p.beam.segments) {
          const style = beamStyle(p.beam.level ?? p.level, od, seg.wing)
          // Collision coordinates already lie on the firing axis. Tracking the
          // enemy centre here would bend the visible beam after a grazing hit.
          const { tx, ty, tz } = seg
          draw(seg.x, seg.y, seg.z, tx, ty, tz, style, od ? 1 : 0, j++ * 0.65, amp, undefined, seg.echo)
          if (seg.target || seg.targetId)
            flash(tx, ty, tz, style.radius, style.color, seg.echo, seg.wing ? .58 : 1)
        }
      }
      for (const link of p.odLinks || []) {
        const deep = link.hop === 3
        const style = chain[deep ? 1 : 0]
        const a = g.actors.find((v) => v.id === link.fromId),
          b = g.actors.find((v) => v.id === link.toId)
        const primary =
          link.hop !== 2
            ? null
            : p.lance19?.targetId === link.fromId
              ? p.lance19
              : p.beam?.segments?.find((s) => !s.wing && s.targetId === link.fromId)
        const x = b?.x ?? link.x2,
          y = b?.y ?? link.y2,
          z = b?.z ?? link.z2
        draw(
          primary?.tx ?? a?.x ?? link.x1,
          primary?.ty ?? a?.y ?? link.y1,
          primary?.tz ?? a?.z ?? link.z1,
          x,
          y,
          z,
          style,
          2,
          j++ * 0.3,
          amp,
          link.e1,
          link.e2,
        )
        flash(x, y, z, style.radius, style.color, link.e2)
      }
      const s = p.lance19
      if (s?.t > 0) {
        const u = Math.min(1, s.t / s.life)
        const style = lance
        style.radius = (s.radius ?? 1.9) * (s.od ? 1 : 1.5) * Math.pow(u, 0.34)
        draw(s.x, s.y, s.z, s.tx, s.ty, s.tz, style, 1, 1, amp * Math.min(1, u * 3), undefined, s.echo)
        for (const hit of s.contacts || [])
          flash(hit.x, hit.y, hit.z, style.radius, 9, hit.echo, u * u)
        flash(s.x, s.y, s.z, 0.85 * u, 9, undefined, 0)
      }
    },
    finish(t, calm) {
      mat.uniforms.seconds.value = t
      mat.uniforms.motion.value = calm ? 0 : 1
      m.visible = !!n
      geometry.instanceCount = n
      for (const attr of [A, B, C, D]) {
        attr.clearUpdateRanges()
        if (n) attr.addUpdateRange(0, n * attr.itemSize)
        attr.needsUpdate = n > 0
      }
      n = 0
    },
  }
}
