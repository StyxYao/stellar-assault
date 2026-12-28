import { recorder28 } from './signal28.js'
import {goals,after,outcome} from './rescue22.js'
import { exchange, branchKey, spoken, ending, endingNames, endingLines, riftLines, mergeLines, miniLine } from './story.js'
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
for(const id of ['10F','11F','30F']) register(id,3,exchange({stage:3},id==='30F'?3:parseInt(id)%3,id)[0])
for(const [key,entry] of catalog){
  if(entry.channel!=='COM')continue
  const k=parseInt(key), i=k<15?k%3:k<24?0:3+(k-24)%2
  entry.reply=exchange({stage:entry.stage},i,key)[1]
}
riftLines.forEach((row, i) => register(i + 15, 4, row, 'Ω'))
mergeLines.forEach((row, i) => register('M' + i, 4, row, 'Ω'))
endingLines.forEach((row, i) => register(i + 18, 4, row, 'END'))

export function cueKey(g, id) {
  return branchKey(g,id)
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
const values=['+68.00 kg','06.000 s','07 × 5','1200 / 1200','00:00:07']
export function fileEvidence(store, g) {
  if (g.opts.mode || g.opts.practice || g.orbit || g.lesson || !['clear', 'won'].includes(g.phase))
    return false
  const files = values.map((_, i) => readEvidence(store, i))
  files[g.stage] = g.stage === 4 ? ending(g).id - 18 : Number(!!g.task.done)
  store.evidence = files
  return true
}
export function readEvidence(store, stage) {
  const v = Array.isArray(store.evidence) ? store.evidence[stage] : null
  return Number.isInteger(v) && v >= 0 && v <= (stage === 4 ? 3 : 1) ? v : null
}
// Recovered evidence is gated on a completed chapter. Keep it separate
// from the radio log so an unflown mission never reveals its contact.
const findings = [
  ['虚空君王　/　泊位记录','防卫塔收到封站令，把绿舱标成了入侵目标。陆遥逐一核查了敌机机号。十九架巡逻机全在库里，起落架上的铅封一枚都没断。'],
  ['深渊吞噬者　/　维修单','这台机甲原来负责修补门框。断电后，封站令让它焊死出口。每过六秒，焊条复原，焊缝却多了一层。切开最薄的一层，里面还有一条完整的焊缝。'],
  ['星辰巨兽　/　矿区拾振器','重装舰把五架零七的残骸拖进矿井。星环巨兽吞下发信器，被一串低频脉冲引出巢穴。脉冲与它心跳的间隔完全吻合，每次都提前半拍。'],
  ['炽天之翼　/　编队记录','光翼领航机在第一轮撤离时坠毁。它的副本带着护航队执行封站令。把六次航迹叠起来，最小的弯道里还能看见整支编队。沈砚把同一段放大了九次。'],
  ['时钟回响　/　裂口两侧的观测记录','星门故障撕开维度裂口。循环尽头那台来历不明的敌对机器，每六秒折叠一次时间，复制舰队，再向副本下达封站令。击毁它后，零七被拖入异空间，才看清时钟只是时空晶体在我们这一维的投影。每片晶体都嵌着整个畸体。沈砚在最后一页写道，那个高维意识在给自己造身体，还是在缝合裂口？'],
]
function report(store, stage) {
  const result = readEvidence(store, stage)
  if (result === null) return ''
  const value=stage===3&&!result?'LOST':values[stage]
  const body=stage===4?outcome[result]:after(stage,result)
  const detail=stage===4?'　结局「'+endingNames[result]+'」':''
  return (
    '<aside class="casefile"><canvas width="350" height="180" aria-hidden="true" data-result="' +
    result +
    '"></canvas><div><small>最近通关</small><b>' +
    value +
    '</b><p>' +
    body +
    detail +
    '</p></div></aside><p class="directive"><strong>' +
    findings[stage][0] +
    '</strong><br>' +
    findings[stage][1] +
    '</p>'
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
  const rows = entries.filter((e) => e.stage === stage).flatMap(e=>e.reply?[e,{line:e.reply,channel:"COM"}]:[e])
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
    goals[stage][1] + "　" + objectives[stage][2] +
    '　× ' +
    objectives[stage][1] +
    '</p>' +
    report(store, stage) +
    (stage===4?recorder28(readEvidence(store,4)):'') +
    (result || '<p class="waiting">本区暂无通讯<br>战役中收到的通讯会自动保存在本机。</p>') +
    '</section>'
  )
}
