// Same deterministic effect generators on both paths. Hardware and the live
// mixer are only touched by the main thread after a user gesture.
import { bodyClips431 } from './foley.js'
import { atmosphereBank } from './tides.js'
import { energyBank33 } from './energy33.js'

export function render431(ctx, bank) {
  bodyClips431(ctx, bank)
  energyBank33(ctx, bank)
  Object.assign(bank, atmosphereBank(ctx))
}

export function bake431(rate) {
  const bank = {}
  const ctx = {
    sampleRate: rate,
    createBuffer(count, length, hz) {
      const planes = Array.from({ length: count }, () => new Float32Array(length))
      return { planes, sampleRate: hz, getChannelData: (n) => planes[n] }
    },
  }
  render431(ctx, bank)
  const clips = Object.entries(bank).map(([key, b]) => [key, b.sampleRate, b.planes])
  return { rate, clips }
}

export function install431(ctx, bank, data) {
  if (!data || data.rate !== ctx.sampleRate) return false
  const restored = {}
  try {
    for (const [key, rate, planes] of data.clips) {
      const buffer = ctx.createBuffer(planes.length, planes[0].length, rate)
      planes.forEach((plane, n) => buffer.copyToChannel(plane, n))
      restored[key] = buffer
    }
  } catch {
    return false
  }
  Object.assign(bank, restored)
  return true
}
