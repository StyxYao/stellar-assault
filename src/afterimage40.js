// One retained material for each possible refraction hull. Only the true player
// and PHANTOM clones need the costly independent clearcoat/lighting variants.
import * as T from 'three'
export function echoes40(build) {
  const cache = new Map()
  function get(code) {
    if (cache.has(code)) return cache.get(code)
    const m = build(code)
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: {
        fade40: { value: 0 },
        hue40: { value: new T.Color([0x77baff, 0xffba76, 0xae8aff][Math.floor(code / 3)]) },
      },
      vertexShader: `
        varying vec3 body, n;
        void main() {
          body=position;
          n=normalize(normalMatrix*normal);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec3 body,n;
        uniform float fade40;
        uniform vec3 hue40;
        void main() {
          float edge=pow(max(0.,1.-abs(n.z)),2.);
          float bands=.5+.5*sin(body.z*19.+fade40*11.+body.y*7.);
          float cut=pow(bands,6.);
          vec3 shell=hue40*(.24+.25*n.y+1.45*edge+.34*cut)+vec3(.3,.45,.53)*edge;
          gl_FragColor=vec4(shell,.72*fade40);
          #include <colorspace_fragment>
        }`,
    })
    m.traverse((o) => {
      if (o.isSprite || o.name === 'exhaust' || (!o.isMesh && o.material)) o.visible = false
      else if (o.isMesh) o.material = mat
    })
    m.userData.holo40 = mat
    cache.set(code, m)
    return m
  }
  function opacity(m, alpha) {
    m.userData.holo40.uniforms.fade40.value = alpha
  }
  let primed = false
  function prime(renderer, camera, world, code) {
    if (primed) return
    primed = true
    const hull = get(code)
    // Compile the shared spectral shader while the chapter loads. Never
    // add the placeholder hull to the gameplay scene or the entity map.
    renderer.compileAsync(hull, camera, world).catch(() => {
      primed = false
    })
  }
  return { get, opacity, prime, ready: () => primed }
}
