// Reel time (seconds), camera, sound and transition intensity. The 4 s knock interval stays uncut.
export const edits = [
  [
    [0, 'launch'],
    [2.5, 'bow'],
    [4, 'side'],
    [5.5, 'blade'],
    [6.5, 'motor'],
    [8, 'slingshot'],
    [10.26, 'beacon'],
  ],
  [
    [0, 'drift'],
    [4, 'listen'],
    [8, 'pull'],
    [10, 'slingshot'],
  ],
  [
    [0, 'approach'],
    [3, 'track'],
    [4, 'skate'],
    [5.17, 'under'],
    [6, 'brake'],
    [8, 'storm'],
    [9.34, 'blade'],
    [10.31, 'slip'],
  ],
  [
    [0, 'break'],
    [1.5, 'fall'],
    [4, 'lock'],
    [6.5, 'response'],
    [8, 'escape'],
    [8.98, 'under'],
    [9.96, 'slingshot'],
  ],
  [
    [0, 'mantle'],
    [1.33, 'skim'],
    [2.42, 'chase'],
    [3, 'brake'],
    [4, 'bank'],
    [5.09, 'blade'],
    [6.07, 'motor'],
    [7, 'pursuit'],
    [8, 'fire'],
    [9.83, 'run'],
    [11.04, 'under'],
  ],
  [
    [0, 'blast'],
    [1.5, 'case'],
    [4, 'recover'],
    [8, 'copies'],
    [10.05, 'slingshot'],
  ],
  [
    [0, 'fleet'],
    [2.5, 'lead'],
    [4, 'brake'],
    [4.77, 'screen'],
    [6, 'escort'],
    [8, 'line'],
    [10, 'breakout'],
  ],
  [
    [0, 'collapse'],
    [1.5, 'breach'],
    [3, 'bankfall'],
    [4, 'haul'],
    [5.82, 'cross'],
    [6.84, 'blade'],
    [8, 'clear'],
    [10.5, 'slingshot'],
  ],
  [
    [0, 'rewind'],
    [2, 'brake'],
    [4, 'shift'],
    [6, 'needle'],
    [7, 'eye'],
    [8, 'squad'],
    [9, 'chase'],
    [10, 'fold'],
  ],
  [
    [0, 'collapse'],
    [2, 'last'],
    [4, 'listen'],
    [8, 'home'],
    [11, 'landfall'],
  ],
]
// Ship / event-horizon contact. Sound transport and projection seek the
// same instant even if a media insert fails to decode or a co-op peer joins.
export const contactTime = [9.62, 11.11, 6.56, 11.06, 3.33, 11.1, 4.26, 11.21, 2.63, 10.84]
export const detonations = {
  3: [0.81, 1.2],
  4: [4.32, 8.36, 8.75, 9.14, 9.53],
  5: [0, 0.29, 0.58, 0.87, 1.16, 1.45],
  7: [0.73, 1.45, 2.17, 2.89],
  9: [0, 0.41, 0.82, 1.23, 1.64, 2.05],
}
export const mineFlight = 0.31
export const mines36 = detonations[4].slice(1).map((impact, index) => ({
  target: [-7 + index * 5, 1 + index, -35],
  launch: impact - mineFlight,
  impact,
}))
// One continuous travel map per four-second scene, zero displacement at both edits.
// Motion accelerates through the middle of each pass. Dialogue, music and cues stay on wall time.
const rates = {
  0: [1.32, 1.61, 1.48],
  2: [1.42, 1.66, 1.78],
  3: [1, 1.52, 1.73],
  4: [1.8, 1.64, 1.62],
  6: [1, 1.3, 1],
  7: [1, 1.53, 1.38],
  8: [1.37, 1.4, 1.72],
}
export function travel(i, segment, u) {
  const peak = rates[i]?.[segment] ?? 1
  return u - ((peak - 1) * Math.sin(2 * Math.PI * u)) / (2 * Math.PI)
}
export const speedCuts = [
  'blade',
  'under',
  'chase',
  'motor',
  'skim',
  'run',
  'cross',
  'slip',
  'dive',
  'track',
  'pursuit',
  'needle',
  'fold',
  'escape',
  'bank',
  'bow',
  'storm',
  'breach',
]
export function shotAt(i, t) {
  const list = edits[i],
    index = list.findLastIndex(([time]) => time <= t)
  const [start, name] = list[index],
    end = list[index + 1]?.[0] ?? (i === 9 ? 15 : 12)
  return {
    start,
    age: t - start,
    name,
    q: Math.min(1, (t - start) / (end - start)),
    fast: speedCuts.includes(name),
  }
}
