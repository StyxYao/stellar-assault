import * as T from 'three'

// Two opposed tips and a staggered, bevelled girdle. Explicit triangles keep
// each facet optically flat, even in the close fly-by. There is no cutout.
function cut() {
  const geometry = new T.BufferGeometry(),
    points = [],
    bary = []
  function facet(a, b, c) {
    points.push(...a, ...b, ...c)
    bary.push(1, 0, 0, 0, 1, 0, 0, 0, 1)
  }
  const sides = 8,
    rows = [
      [0, -1.41],
      [0.71, -0.69],
      [1.08, -0.16],
      [1.08, 0.16],
      [0.71, 0.69],
      [0, 1.41],
    ]
  const rings = rows.map(([r, y], i) =>
    Array.from({ length: sides }, (_, k) => {
      const a = ((k + (i === 1 || i === 4 ? 0.5 : 0)) * 2 * Math.PI) / sides
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }),
  )
  for (let i = 1; i < rows.length; i++) {
    const lo = rings[i - 1],
      hi = rings[i]
    for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides
      if (i > 1) facet(lo[k], hi[k], lo[j])
      if (i < rows.length - 1) facet(hi[k], hi[j], lo[j])
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('corner', new T.Float32BufferAttribute(bary, 3))
  return geometry
}

export function crystal34() {
  return new T.Mesh(
    cut(),
    new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        look: { value: new T.Vector2() },
        heat: { value: 0 },
        heart: { value: 0 },
      },
      vertexShader: `
      attribute vec3 corner;
      varying vec3 V, bary;
      varying vec2 axis;
      varying float pivotZ;
      void main() {
        vec4 v = modelViewMatrix * vec4(position, 1.);
        vec3 centre = modelViewMatrix[3].xyz;
        // Distance to the camera ray through the pivot in crystal units.
        // This keeps the source attached to the core under off-axis shear.
        axis = (v.xy - centre.xy * v.z / min(-.001, centre.z)) / length(modelViewMatrix[0].xyz);
        pivotZ = centre.z;
        bary = corner;
        V = v.xyz;
        gl_Position = projectionMatrix * v;
      }`,
      fragmentShader: `
      uniform float time,heat,heart;
      uniform vec2 look;
      varying vec3 V, bary;
      varying vec2 axis;
      varying float pivotZ;
      mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
      float diamond(vec2 p) { return abs(p.x) + abs(p.y)*.69; }
      void main() {
        vec3 n = normalize(cross(dFdx(V),dFdy(V))), eye = normalize(V);
        vec3 mirror = reflect(eye,n);
        vec3 ray = refract(eye,n,.64);
        vec2 p = axis - .45 * clamp(look, vec2(-.14), vec2(.14));
        float t = time*.39;

        float burn = smoothstep(.23,.73,heat);
        vec3 ice = mix(vec3(.013,.44,1.6),vec3(1.49,.095,.006),burn);
        vec3 amber = vec3(1.5,.63,.21);
        vec3 white = mix(vec3(.74,1.,1.38),vec3(1.47,.94,.62),burn);
        float fresnel = pow(1.-clamp(dot(-eye,n),0.,1.),3.);
        float key = dot(mirror,normalize(vec3(.52,.86,.19)));
        float gleam = pow(abs(cos(key*4.65+t)),32.);
        vec3 col = vec3(.002,.005,.036) + ice*(.019+.064*mirror.y*mirror.y+.42*fresnel);
        col += mix(ice,amber,.53+.45*mirror.x)*gleam*.51;
        // Refraction through the front facet splits a moving stack of
        // internal rhombi. Their spectral edges travel at different depths.
        vec2 z = p;
        for(int i=0;i<4;i++){
          float j = float(i);
          z = turn(.56+.47*sin(.71*t+j))*abs(z + ray.xy*(.27+.09*j));
          float s = diamond(z) - (.67-.094*j+.07*sin(2.*t+j));
          vec3 dispersion = abs(s + vec3(-.018,0.,.018)*(1.+fresnel));
          vec3 colour = mix(ice,amber,.5+.5*sin(j*2.6+t+mirror.x*3.));
          col += colour*(.0041/(dispersion+.007)+.066*exp(-abs(s)*12.));
          z -= vec2(.35,.16);
        }
        float edge = min(bary.x,min(bary.y,bary.z));
        float seam = 1.-smoothstep(0.,max(.0003,fwidth(edge)*1.18),edge);
        col += (amber*.29 + white*.42)*seam*(.42+gleam);
        // Anchor the shadow to the projected pivot. Only the refracted
        // facets track the pilot. Correct for the changing depth of the cut.
        vec2 uv = axis * (pivotZ / V.z);
        float r = length(uv), h = .435;
        float aa = max(.002, .68*fwidth(r));
        float d = r-h;
        vec2 dir = uv/max(.0001,r);
        float shear = 1.5/(.16+abs(d)) - t*4.;
        float flow = dot(turn(shear)*dir,vec2(.83,.55));
        float band = .55+.45*sin(9.*flow+54.*r+2.*t);
        float light = (.81+.5*dir.x)*(.68+.32*band);
        vec3 plasma = mix(ice,amber,.52+.46*dir.y);
        col *= .44+.56*smoothstep(0.,.45,d);
        col += plasma * (1.7+.35*heart)*light*exp(-abs(d)*10.);
        col += white * (1.3+.7*light)*exp(-abs(d-.025)/max(.018,aa));
        col += plasma * (.08+.28*band)*exp(-abs(d-.115)*36.);
        col = mix(vec3(.0004,.0006,.0012),col,smoothstep(-aa,aa,d));
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
}
