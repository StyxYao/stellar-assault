// A short, deterministic stereo impulse for the warning and dodge only.
// All send and return paths share the normal game limiter. No feedback loops.
const rooms = new WeakMap()
const responses = new WeakMap()
function impulse(ctx) {
  if (responses.has(ctx)) return responses.get(ctx)
  const rate = ctx.sampleRate
  const highpass = 1 - Math.exp((-6.283 * 210) / rate)
  const ir = ctx.createBuffer(2, Math.ceil(rate * 0.72), rate)
  for (let side = 0; side < 2; side++) {
    const a = ir.getChannelData(side)
    let seed = 59471 + side * 7027
    let low = 0,
      dc = 0,
      power = 0
    // Delay the diffuse field by 27ms and soften highs as the room decays.
    for (let i = Math.floor(rate * 0.027); i < a.length; i++) {
      const t = i / rate
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      low += (seed / 2147483648 - low) * (1 - Math.exp((-6.283 * (6500 - 6400 * t)) / rate))
      dc += (low - dc) * highpass
      const swell = Math.max(0, Math.min(1, (t - 0.027) * 24, (0.72 - t) * 22))
      const v = (low - dc) * swell * Math.exp(-t * 7.75)
      a[i] = v
      power += v * v
    }
    const k = 0.61 / Math.sqrt(power)
    for (let i = 0; i < a.length; i++) a[i] *= k
    for (const [delay, amount] of [
      [0.018, 0.22],
      [0.031, -0.16],
      [0.043, 0.13],
      [0.114, 0.27],
      [0.228, 0.14],
    ]) {
      a[Math.round(rate * (delay + side * 0.0037))] += amount
    }
  }
  responses.set(ctx, ir)
  return ir
}

export function prepareRoom32(ctx, out) {
  if (!ctx.createConvolver) return
  if (rooms.has(out)) return rooms.get(out)
  const send = ctx.createGain()
  send.channelCount = 1
  send.channelCountMode = 'explicit'
  const plate = ctx.createConvolver()
  plate.normalize = false
  plate.buffer = impulse(ctx)
  const bus = ctx.createGain()
  send.connect(plate).connect(bus).connect(out)
  const room = { send, bus, used: false }
  rooms.set(out, room)
  return room
}

export function reflect32(ctx, source, out, mix) {
  const room = prepareRoom32(ctx, out)
  if (!room) return source.connect(out)
  room.used = true
  const send = ctx.createGain()
  send.gain.value = mix
  source.connect(room.bus)
  source.connect(send).connect(room.send)
}

// Stop a ringing cue on pause. A rapid resume gets a fresh bus, so no
// stale reflection can return. Unconnected voices die with their source.
export function hushRoom32(ctx, out) {
  const room = rooms.get(out)
  if (!room?.used) return
  const t = ctx.currentTime
  room.bus.gain.setValueAtTime(1, t)
  room.bus.gain.linearRampToValueAtTime(0, t + 0.014)
  rooms.delete(out)
}
