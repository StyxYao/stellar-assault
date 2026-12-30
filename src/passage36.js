import { epoch40, transit36, incident37, campaign37, spectacle39 } from './transit36.js'
// Edges in simulation time. A pause or a delayed network snapshot cannot
// stack repeated booms. Separate charge and exit so the impact stays in sync.
export function edge36(j) {
  if (!j.active || j.delta < -1.34 || j.delta > 0.55) return 0
  return (j.arrival ? 2 : 0) + (j.delta < 0 ? 1 : 2)
}
// Match the distant hull's first contact. Do not replay old impacts on seek.
export function impact38(j, g) {
  const epoch = epoch40(g)
  if (epoch && epoch.age >= 0 && epoch.age < .16)
    return {side:epoch.side, heavy:epoch.stage===2 || epoch.leg===1, at:g.timer-epoch.age}
  const cue = incident37(j, g)
  if (!cue || cue.fade < 0.42) return
  const act = Math.floor(cue.t / 11.8)
  const dt = cue.t - 11.8 * act - 6.68
  if (dt < 0 || dt > 0.16) return
  return { side: (act + cue.index) % 2 ? 1 : -1, heavy: cue.index % 5 === 3, at: g.timer - dt }
}
function distant38(ctx, bus, hit, vol, t) {
  if (!hit || Math.abs(hit.at - (bus.hitAt38 ?? -1)) < 0.3) return
  bus.hitAt38 = hit.at
  if (!vol || !bus.clips?.plate1 || !bus.clips.body30) return
  const air = ctx.createBiquadFilter(),
    pan = ctx.createStereoPanner()
  air.type = 'lowpass'
  air.frequency.setValueAtTime(hit.heavy ? 1450 : 950, t)
  air.frequency.exponentialRampToValueAtTime(240, t + 0.63)
  air.connect(pan)
  pan.pan.value = hit.side * 0.56
  pan.connect(bus.dry)
  for (const [clip, offset, gain, rate] of [
    ['plate1', 0, 0.092, 0.7],
    ['body30', 0.06, 0.17, 0.65],
  ]) {
    const src = ctx.createBufferSource(),
      amp = ctx.createGain()
    src.buffer = bus.clips[clip]
    src.playbackRate.value = rate * (hit.heavy ? 0.86 : 1)
    amp.gain.value = vol * gain * (hit.heavy ? 1 : 0.71)
    src.connect(amp)
    amp.connect(air)
    src.start(t + offset)
  }
}

// Each chapter borrows its materials from the game's existing effects bank.
// Two impact layers, low pass, approach speed, lateral direction, echo delay.
const voices = [
  ['shear0', 'plate1', 1950, 0.95, -1, 0.135], // tether tears, cable snaps
  ['shear2', 'body12', 3550, 1.46, 1, 0.034], // short electric restrike
  ['body20', 'body30', 720, 0.67, -1, 0.121], // strata slipping below the ship
  ['body11', 'plate0', 1740, 1.12, 1, 0.098], // battery walking across the hull
  ['body32', 'gear35', 1330, 0.81, -1, 0.185], // ratchet closes after a reversed stroke
]

// Only one small mono buffer per audio context. Never reverse the original
// gear sample, which may be playing on another voice.
export function backwards(ctx, bus) {
  if (bus.reverse39) return bus.reverse39
  const gear = bus.clips.gear35
  if (!gear) return
  const b = ctx.createBuffer(1, gear.length, gear.sampleRate)
  b.getChannelData(0).set(gear.getChannelData(0))
  b.getChannelData(0).reverse()
  return (bus.reverse39 = b)
}

function voice39(ctx, bus, out, t, clip, gain, rate, hz, pan, endPan, approach = 0) {
  const buffer = clip === 'rewind' ? backwards(ctx, bus) : bus.clips[clip]
  if (!buffer) return
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    stereo = ctx.createStereoPanner(),
    amp = ctx.createGain()
  src.buffer = buffer
  // Sweep up through the approach, then down as the ring passes behind.
  src.playbackRate.setValueAtTime(rate*(approach?.80:1), t)
  const duration = Math.min(approach || 4, buffer.duration / rate)
  const at = approach ? t + approach - duration : t
  const end = at + duration
  src.playbackRate.exponentialRampToValueAtTime(rate*(approach?1.12:.72),at+duration*.84)
  filter.type = 'lowpass'
  filter.Q.value = -3
  filter.frequency.setValueAtTime(approach ? 245 : hz, at)
  filter.frequency.exponentialRampToValueAtTime(approach ? hz : 215, at + duration * 0.84)
  stereo.pan.setValueAtTime(pan, at)
  stereo.pan.linearRampToValueAtTime(endPan, at + duration * 0.94)
  amp.gain.setValueAtTime(0, at)
  amp.gain.linearRampToValueAtTime(gain, at + Math.min(0.21 * duration, approach ? 0.13 : 0.002))
  amp.gain.setValueAtTime(gain, end - Math.min(duration * 0.26, approach ? 0.046 : 0.15))
  amp.gain.linearRampToValueAtTime(0, end)
  src.connect(filter).connect(stereo).connect(amp).connect(out)
  src.start(at, approach ? Math.max(0, buffer.duration - duration * rate) : 0)
  src.stop(end + 0.005)
}

// One centred pressure front per crossing. Keep the lowest partial in
// phase across channels. Short overtones survive a phone's bass roll-off,
// then release early to leave room for combat cues.
function pressure40(ctx, out, t, arrival, scenery) {
  const floor = arrival ? 39 : 46
  const length = arrival ? 0.53 : 0.36
  const scale = scenery ? 0.84 : 0.47
  for (const [ratio, level, decay] of [
    [1, arrival ? 0.148 : 0.132, 1],
    [3, 0.047, 0.58],
    [4.12, 0.028, 0.39],
  ]) {
    const source = ctx.createOscillator()
    const amp = ctx.createGain()
    const hz = source.frequency
    const onset = t + (arrival ? 0.006 : 0.002)
    const peak = onset + (arrival ? 0.017 : 0.011)
    const end = onset + length * decay
    hz.setValueAtTime(ratio * (arrival ? 127 : 146), onset)
    hz.exponentialRampToValueAtTime(ratio * (floor + 16), onset + (arrival ? 0.058 : 0.039))
    hz.exponentialRampToValueAtTime(ratio * floor, end)
    const gain = amp.gain
    gain.setValueAtTime(0, onset)
    gain.linearRampToValueAtTime(level * scale, peak)
    gain.exponentialRampToValueAtTime(level * scale * 0.55, onset + 0.27 * length * decay)
    gain.exponentialRampToValueAtTime(0.00001, end)
    gain.linearRampToValueAtTime(0, end + 0.005)
    source.connect(amp).connect(out)
    source.start(onset)
    source.stop(end + 0.006)
  }
}

function score39(ctx, bus, g, t, vol, scenery, leg, kind, delta, cue) {
  const [front, reflection, hz, speed, dir, delay] = voices[g.stage]
  const sign = cue?.side ?? (leg ? -dir : dir)
  const far = kind === 2,
    arrival = kind === 1
  const side = sign * (far ? 0.54 : arrival ? -0.29 : 0.19)
  const pitch = speed * (leg ? 0.912 : 1)
  const out = ctx.createGain()
  const trim = !scenery ? 0.39 : far ? 0.62 : 0.8
  out.gain.value = vol * trim
  out.connect(bus.dry)
  bus.active39?.out.gain.setTargetAtTime(0, t, 0.012)
  bus.active39 = { out, stage: g.stage, vol, scenery, trim }
  const sound = (clip, level, rate, cutoff, x, y, offset = 0, span = 0) =>
    voice39(ctx, bus, out, t + offset, clip, level, rate, cutoff, x, y, span)
  if (delta < 0) {
    // Leave a small pressure drop before crossing the gate. The hit itself
    // is fired by the world clock, never by the precursor's audio clock.
    const span = -delta - (far ? 0.012 : arrival ? 0.039 : 0.081)
    if (span < 0.06) return
    sound(
      'draw',
      far ? 0.103 : arrival ? 0.138 : 0.174,
      far ? 1.01 : 1.2 + pitch * 0.41,
      hz,
      -side,
      side,
      0,
      span,
    )
    if (scenery && g.stage === 4)
      sound('rewind', far ? 0.058 : 0.064, leg ? 1.14 : 0.94, 2350, -side, side, 0, span)
    return
  }
  // Incoming gates exhale a wide wake. The exit lands closer to centre,
  // with a low hull contact instead of a second high whistle.
  sound(
    arrival ? 'depth' : 'tide',
    far ? 0.151 : arrival ? 0.31 : 0.242,
    far ? 1.04 : arrival ? 1.23 : 1.41,
    Math.min(1280, hz),
    side * 0.42,
    -side * 0.57,
  )
  sound(front, far ? 0.18 : arrival ? 0.162 : 0.128, pitch, hz, side, -side * 0.38)
  if (!far) pressure40(ctx, out, t, arrival, scenery)
  if (!scenery) return
  sound(reflection, far ? 0.093 : 0.115, pitch * 0.87, hz * 0.82, -side, -side * 0.35, delay)
  if (g.stage === 3 || g.stage === 1)
    sound(front, far ? 0.073 : 0.062, pitch * 1.22, hz * 0.75, -side, -side * 0.9, delay * 2.23)
  if(!far){
    // A wide return off the near pylons, followed by the much darker wake.
    sound('shear'+(g.stage%3),.072,arrival?1.22:1.58,3900,-side,side,.024)
    sound('depth',arrival?.089:.074,arrival?.79:.91,681,-side*.68,side*.45,arrival?.307:.236)
  }
  if (arrival) sound('body30', 0.115, 0.78, 920, 0, 0, 0.043)
}

export function passage36(ctx, bus, g, vol, t, scenery = true) {
  const campaign = campaign37(g)
  const active = bus.active39
  if (active && (!vol || !campaign || active.stage !== g.stage || active.scenery !== scenery)) {
    active.out.gain.setTargetAtTime(0, t, 0.012)
    bus.active39 = null
  } else if (active && active.vol !== vol) {
    active.out.gain.setTargetAtTime(vol * active.trim, t, 0.021)
    active.vol = vol
  }
  if (!campaign) return
  const j = transit36(g)
  if (scenery) distant38(ctx, bus, impact38(j, g), vol, t)
  const edge = edge36(j)
  const cue = !edge && scenery ? spectacle39(g) : null
  if (!edge && (!cue || cue.age < -4 || cue.age > 0.2)) {
    bus.passage36 = 0
    return
  }
  const leg = cue?.leg ?? j.leg
  const delta = cue?.age ?? j.delta
  const kind = edge ? Number(j.arrival) : 2
  // Include the stage and leg for late joins, retain through a pause, and
  // suppress muted crossings rather than queueing them up for unmute.
  const key = 1 + g.stage * 12 + leg * 6 + kind * 2 + Number(delta >= 0)
  if (bus.passage36 === key) return
  bus.passage36 = key
  if (delta > 0.2 || !vol || !bus.clips) return
  score39(ctx, bus, g, t, vol, scenery, leg, kind, delta, cue)
}
