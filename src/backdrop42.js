// Keep one source for the DOM compositor, cinema and world textures.
// HTTP sites may serve JPEGs with no-store. Keep their object URLs for the
// document lifetime, so selecting a decoded image cannot cause a second GET.
import * as T from 'three'

// Slow sites also need a usable GL sampler before the full JPEG arrives.
// Keep the two images independent so a late base decode cannot demote a texture.
const previews = new WeakMap()
export function skyMap(image) {
  const texture = new T.Texture()
  texture.colorSpace = T.SRGBColorSpace
  const base = previews.get(image)
  const update = () => {
    const source = image.complete && image.naturalWidth ? image : base
    if (source?.complete && source.naturalWidth && texture.image !== source) {
      texture.image = source
      texture.needsUpdate = true
    }
  }
  if (!image.complete || !image.naturalWidth) {
    image.addEventListener('load', update, { once: true })
    if (base && !base.complete) base.addEventListener('load', update, { once: true })
  }
  update()
  if (!texture.image) texture.image = new Image() // cinema also queries dimensions before the first load
  return texture
}

export function backdrops(node, assets) {
  const keys = ['bay', 0, 1, 2, 3, 4]
  let selected
  const slots = new Map()
  function present(slot) {
    if (slot !== selected) return
    const full = slot.ready && !slot.failed
    const url = full ? slot.image.src : slot.base
    if (
      node.dataset.displayed === String(slot.key) &&
      node.dataset.resolution === (full ? 'full' : 'base')
    )
      return
    node.dataset.displayed = String(slot.key)
    node.dataset.resolution = full ? 'full' : 'base'
    node.src = url
  }

  async function load(slot) {
    let url = assets[slot.key]
    const image = slot.image
    try {
      if (!url.startsWith('data:') && location.protocol !== 'file:') {
        const res = await fetch(url)
        if (!res.ok) throw Error('Sky HTTP ' + res.status)
        url = URL.createObjectURL(await res.blob())
      }
      await decode(image, url)
    } catch {
      slot.failed = true
      if (url.startsWith('blob:')) URL.revokeObjectURL(url)
      await decode(image, slot.base)
    }
    slot.ready = true
    present(slot)
  }

  function decode(image, url) {
    if (image.decode) {
      image.src = url
      return image.decode()
    }
    return new Promise((resolve, reject) => {
      image.addEventListener('load', resolve, { once: true })
      image.addEventListener('error', reject, { once: true })
      image.src = url
    })
  }

  for (const key of keys) {
    const slot = { key, base: assets['base42_' + key], image: new Image() }
    slot.image.decoding = 'async'
    if (key !== 'bay' && !assets[key].startsWith('data:')) {
      const base = new Image()
      base.src = slot.base
      previews.set(slot.image, base)
    }
    slots.set(key, slot)
    load(slot).catch(() => {
      slot.failed = true
    })
  }
  return {
    skies: keys.slice(1).map((key) => slots.get(key).image),
    select(key) {
      selected = slots.get(key)
      present(selected)
    },
  }
}
