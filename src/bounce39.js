// Use the existing grazing back light and environment instead of adding
// shadow passes. The light follows the source side, leaving UI and sky alone.
import { Color } from 'three'
import { epoch40, spectacle39, ease36 } from './transit36.js'
const tint = new Color()
const sources = [
  [0xff9952, 0x999bff, 0xff6422, 0x7bd4ff, 0x87aaff],
  [0x69dfff, 0x69cfff, 0xffa339, 0xffae59, 0xc18aff],
]
const decay = [0.66, 0.28, 1.12, 0.43, 0.51]
export function bounce39(game, jump, settings, back, world) {
  if (!game || !settings.quality || settings.calm) return
  const epoch = epoch40(game)
  if(epoch){
    const { side, fade, age, stage } = epoch
    const pulse = ease36(1+age/.54)*Math.exp(-Math.max(age,0)*1.39)
    const k = fade*(.41+.59*pulse)
    back.position.x += (side*8-back.position.x)*k
    back.color.lerp(tint.set([0x78caff,0x8c87ff,0xff7a3d,0xffcd70,0xbc77ff][stage]),k)
    back.intensity += 3.36*k
    world.environmentIntensity += .064*k
    return
  }
  const cue = spectacle39(game)
  if (cue) {
    const { age, stage, leg, side, fade } = cue
    const lead = ease36(1 + age / 3.35) * (1 - ease36(age / 0.54))
    const power =
      age < 0 ? ease36(1 + age / 0.19) : Math.exp(-age / decay[stage])
    let echo = 0
    if (stage === 1 || stage === 3) {
      const d = age - (stage === 3 ? 0.73 : 0.34)
      echo = 0.53 * Math.exp(-Math.abs(d) * 6)
    }
    const weight = fade * (0.2 * lead + power + echo)
    const k = fade * ease36(1 + age / 3) * (1 - ease36(age / 3.6))
    back.position.x += (side * 8.5 - back.position.x) * k
    back.position.y += k * (1.75 - 1.3 * Math.max(age, 0))
    back.color.lerp(tint.set(sources[leg][stage]), k * 0.94)
    back.intensity += weight * 3.8
    world.environmentIntensity += weight * 0.084
  } else if (jump.active) {
    const d = jump.delta
    // Return to neutral before the existing transit flash.
    const ramp = ease36((d + 5.7) / 4.4) * (1 - ease36((d + 1.24) / 1.18))
    const wake = jump.arrival ? ease36(d / 0.5) * (1 - ease36(d / 2.58)) : 0
    const k = ramp + 0.55 * wake
    back.color.lerp(tint.set(jump.arrival ? 0xffcd8a : 0x83eeff), 0.74 * k)
    back.intensity += 1.73 * k
    world.environmentIntensity += k * 0.057
  }
}
