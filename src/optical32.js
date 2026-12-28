// White light is shared by all reactors. Bake the aperture and two
// independent populations of streaks once; timing follows contact, not FPS.
let glass
const plates = []
const clamp = (n) => Math.min(1, Math.max(0, n))
const W = 640,
  H = 344
function bake(w, h, paint) {
  const el = document.createElement('canvas')
  el.width = w * 2
  el.height = h * 2
  const c = el.getContext('2d')
  c.setTransform(2, 0, 0, 2, w, h)
  c.globalCompositeOperation = 'lighter'
  paint(c)
  return el
}
function halo(c, x, y, rx, ry, colours) {
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  for (const [t, col] of colours) g.addColorStop(t, col)
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function blade(c, a, length, width, power, blue) {
  c.save()
  c.globalAlpha = power
  c.rotate(a)
  const g = c.createLinearGradient(0, 0, length, 0)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.21, blue ? '#9fc7ff' : '#f9fcff')
  g.addColorStop(0.58, blue ? '#607aff95' : '#badcffc8')
  g.addColorStop(1, '#779bff00')
  c.fillStyle = g
  c.beginPath()
  c.moveTo(0, -width)
  c.quadraticCurveTo(length * 0.24, -width * 0.22, length, 0)
  c.quadraticCurveTo(length * 0.24, width * 0.22, 0, width)
  c.fill()
  c.restore()
}
function optics() {
  if (glass) return glass
  let seed = 32781
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const bright = bake(240, 240, (c) => {
    halo(c, 0, 0, 117, 113, [
      [0, 'white'],
      [0.14, '#9dbbffaa'],
      [0.34, '#5276f456'],
      [0.69, '#3e52da19'],
      [1, '#30269900'],
    ])
    halo(c, 0, 0, 51, 51, [
      [0, 'white'],
      [0.23, '#fdfffffe'],
      [0.52, '#bddfffb5'],
      [0.82, '#7cb3fe1b'],
      [1, '#5d91ff00'],
    ])
    halo(c, 0, 0, 24, 22, [
      [0, 'white'],
      [0.42, 'white'],
      [0.72, '#f7fdffb8'],
      [1, '#e4faff00'],
    ])
  })
  const blades = bake(292, 292, (c) => {
    // Opposed aperture spikes have a wide skirt and a hairline centre.
    for (const [deg, r, l, w] of [
      [-13, 137, 108, 3.2],
      [24, 105, 123, 2.5],
      [52, 89, 99, 1.8],
      [78, 118, 141, 2.4],
      [111, 125, 102, 3.1],
      [137, 130, 114, 1.9],
      [165, 72, 78, 1.3],
    ]) {
      for (const side of [0, 1]) {
        const a = (deg * Math.PI) / 180 + side * Math.PI
        const len = side ? l : r
        blade(c, a, len * 0.84, w * 3, 0.27, true)
        blade(c, a, len, w, 0.97, false)
        blade(c, a, len, 1, 0.95, false)
        for (let i = 0; i < 4; i++)
          blade(
            c,
            a + (rand() - 0.5) * 0.104,
            len * (0.54 + rand() * 0.44),
            0.65 + rand(),
            0.28 + rand() * 0.46,
            i % 2,
          )
      }
    }
  })
  const spray = bake(248, 248, (c) => {
    for (let i = 0; i < 126; i++)
      blade(
        c,
        rand() * Math.PI * 2,
        38 + rand() ** 2 * 82,
        rand() * 0.95 + 0.42,
        0.18 + rand() * 0.44,
        i % 3 === 1,
      )
  })
  const rail = bake(624, 64, (c) => {
    halo(c, 0, 0, 311, 27, [
      [0, '#ffffffdf'],
      [0.25, '#90d4ff41'],
      [0.8, '#436aff0a'],
      [1, '#5637ff00'],
    ])
    halo(c, 0, 0, 310, 6, [
      [0, 'white'],
      [0.24, '#aff7ffbd'],
      [0.69, '#4069f05c'],
      [1, '#4c22f500'],
    ])
    for (const [dy, wide, span, power] of [
      [0, 1.1, 311, 1],
      [0.15, 0.42, 305, 1],
      [-3, 0.53, 242, 0.49],
      [4.5, 0.52, 182, 0.45],
      [7, 0.5, 150, 0.22],
    ]) {
      c.globalAlpha = power
      halo(c, 0, dy, span, wide, [
        [0, 'white'],
        [0.3, '#f8fdff'],
        [0.61, '#8bccffdd'],
        [1, '#6b72ff00'],
      ])
    }
  })
  const ghost = bake(164, 120, (c) => {
    halo(c, 0, 0, 79, 36, [
      [0, '#a585ff75'],
      [0.42, '#745aff46'],
      [1, '#824cff00'],
    ])
    halo(c, -12, 0, 39, 28, [
      [0, '#62c6ff5a'],
      [0.8, '#304eff21'],
      [0.9, '#6977fc30'],
      [1, '#746dff00'],
    ])
    halo(c, 9, -2, 31, 24, [
      [0, '#9b44e762'],
      [0.7, '#893eff34'],
      [1, '#7312ff00'],
    ])
    halo(c, -3, 0, 72, 1.7, [
      [0, '#cebcff8f'],
      [1, '#8e36ff00'],
    ])
    halo(c, 25, -1, 5, 5, [
      [0, '#ffc6ffb0'],
      [1, '#915eff00'],
    ])
  })
  const mote = bake(96, 90, (c) => {
    halo(c, 0, 0, 47, 44, [
      [0, '#d8fbffaa'],
      [0.13, '#70cdffaf'],
      [0.35, '#378dff67'],
      [1, '#1d51ff00'],
    ])
    halo(c, 0, 0, 27, 1.4, [
      [0, '#c8faffbf'],
      [1, '#84c6ff00'],
    ])
  })
  return (glass = { bright, blades, spray, rail, ghost, mote })
}
if (typeof window !== 'undefined') {
  if (window.requestIdleCallback) window.requestIdleCallback(optics, { timeout: 2400 })
  else window.setTimeout(optics, 480)
}
// One small, screen-blended canvas per visible pilot, between scene and HUD.
// Clearing only the previous bounds prevents stale flares on cut, death or pause.
export function clearOptics32() {
  for (const plate of plates)
    if (plate?.active) {
      plate.active = false
      plate.el.style.visibility = 'hidden'
    }
}
function plateFor(slot) {
  if (plates[slot]) return plates[slot]
  const el = document.createElement('canvas')
  el.className = 'optics32'
  el.setAttribute('aria-hidden', 'true')
  el.dataset.pilot = slot
  document.getElementById('hud').before(el)
  return (plates[slot] = { el, c: el.getContext('2d'), active: false })
}
// Capture uses the same blend as the live compositor. No GPU readback in play.
export function expose32(target) {
  target.save()
  target.globalCompositeOperation = 'screen'
  for (const plate of plates)
    if (plate?.active) {
      const { el, x, y, s } = plate
      target.drawImage(el, x - (W * s) / 2, y - (H * s) / 2, W * s, H * s)
    }
  target.restore()
}
export function opticsFrame32(f, calm) {
  const u = f.phase
  if (calm)
    return { angle: 0, length: 0.44, burst: 0.5, opaque: 0.73 * (f.success ? 1 - u : 1), shift: 0, ghost: 0 }
  const ignite = 1 - Math.exp(-u * 31)
  const pulse = ignite * Math.exp(-u * 3.9)
  const burst = f.success ? 1.14 - 0.22 * u : f.now ? 0.83 + 0.24 * pulse : 0.69 + 0.48 * pulse
  return {
    angle: f.success ? 0.046 + 0.22 * u : f.now ? 0.022 + 0.105 * u : -0.104 + 0.126 * u,
    length: f.success ? 0.85 + 0.14 * ignite : f.now ? 0.94 - 0.19 * u : 0.63 + 0.32 * ignite - 0.27 * u,
    burst,
    opaque: f.alpha,
    shift: f.success ? u + 0.5 : f.now ? 0.38 + 0.24 * u : 0.38 * u,
    ghost: f.success ? 0.95 : f.now ? 0.84 : 0.66 + 0.23 * pulse,
  }
}
export function illuminate32(x, y, s, slot, f, calm, compact) {
  const plate = plateFor(slot)
  const { el, c } = plate
  const density = Math.min(2, Math.max(1, Math.ceil(s * window.devicePixelRatio)))
  if (el.width !== W * density) {
    el.width = W * density
    el.height = H * density
  }
  plate.active = true
  // Resize the compositor surface only when the viewport/formation changes.
  if (plate.s !== s) {
    el.style.width = W*s+'px'
    el.style.height = H*s+'px'
  }
  if (plate.s !== s || plate.x !== x || plate.y !== y)
    el.style.transform = 'translate3d('+(x-W*s/2)+'px,'+(y-H*s/2)+'px,0)'
  el.style.visibility = 'visible'
  Object.assign(plate, { x, y, s })
  // Under reduced motion a static cue follows the airframe without repainting.
  const still = calm && !f.success
  if (still && plate.still && plate.density === density) return
  plate.still = still
  plate.density = density
  c.setTransform(density, 0, 0, density, el.width / 2, el.height / 2)
  c.clearRect(-W / 2, -H / 2, W, H)
  c.globalCompositeOperation = 'lighter'
  const { bright, blades, spray, rail, ghost, mote } = optics()
  const a = opticsFrame32(f, calm)
  function stamp(img, x0, y0, w, h, alpha, angle = 0) {
    if (alpha <= 0.001) return
    c.save()
    c.globalAlpha = clamp(alpha)
    c.translate(x0, y0)
    if (angle) c.rotate(angle)
    c.drawImage(img, -w / 2, -h / 2, w, h)
    c.restore()
  }
  const t = a.opaque,
    b = a.burst
  const g = t * a.ghost * (compact ? 0.54 : 1)
  const travel = clamp((innerWidth * 0.5 - x) / innerWidth + 0.5)
  const dx = 135 + 58 * a.shift + 32 * travel
  stamp(ghost, dx, 1, 156, 109, g)
  stamp(mote, -81 - 47 * a.shift, -43 - 16 * travel, 73, 68, g * 0.85)
  stamp(mote, dx - 70, 4, 32, 29, g * 0.49)
  stamp(spray, 0, 0, 235 * b, 235 * b, t * 0.94, -a.angle * 1.73)
  stamp(blades, 0, 0, 282 * b, 282 * b, t, a.angle)
  stamp(rail, 0, 0, 624 * a.length, 61 * b, t)
  stamp(bright, 0, 0, 218 * b, 218 * b, t)
}
