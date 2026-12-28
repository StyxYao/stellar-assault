// Camera and gaffer share the instant at which the armour locks.
// Returns zero during live play or when motion reduction is enabled.
import {MathUtils} from 'three'
import {scaleAt} from './sim.js'
import {introLength} from './ops.js'
const smooth=MathUtils.smoothstep
export function reveal30(g,calm) {
  if(calm || !g?.boss || (!g.entry && !g.shift25))return 0
  if(g.entry){
    const t=introLength-g.entry
    return smooth(t,3.25,4.71)*(1-smooth(t,4.84,6.22))
  }
  const t=2.8-g.shift25
  return smooth(t,.45,1.35)*(1-smooth(t,1.42,2.32))
}
export function plane30(camera,g,calm) {
  if(!reveal30(g,calm))return 0
  const b=g.boss,k=scaleAt(b.z)
  const e=camera.matrixWorldInverse.elements
  return Math.max(0,-(e[2]*b.x*k+e[6]*b.y*k-e[10]*b.z+e[14]))
}
