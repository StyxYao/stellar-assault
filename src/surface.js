import * as T from 'three'
// Mipmapped facade tiles. Window light, ambient occlusion and edge strips share the same projection.
export function facade(r) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  c.fillStyle = '#182538'
  c.fillRect(0, 0, 1024, 1024)
  for (let j = 0; j < 32; j++)
    for (let i = 0; i < 16; i++) {
      const x = i * 64,
        y = j * 32
      const a = 90 + Math.floor(118 * r())
      c.fillStyle = 'rgb(' + [a, a, a] + ')'
      c.fillRect(x + 1, y + 1, 62, 30)
      c.fillStyle = '#ecf3ff'
      c.fillRect(x + 3, y + 2, 58, 1)
      c.fillStyle = '#272f3a'
      c.fillRect(x + 3, y + 28, 58, 3)
      if (i % 4 !== 3 && j % 7) {
        c.fillStyle = '#19283c'
        c.fillRect(x + 1, y + 7, 62, 15)
        for (let k = 0; k < 6; k++) {
          c.fillStyle = r() > 0.67 ? (r() > 0.34 ? '#ff8d35' : '#93dfff') : '#475665'
          c.fillRect(x + 3 + k * 10, y + 9, 7, 9)
        }
      } else if (j % 3) {
        for (let k = 0; k < 5; k++) {
          c.fillStyle = '#33394c'
          c.fillRect(x + 9, y + 6 + k * 4, 47, 2)
        }
      }
    }
  const m = new T.CanvasTexture(canvas)
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.anisotropy = 4
  return m
}
export function alloy(map) {
  let mat = new T.MeshStandardMaterial({ roughness: 0.45, metalness: 0.55, flatShading: true })
  mat.onBeforeCompile = (s) => {
    s.uniforms.tiles = { value: map }
    s.vertexShader =
      'varying vec2 filmUv;varying vec2 border;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vec3 sizeByAxis=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec2 dim=abs(normal.x)>.5?sizeByAxis.zy:(abs(normal.y)>.5?sizeByAxis.xz:sizeByAxis.xy);
 filmUv=(uv-.5)*dim/9.+instanceMatrix[3].xz*.34;
 border=uv;`,
      )
    s.fragmentShader =
      'uniform sampler2D tiles;varying vec2 filmUv;varying vec2 border;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 vec3 detail=texture2D(tiles,filmUv).rgb;
 vec2 margins=min(border,1.-border);
 float edge=min(margins.x,margins.y);
 diffuseColor.rgb*= (.17+detail.g*1.43)*(.36+.64*smoothstep(.0,.075,edge));
 float stripe=1.-smoothstep(.004,.009,abs(edge-.021));
 diffuseColor.rgb+=stripe*.085;
 totalEmissiveRadiance+=detail*max(0.,abs(detail.r-detail.b)-.24)*.78;`,
      )
  }
  return mat
}
export function geology(boulder) {
  const p = boulder.attributes.position
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      y = p.getY(j),
      z = p.getZ(j)
    let k = 0.77 + 0.23 * Math.sin(21 * x + 9 * z) * Math.sin(20 * y) + 0.11 * Math.sin(4 * x + 8 * y + z)
    p.setXYZ(j, x * k, y * k, z * k)
  }
  boulder.computeVertexNormals()
  const rock = new T.MeshStandardMaterial({ roughness: 0.86, flatShading: true })
  rock.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 coord;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 coord=(instanceMatrix*vec4(position,1.)).xyz;`,
      )
    s.fragmentShader =
      `varying vec3 coord;
 float rHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+33.33);return fract((p.x+p.y)*p.z);}
 float grit(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec3 a=vec3(1,0,0),b=a.yxz,c=a.zyx;
 return mix(mix(mix(rHash(i),rHash(i+a),f.x),mix(rHash(i+b),rHash(i+b+a),f.x),f.y),
 mix(mix(rHash(i+c),rHash(i+c+a),f.x),mix(rHash(i+b+c),rHash(i+a+b+c),f.x),f.y),f.z);}
 ` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 vec3 r=coord*vec3(.64,.34,.63);
 float grain=grit(r)*.57+.23*grit(r*3.)+.134*grit(r*7.)+.066*grit(r*22.);
 diffuseColor.rgb*=.14+1.4*pow(grain,2.);
 float line=abs(grain-.475);
 if(vColor.r>vColor.b)totalEmissiveRadiance+=vec3(1.,.145,.008)*1.45*exp(-line*70.)*smoothstep(.36,.69,grit(r*.75));`,
      )
  }
  return rock
}
