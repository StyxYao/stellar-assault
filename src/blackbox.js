import { spoken, ending, endingNames, endingLines, riftLines, mergeLines, miniLine } from './story.js'
import { objectives } from './ops.js'

// Store only validated cue keys, never subtitles or HTML from local storage.
// File order follows reception. Different outcomes survive campaign restarts.
const catalog = new Map()
function register(key, stage, line, channel = 'COM') {
  catalog.set(String(key), { stage, line, channel })
}
for (let stage = 0; stage < 5; stage++) {
  const g = { stage, task: {} }
  for (let i = 0; i < 5; i++) register(i < 3 ? stage * 3 + i : 24 + 2 * stage + i - 3, stage, spoken(g, i))
  for (let j = 0; j < (stage === 4 ? 3 : 1); j++) register('D' + stage + j, stage, miniLine(stage, j), 'RX')
}
register(22, 1, spoken({ stage: 1, rescued: true }, 0))
register(23, 4, spoken({ stage: 4, lift: true }, 0))
register('24D', 0, spoken({ stage: 0, task: { done: true } }, 3))
register('31F', 3, spoken({ stage: 3, task: { failed: true } }, 4))
riftLines.forEach((row, i) => register(i + 15, 4, row, 'Ω'))
mergeLines.forEach((row, i) => register('M' + i, 4, row, 'Ω'))
endingLines.forEach((row, i) => register(i + 18, 4, row, 'END'))

export function cueKey(g, id) {
  if (id === 24 && g.task.done) return '24D'
  if (id === 31 && g.task.failed) return '31F'
  return String(id)
}
export function logCue(store, game, id) {
  if (!game || game.opts.mode || game.opts.practice || game.lesson || game.orbit) return false
  const key = cueKey(game, id)
  if (catalog.get(key)?.stage !== game.stage) return false
  const seen = readKeys(store)
  if (seen.includes(key)) return false
  store.transmissions = [...seen, key]
  return true
}
export function readKeys(store) {
  return Array.isArray(store.transmissions)
    ? [...new Set(store.transmissions.filter((k) => catalog.has(k)))]
    : []
}
export function portrait(by) {
  return by.includes('塔台') ? 0 : by.includes('零七') ? 1 : by.includes('缄默') ? 3 : 2
}
// The recorder stores the latest completed flight in each sector. The radio
// log above retains all routes, even if a different branch is flown later.
const records = [
  ['+68.00 kg', '力传感器记录了六次敲击。空舱多出来的惯性质量，正好是沈砚上周的体检读数。'],
  ['36.8 °C', '加热器断电后，舱壁上有一块地方始终比周围暖。五根手指抵在玻璃内侧。'],
  ['07 × 5', '五段录音的密钥都通过了验证。把吸气声对齐，能听见五颗心脏，各跳各的。'],
  ['1200 / 1200', '底册移交完毕。零七父亲的签名压到了下一行。那一行签的是沈砚。'],
  ['INDEX ∅', '撤销最后一条索引后，系统停止点名。'],
]
export function fileEvidence(store, g) {
  if (g.opts.mode || g.opts.practice || g.orbit || g.lesson || !['clear', 'won'].includes(g.phase))
    return false
  const files = records.map((_, i) => readEvidence(store, i))
  files[g.stage] = g.stage === 4 ? ending(g).id - 18 : Number(!!g.task.done)
  store.evidence = files
  return true
}
export function readEvidence(store, stage) {
  const v = Array.isArray(store.evidence) ? store.evidence[stage] : null
  return Number.isInteger(v) && v >= 0 && v <= (stage === 4 ? 3 : 1) ? v : null
}
function report(store, stage) {
  const result = readEvidence(store, stage)
  if (result === null) return ''
  const lost = stage === 3 && !result
  const [value, body] = lost
    ? ['LOST', '舱门打开时，纸灰还在飘。零七在手套上临摹父亲的签名，写了三遍。']
    : records[stage]
  const detail =
    stage === 0
      ? result
        ? '两张指纹胶片已封存。'
        : '指纹胶片不全。'
      : stage === 4
        ? '最后一条录音存入「' + endingNames[result] + '」。'
        : ''
  return (
    '<aside class="casefile"><canvas width="350" height="180" aria-hidden="true" data-result="' +
    result +
    '"></canvas><div><small>最近通关</small><b>' +
    value +
    '</b><p>' +
    body +
    detail +
    '</p></div></aside>'
  )
}
export function archivePage(store, stage, sectors) {
  const keys = readKeys(store),
    entries = keys.map((k) => catalog.get(k))
  const nav = sectors
    .map(
      (_, i) =>
        '<button data-do="file' +
        i +
        '" aria-label="' +
        sectors[i] +
        '" aria-pressed="' +
        (i === stage) +
        '">0' +
        (i + 1) +
        '<small>' +
        entries.filter((e) => e.stage === i).length +
        '</small></button>',
    )
    .join('')
  const rows = entries.filter((e) => e.stage === stage)
  const result = rows
    .map(({ line: [by, text], channel }) => {
      const who = portrait(by)
      return (
        '<article class="sender' +
        who +
        '"><i style="background-position:' +
        (who % 2) * 100 +
        '% ' +
        (who > 1 ? 100 : 0) +
        '%"></i><div><strong>' +
        by +
        '</strong><small>' +
        channel +
        '</small><p>' +
        text +
        '</p></div></article>'
      )
    })
    .join('')
  return (
    '<section class="recorder"><nav>' +
    nav +
    '</nav><div class="manifest"><strong>' +
    sectors[stage] +
    '</strong><small>RX　' +
    rows.length +
    '</small></div>' +
    '<p class="directive">' +
    objectives[stage][2] +
    '　× ' +
    objectives[stage][1] +
    '</p>' +
    report(store, stage) +
    (result || '<p class="waiting">本区暂无通讯<br>战役中收到的通讯会自动保存在本机。</p>') +
    '</section>'
  )
}
