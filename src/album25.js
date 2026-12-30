import { at41, duration41, witnessTick } from './witness41.js'
import { Flight } from './sim.js'
import { introLength } from './ops.js'

export const shotTimes = [4.5, introLength, 2.8]
const tracks = ['cross25', 'entry', 'shift25']

// A disposable flight keeps the cinema independent of saves, medals and radio logs.
// Use the very same countdown fields as a campaign or a LAN snapshot.
export function chapter25(index, code) {
  const stage = Math.floor(index / 3),
    scene = index % 3
  const g = new Flight({ stage, codes: [code], cinema: true })
  const start = [g.miniRun.schedule[0].at + 14, g.spawnTime, g.spawnTime + 29][scene]
  Object.assign(g, { timer: start, travel: 35 * start, album: true })
  g.team[0].grace = 0
  if (scene) g.spawnBoss()
  if (scene === 2) {
    g.skipBeat()
    Object.assign(g.boss, { t: 29, z: 38, hp: g.boss.max * 0.49, rage: true, deployed: true, enrageTime: 29 })
  }
  const duration = shotTimes[scene]
  const seek = (seconds) => {
    g[tracks[scene]] = Math.max(0.00001, duration - seconds)
    return g
  }
  seek(0)
  return { index, stage, scene, duration, seek, g, elapsed: 0, paused: false }
}

// Replay from the original clock and audio events without mutating the
// active campaign, unlocking a mission, or consuming a player's save.
export function evidence42(index, code, sounds) {
  const g = new Flight({ stage: index, codes: [code], cinema: true }, sounds)
  const at = at41[index]
  Object.assign(g, { timer: at, travel: 36 * at, album: true, witness41: duration41, entry: 0 })
  let last = 0
  const seek = (seconds) => {
    if (!last && seconds > 0) g.event('spectacle41', { index, kind: 'charge', x: -3 })
    witnessTick(g, seconds - last)
    last = seconds
    return g
  }
  return { index, stage: index, witness: true, duration: duration41, seek, g, elapsed: 0, paused: false }
}
