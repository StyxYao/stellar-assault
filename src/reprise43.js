// Only the neighbouring fleet winds back. All public event markers are in
// campaign seconds, so radio and audio clients can detect crossings on seek.
import { campaign37, ease36 as ease } from './transit36.js'
function sequence(start, side, reverseAt, resumeAt) {
  const at = (dt) => Math.round((start + dt) * 100) / 100
  return Object.freeze({
    start,
    first: at(6.68),
    rewind: at(reverseAt),
    resume: at(resumeAt),
    second: at(12.68),
    end: at(17),
    side,
  })
}
const cuts = {
  3: sequence(143 + 3 * 0.61, 1, 8.2, 10.25),
  4: sequence(26 + 4 * 0.61, -1, 8.16, 10.7),
}

// Clock ships skip three teeth. Their noisy radio image can jump, but the
// physical geometry advances continuously through each brief lock.
function ratchet(v) {
  if (v < 0.28) return 0.28 * ease(v / 0.28)
  if (v < 0.35) return 0.28
  if (v < 0.66) return 0.28 + 0.42 * ease((v - 0.35) / 0.31)
  if (v < 0.73) return 0.7
  return 0.7 + 0.3 * ease((v - 0.73) / 0.27)
}

export function local43(cut, timer) {
  // On an exact cue seek, avoid a one-frame miss from subtracting
  // two floating point campaign times at the contact boundary.
  if (timer === cut.first || timer === cut.second) return 6.68
  const t = timer - cut.start
  if (timer <= cut.rewind) return t
  if (timer >= cut.resume) return t - 6
  const v = (timer - cut.rewind) / (cut.resume - cut.rewind)
  const rewind = cut.side > 0 ? ease(v) : ratchet(v)
  return cut.rewind - cut.start - (6 - cut.resume + cut.rewind) * rewind
}

export function reprise43(g) {
  const cut = cuts[g?.stage]
  if (!cut || g.timer < cut.start || g.timer >= cut.end || !campaign37(g)) return null
  const now = g.timer
  return {
    ...cut,
    t: now - cut.start,
    local: local43(cut, now),
    strength: ease((now - cut.rewind + 0.22) / 0.39) * ease((cut.resume + 0.44 - now) / 0.55),
    reversing: now >= cut.rewind && now < cut.resume,
  }
}
