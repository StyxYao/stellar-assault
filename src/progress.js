import { readKeys, readEvidence } from './blackbox.js'
import { objectives } from './ops.js'
import { Flight } from './sim.js'

// Only campaign progress crosses devices. Display, input bindings, audio,
// temporary battle state and asset references belong to the receiving machine.
const format = 'stellar-flight/1'
export const fileLimit = 128 * 1024
function check(v) {
  if (!v) throw Error('Invalid progress')
}
function number(v, lo = 0, hi = 1e10, fraction = false) {
  check((fraction ? Number.isFinite(v) : Number.isInteger(v)) && v >= lo && v <= hi)
  return v
}
function entries(map, re, parse) {
  check(map && typeof map === 'object' && !Array.isArray(map))
  return Object.fromEntries(
    Object.entries(map).map(([key, v]) => {
      check(re.test(key))
      return [key, parse(v, key)]
    }),
  )
}
function medal(m, index) {
  check(['S', 'A', 'B', 'C'].includes(m.rank))
  const a = { rank: m.rank }
  for (const k of ['score', 'chain', 'loss', 'evades', 'kills', 'time'])
    a[k] = number(m[k] ?? 0, 0, 1e10, true)
  if (m.task) {
    const definition = objectives.find(([name]) => name === m.task.name) ?? objectives[index]
    check(definition)
    const [name, goal] = definition
    a.task = {
      name,
      goal,
      value: number(m.task.value ?? 0),
      done: m.task.done === true,
      failed: m.task.failed === true,
      disabled: m.task.disabled === true,
    }
  }
  return a
}
function resume(r) {
  if (r == null) return null
  const stage = number(r.stage, 1, 4),
    { codes, difficulty } = r.opts,
    src = r.snap
  check(
    Array.isArray(codes) &&
      [1, 2].includes(codes.length) &&
      Array.isArray(src.team) &&
      src.team.length === codes.length,
  )
  const opts = {
    stage,
    difficulty: number(difficulty, 0, 2),
    codes: codes.map((k) => number(k, 0, 8)),
    mode: 0,
  }
  const snap = new Flight(opts).checkpoint
  for (const k of ['score', 'kills', 'damage', 'time', 'maxChain'])
    snap[k] = number(src[k] ?? 0, 0, 1e10, true)
  check(Array.isArray(src.medals) && src.medals.length <= stage)
  snap.medals = src.medals.map(medal)
  for (const [i, p] of snap.team.entries()) {
    const q = src.team[i]
    check(q.code === p.code)
    p.max = number(q.max, 1, 12)
    p.hp = number(q.hp, 0, p.max)
    p.weapon = number(q.weapon, 0, 3)
    p.level = number(q.level, 1, 8)
    p.drive = number(q.drive, 1, 4, true)
    p.coil = number(q.coil ?? 0, 0, 4)
    p.over = number(q.over ?? 1, 1, 2, true)
  }
  return { stage, opts, snap }
}
function progress(s) {
  return {
    open: number(s.open, 0, 4),
    orbitBest: number(s.orbitBest ?? 0),
    record: entries(s.record, /^[01]-[12]-[012]$/, (v) => number(v)),
    medals: entries(s.medals, /^[01]-[12]-[012]-[0-4]$/, (m, key) => medal(m, +key.at(-1))),
    drillPB: entries(s.drillPB ?? {}, /^[0-6]-[012]-[0-8]$/, (v) => number(v, 0.001, 86400, true)),
    transmissions: readKeys(s),
    evidence: objectives.map((_, i) => readEvidence(s, i)),
    resume: resume(s.resume),
  }
}
export function encodeProgress(store) {
  return JSON.stringify({ format, data: progress(store) })
}
export function decodeProgress(text) {
  check(typeof text === 'string' && text.length <= fileLimit)
  const envelope = JSON.parse(text)
  check(envelope.format === format)
  return progress(envelope.data)
}
export function describeProgress(s) {
  return (
    '解锁至 0' +
    (s.open + 1) +
    '　·　' +
    (s.resume ? '续关 0' + (s.resume.stage + 1) + ' / ' + s.resume.opts.codes.length + 'P' : '暂无续关') +
    '<br>通讯 ' +
    readKeys(s).length +
    '　·　评级 ' +
    Object.keys(s.medals).length +
    '　·　演练 ' +
    Object.keys(s.drillPB || {}).length
  )
}
