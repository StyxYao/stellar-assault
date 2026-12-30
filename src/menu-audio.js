import { bytes431 } from './bytes431.js'
import { musicGain } from './level41.js'
// Classic render/ui.js and platform/web/audio.js. No combat reverb or distortion.
const banks = new WeakMap()
const confirmations = /^(start|resume|continue|retry|skin|train|practice|orbit|range|film|watch(All|[0-9])|mod[0-3])$/
export const menuVolume = (level) => musicGain('menu-m',level)

export function prepareMenu(ctx) {
  if (!ctx || banks.has(ctx)) return
  const bus = ctx.createGain(), comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -16
  comp.knee.value = 20
  comp.ratio.value = 5
  comp.attack.value = 0.003
  comp.release.value = 0.25
  bus.connect(comp).connect(ctx.destination)
  const clips = ['ui_move', 'ui_holo', 'ui_metal'].map(async (key) => {
    const data = ASSETS['extra-' + key].split(',')[1]
    return ctx.decodeAudioData(bytes431(data).buffer)
  })
  banks.set(ctx, {bus, ready: Promise.all(clips).catch(() => null)})
}

export async function menuFeedback(ctx, id, level) {
  const bank = banks.get(ctx)
  if (!bank) return
  bank.bus.gain.value = 0.61965 * (level / 2)
  if (!level) return
  const clips = await bank.ready
  if (!clips || document.hidden || ctx.state === 'closed') return
  const yes = confirmations.test(id)
  const at = ctx.currentTime
  for (const [index, volume] of [[yes ? 1 : 0, yes ? 0.13 : 0.15], [2, yes ? 0.20 : 0.10]]) {
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    source.buffer = clips[index]
    gain.gain.value = volume
    source.connect(gain).connect(bank.bus)
    source.onended = () => { source.disconnect(); gain.disconnect() }
    source.start(at)
  }
}
