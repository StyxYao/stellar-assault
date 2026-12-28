import * as T from 'three'

// The existing batches carry linear paint colour. Separate ceramic heatshield,
// pigmented fairing and exposed alloy response without splitting draw calls.
// A class keeps the override when a player, wing or decoy gets a private clone.
export function coat(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <normal_fragment_maps>',
    `#include <normal_fragment_maps>
    #ifdef USE_COLOR
      vec3 chip = vColor.rgb;
      float highChip = max(chip.x,max(chip.y,chip.z));
      float chroma = highChip-min(chip.x,min(chip.y,chip.z));
      float enamel = smoothstep(.105,.4,chroma);
      float porcelain = smoothstep(.41,.79,highChip)*(1.-enamel);
      float titanium = smoothstep(.046,.23,highChip)*(1.-porcelain)*(1.-enamel);
      metalnessFactor = clamp(metalnessFactor+.21*titanium-.29*porcelain-.17*enamel,.11,.86);
      float polish = 1.-.22*titanium-.14*enamel+.13*porcelain;
      // Dampen small high-frequency specular highlights at distance. Leave
      // the glass and the unlit wing rails on their own material programs.
      vec3 nx = dFdx(normal), ny = dFdy(normal);
      float variance = min(.068,.12*(dot(nx,nx)+dot(ny,ny)));
      roughnessFactor = clamp(sqrt(pow(max(.12,roughnessFactor*polish),2.)+variance),.18,.82);
      #if defined(USE_ROUGHNESSMAP) && defined(USE_MAP)
        // A resin seam scatters the reflection while the polished weave
        // shifts cool at grazing angles. Both masks reuse the baked mip chain.
        float cellPixels=max(fwidth(vMapUv.x),fwidth(vMapUv.y));
        float closeWeave=1.-smoothstep(.009,.039,cellPixels);
        float resin=smoothstep(.74,.89,texelRoughness.g)*closeWeave;
        float angle=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
        diffuseColor.rgb*=1.-.31*resin;
        diffuseColor.rgb+=vec3(.026,.071,.139)*(closeWeave-resin)*angle*angle*(1.-enamel);
        roughnessFactor=min(.94,roughnessFactor+.125*resin);
      #endif
    #endif`,
  )
  // A pair of reflected light strips anchored in world space. The paint
  // roughness broadens their lobes and carbon recesses break up the reflection.
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    #ifdef USE_COLOR
      vec3 reflected30=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float blur30=roughnessFactor*roughnessFactor;
      float band30=abs(dot(reflected30,vec3(.19,.98,.061))-.39);
      float width30=.027+blur30*.41+.27*min(.3,fwidth(band30));
      float strip30=1.-smoothstep(width30*.18,width30,band30);
      vec3 sheen30=mix(vec3(.24,.54,1.),vec3(1.,.74,.45),smoothstep(.1,.62,reflected30.x));
      float rim30=1.-max(0.,dot(normalize(vViewPosition),normal));
      float lacquer30=strip30*(.09+.54*rim30*rim30)*(.054/width30);
      outgoingLight+=sheen30*lacquer30*(.33+.54*titanium+.35*enamel)*(1.-variance*9.);
    #endif
    #include <opaque_fragment>`)
}
export class Plating extends T.MeshStandardMaterial {
  onBeforeCompile(shader) {
    coat(shader)
  }
  customProgramCacheKey() {
    return 'plating30'
  }
}

// Thin-film visor with an internal instrument strip. Optical shift follows
// the viewer even in stop-motion menus. Object X is shared by both VE18
// cabin coordinates and the procedural cabins, unlike Y/Z or their UVs.
export class Visor extends T.MeshPhysicalMaterial {
  onBeforeCompile(shader) {
    shader.vertexShader =
      'varying vec3 visorPos;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n visorPos=position;')
    shader.fragmentShader =
      'varying vec3 visorPos;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 eye=normalize(vViewPosition);
      float film=1.-clamp(dot(eye,normal),0.,1.);
      vec3 tint=sqrt(diffuse);
      vec3 veil=mix(tint,vec3(.22,.66,.95),smoothstep(.32,.86,film));
      outgoingLight+=veil*(.075+1.24*film*film);
      vec3 reflected30=transformDirectionByInverseViewMatrix(reflect(-eye,normal),viewMatrix);
      float sweep30=abs(reflected30.y+.31*reflected30.x-.32);
      float aa30=min(.15,fwidth(sweep30));
      float line30=1.-smoothstep(.008,.03+aa30,sweep30);
      float amber30=1.-smoothstep(.001,.009+aa30,abs(sweep30-.055));
      outgoingLight+=(line30*vec3(.29,.62,.97)+amber30*vec3(.38,.2,.08))*(1.-smoothstep(.03,.15,aa30));
      // Recess the guidance lines behind the glazing by shifting their
      // apparent X position at oblique angles. Fade below a pixel.
      float x=abs(visorPos.x+.028*normal.x);
      float aa=max(fwidth(x),.001);
      float rail=1.-smoothstep(.003,.007+aa,abs(x-.146));
      float ticks=1.-smoothstep(.16,.21+fwidth(visorPos.z)*9.,abs(fract(visorPos.z*9.)-.5));
      outgoingLight+=rail*tint*(.48+1.1*ticks)*(1.-smoothstep(.006,.023,aa));
      #include <opaque_fragment>
      `,
      )
  }
  customProgramCacheKey() {
    return 'visor30'
  }
}
