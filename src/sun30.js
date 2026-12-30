// Directional key, bounce off the terrain and a grazing practical light.
// The shadow filter receives this same key transformed to camera space.
import {reveal30} from './lens30.js'
import { Color, Vector3 } from 'three'
const palette = [
  [0xffe4c3,0x9bc3ed,0x5975bb,0x80daff,0x7696bf],
  [0xc8eaff,0xa192ef,0x8643bf,0x46eaff,0x887cce],
  [0xc6deff,0xa6b1db,0xff5523,0xff8436,0x974035],
  [0xffe8c4,0xb6d4ff,0xe9a057,0xffedbf,0xab895b],
  [0xb1dfff,0x92a5ed,0x765ec1,0xffb063,0x716ac3],
  [0xfff4df,0xacd4ff,0x3c5e91,0xa7dfff,0x5a8bc8],
  [0xffdfc9,0xb2aaff,0x914676,0x84efff,0x835796],
].map(row=>row.map(c=>new Color(c)))
const origin=new Vector3()
export function illuminate30(stage,game,route,t,calm,world,sun,ambient,edge,capital,gate) {
  const bay=!game
  const voidFlight=game?.beyond || game?.phase==='rift'
  const [key,sky,ground,rim,haze]=palette[bay?5:voidFlight?6:stage]
  const clock=calm?0:t
  const phase=bay?clock*.57:calm?0:(game.travel+route.distance)*.035
  const sweep=Math.sin(phase)
  const yaw=route.yaw||0
  const turn=stage===1||stage===4?-1:1
  const arc=calm?0:.16*Math.sin(clock*.34)
  sun.color.copy(key)
  ambient.color.copy(sky)
  ambient.groundColor.copy(ground)
  if(bay) {
    sun.position.set(-3.6+2.2*sweep,6.1,2.8+1.9*Math.cos(phase))
    const shade=sun.userData.shade45||0
    sun.intensity=3.24*(1-shade)
    ambient.intensity=.42*(1-.9*shade)
    if(sun.userData.shade45===undefined) {
      edge.position.set(-4.3,1.1,-6)
      edge.color.copy(rim)
      edge.intensity=3.25
      world.environmentIntensity=.57
    }
    world.environmentRotation.y=.38*sweep
  } else {
    sun.position.set(turn*(6.4+1.9*sweep)-yaw*6,5.6+arc*3,3.2+2.4*yaw)
    // Direct light recedes behind pylons while coloured fill stays visible.
    const occlusion=calm||voidFlight?0:Math.pow(Math.max(0,Math.cos(phase*.63)),6)
    sun.intensity*=1.55-.56*occlusion
    ambient.intensity*=stage===2?.76:.55
    if(!gate){
      edge.color.copy(rim)
      edge.position.set(-turn*7.2,stage===2?-4:1.8,1.35+arc*4)
      edge.intensity=(capital?1.6:.72)+.68*occlusion
    }
    const lock=reveal30(game,calm)
    if(lock>0){
      // A narrow sweep across the plating as the second set of joints opens.
      const age=game.entry?4.75-game.entry:2.8-game.shift25
      const sweep=turn*Math.sin((age-1.35)*(game.entry?1.06:1.51))
      edge.position.set(6.7*sweep,4.5-2.4*lock,-4.7)
      edge.intensity+=lock*3.2
      sun.intensity*=1-.39*lock
      ambient.intensity*=1-.26*lock
      world.environmentRotation.y+=.69*lock*sweep
    }
    world.environmentRotation.y+=turn*(.31+arc)
    world.environmentIntensity*=.94
  }
  return haze
}
export function keyDirection(light, camera, output) {
  return output.copy(light.position).sub(light.target?.position||origin).transformDirection(camera.matrixWorldInverse)
}
