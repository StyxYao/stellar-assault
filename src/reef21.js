// The film is a silent insert below the existing subtitle and letterbox layers.
// Its clock follows the local or co-op cut. Never stall a cut on media decoding.
let film, pending
export function closeReef() {
  if (!film) return
  film.pause()
  film.removeAttribute('src')
  film.load()
  film.remove()
  film = pending = null
}
export function syncReef(cut, settings) {
  // Use only the close-up here. The ensuing five seconds already show
  // the damaged clock in real time and must keep the selected ship.
  const rack = cut.i === 8
  const kiln = cut.i === 4
  const ark = cut.i === 6 ? 'inbound26' : cut.i === 7 ? (cut.success ? 'safe26' : 'lost26') : ''
  const src = ark ? ASSETS[ark] : kiln ? ASSETS.kiln24Film : rack ? ASSETS.rollcall23 : cut.i === 2 ? ASSETS.reef21 : null
  const id = ark ? ark : kiln ? 'kiln24' : rack ? 'rollcall23' : 'reef21'
  const end = ark ? (cut.i === 6 ? 4 : 3) : kiln ? 3 : rack ? 2 : 6
  if (film && film.id !== id) closeReef()
  if (!src || settings.calm || cut.t >= end || innerWidth < innerHeight) {
    closeReef()
    return
  }
  if (!film) {
    film = document.createElement('video')
    film.id = id
    film.muted = film.playsInline = true
    film.setAttribute('aria-hidden', 'true')
    film.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:0'
    document.querySelector('#hud').before(film)
    film.src = src
  }
  // A decode failure can happen after several visible frames. Leave the
  // failed element mounted until the edit so we never retry every frame.
  if (film.error) {
    film.style.opacity = 0
    return
  }
  const delta = cut.t - film.currentTime
  if (!film.seeking && film.readyState >= 2 && Math.abs(delta) > .26)
    film.currentTime = cut.t
  if (cut.paused || document.hidden) {
    if (!film.paused) film.pause()
  } else if (film.paused && !pending && !film.ended) {
    const thisFilm = film
    pending = film.play().catch(() => {}).finally(() => {
      if (film === thisFilm) pending = null
    })
  }
  film.style.opacity = film.readyState >= 2 && Math.abs(delta) < .3
    ? Math.max(0, Math.min(1, cut.t * 4, (end - cut.t) * (rack ? 6 : 3))) : 0
}
