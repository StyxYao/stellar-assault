// Generate a provider-independent dubbing brief from live subtitles. No network calls.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {
  spoken,
  radioTimes,
  endings,
  endingNames,
  endingLines,
  riftLines,
  mergeLines,
  miniLine,
  reels,
  failedBridge,
} from '../src/story.js'
const read = (file) => fs.readFileSync(file, 'utf8')
const roles = {
  LU: '陆遥，39岁女，塔台中低音，冷静省气',
  QI: '零七，25岁男，清亮中音，座舱近讲，吸气短',
  SHEN: '沈砚，32岁女，柔亮实音，用科学家的准确和病人的疲惫说话',
  CAP: '舰长，58岁男，低沉微沙，稳健沉着',
}
const out = [],
  round = (x) => Number(x.toFixed(3))
function add(id, scene, clock, start, end, delay, duration, by, text, note, condition = '', event = null) {
  const key = by.includes('零七')
    ? 'QI'
    : by.includes('陆遥')
      ? 'LU'
      : by.includes('舰长') || by.includes('缄默')
        ? 'CAP'
        : 'SHEN'
  const max = round(end - start - delay - 0.06)
  assert.ok(text && duration <= max && duration > 0, id)
  out.push({
    id,
    scene,
    clock,
    start_s: round(start),
    end_s: round(end),
    onset_s: round(start + delay),
    target_s: duration,
    max_s: max,
    speaker: by.trim(),
    voice_key: key,
    text,
    direction: note,
    condition,
    event_line: event,
    filename: 'zh-CN/' + id + '.mp3',
    instructions:
      '普通话电影对白，干声。' + roles[key] + '。' + note + ' 目标约' + duration + '秒，保留自然内停。',
  })
}
const takes = (s) =>
  s
    .trim()
    .split('\n')
    .map((row) => row.trim().split('|'))
const film = takes(`
晨点两字平收，藏住没说完的半句|停在那，人数一气报出，轻问
六十八逐字确认，最后一击前收音|先屏息，再低声辨认敲击位置
做实验般快速发令|先等读数，实名两字发凉
贴近话筒，哭了带微笑，不带哭腔|第一次叫博士时放轻，转回任务
像怕唤醒地下的东西，压低声线|警觉上扬，句尾截短
死前迟疑半拍，压住气息|两句之间停三百毫秒，答到落轻
读完总人数才敢吐气，亲笔加重|册子后短顿，千万沉下去
先松口气，最后一页读慢|像借一件日用品，别显露决心
抓紧前半，毁掉咬实|我的加重，像递出钥匙
错开敲击，指令后静半拍，问句很轻
底册二字失去力量，像没看见结尾|记字发涩，第一页压住哭腔`)
const len = (text, rate = 4.6, max = 3.52) =>
  round(Math.min(max, text.replace(/[。？！，、]/g, '').length / rate + 0.27))
for (const [n, notes] of film.entries()) {
  const i = n === 10 ? 7 : n,
    [name, a, x, b, y] = n === 10 ? failedBridge : reels[i]
  notes.forEach((note, j) => {
    const t = j ? 8 : 4,
      line = j ? y : x
    add(
      'C' + String(i).padStart(2, '0') + (n === 10 ? 'F' : '') + (j ? 'B' : 'A'),
      name,
      'cut.t',
      t,
      t + 4,
      0.18,
      len(line),
      j ? b : a,
      line,
      note + '。',
      'cut.i=' + i + (i === 7 ? ' 且 success=' + (n === 7) : ''),
    )
  })
}
const directions = Object.fromEntries(
  takes(`
0|绿舱报清颜色，别接开始贴近耳机
1|两个谁等长，空了落空
2|沈砚独立，像认出一位同事
3|短促自责，立刻给航向
4|报全名，座位说得很具体，有点不耐烦
5|暖和了带笑，最后追问放大音量
6|头句急，名单读轻一点
7|前半平，五次突然发紧
8|五条时间线分开说，合并处收住
9|求援沉稳，紫标清晰明快
10|肉身后短停，像讲给自己听
11|扫描轻而快，扣字咬紧
12|没送到停一下，记忆带一口长气
13|一停后换气，名字压低
14|划掉拖半拍，现在短硬
22|都在松一口气，追信号加速
23|像等一个晚归的年轻人，下班带笑
24|指纹轻提，胶片是工作口气
24D|胶片两字清楚，后半感到意外
25|重测了单独交代，偏慢有疑心
26|假名咬实，结果平铺
27|第一句贴耳，暖气两个字有急切
28|五个一闪而过，听前留气
29|吸气轻收，每个人认真分辨
30|前半平，纸字坚定
31|歪字一笑，像想起父亲签家长通知
31F|烧了短收，我还记得稍哑
32|饭字自然，最后四字若有所思
33|抚恤金轻带过，没人两个字泄露不舍`),
)
const branches = {
  3: '未接回逃生舱',
  12: '未护送成功',
  22: '已接回逃生舱',
  23: '已护送成功',
  24: 'task.done=false',
  '24D': 'task.done=true',
  31: 'task.failed=false',
  '31F': 'task.failed=true',
}
const stages = ['晨曦轨道', '雷暴星云', '破碎地幔', '天穹圣域', '时间奇点']
for (const [stage, spawnTime] of [461, 458, 458, 454, 425].entries()) {
  for (const i of [0, 3, 1, 4, 2]) {
    const original = i < 3 ? 3 * stage + i : 24 + stage * 2 + i - 3
    const alt = { 3: 22, 12: 23, 24: '24D', 31: '31F' }[original]
    for (const n of alt ? [original, alt] : [original]) {
      const g = {
        stage,
        spawnTime,
        rescued: n === 22,
        lift: n === 23,
        task: { done: n === '24D', failed: n === '31F' },
      }
      const [by, text] = spoken(g, i),
        t = radioTimes(g)[i],
        d = len(text, 4.55, 3.88),
        note = directions[n] + '。'
      add(
        'R' + String(n).padStart(2, '0'),
        stages[stage],
        'game.timer',
        t,
        t + 4.1,
        0.08,
        d,
        by,
        text,
        note,
        'stage=' + stage + ' 槽' + i + ' ' + (branches[n] || '常规'),
        parseInt(n),
      )
    }
  }
}
const notes = [
  '划掉短促，五个拔高。',
  '晶体加重，急促。',
  '活字轻颤。',
  '卷字使力，五层截断。',
  '两半平衡，像报手术步骤。',
  '另一位零七的近讲，干脆。',
]
for (const [i, [by, text]] of [...riftLines, ...mergeLines].entries()) {
  const j = i % 3
  add(
    i < 3 ? 'R' + (15 + i) : 'M0' + j,
    i < 3 ? '时空晶核' : '分形畸体',
    'game.warp',
    [0, 2.8, 5.5][j],
    [2.8, 5.5, 7][j],
    i < 3 ? [0.13, 0.06, 0.03][j] : 0.06,
    len(text, 4.8, j === 2 ? 1.25 : 2.5),
    by,
    text,
    notes[i],
    'merging=' + (i >= 3),
    i < 3 ? 15 + i : null,
  )
}
for (const [i, note] of [
  '空椅子带寒意。',
  '停转后听半拍，替人加重。',
  '先提示看，编号像认出故物。',
  '纸灰后忽然放轻。',
  '计数清楚，仍在警戒。',
  '姓字短收，害怕被听见。',
  '碎了后停一瞬，没人近乎自语。',
].entries()) {
  const stage = Math.min(i, 4),
    group = i - stage,
    [by, text] = miniLine(stage, group)
  add(
    'D' + stage + group,
    stages[stage] + ' · 残骸',
    'miniClear',
    0.65,
    4.75,
    0.09,
    len(text),
    by,
    text,
    note,
    'stage=' + stage + ' group=' + group,
  )
}
for (const [k, [by, text]] of endingLines.entries()) {
  add(
    'E' + (18 + k),
    endingNames[k],
    'cut.t',
    8,
    15,
    0.35,
    len(text, 3.4, 5.4),
    by,
    text,
    [
      '先试音，等回声，空的慢慢散掉。',
      '醒来欣喜，没一个突然发疼。',
      '像把找人当成余生的工作，手字落稳。',
      '呼号叫给眼前的人，停半秒触摸，怎么带点笑和心疼。',
    ][k],
    'cut.i=9 且 ending.id=' + (18 + k) + (k === 3 ? ' 或影院预览' : ''),
    18 + k,
  )
}
assert.equal(out.length, 67)
assert.ok(out.every((row) => row.direction && !row.direction.includes('undefined')))
assert.equal(new Set(out.map((r) => r.id)).size, 67)
assert.equal(reels[9][4], endings[3])
assert.deepEqual(
  [...new Set(out.map((r) => r.event_line).filter((n) => n !== null))].sort((a, b) => a - b),
  Array.from({ length: 34 }, (_, i) => i),
)
const folder = 'voice/'
fs.writeFileSync(folder + 'lines.jsonl', out.map((r) => JSON.stringify(r)).join('\n') + '\n')
const file = folder + '演绎交接.md'
let guide = read(file).split('\n<!-- takes -->')[0].trimEnd() + '\n\n<!-- takes -->\n'
let prev
for (const r of out) {
  if (r.scene !== prev) guide += '\n#### ' + r.scene + '\n'
  prev = r.scene
  guide +=
    '\n**' +
    r.id +
    '　' +
    r.speaker +
    '**　' +
    r.onset_s.toFixed(2) +
    ' s 入　·　演 ' +
    r.target_s.toFixed(2) +
    ' s　·　最长 ' +
    r.max_s.toFixed(2) +
    ' s　·　' +
    r.condition +
    '\n\n> ' +
    r.text +
    '\n\n' +
    r.direction +
    '\n'
}
fs.writeFileSync(file, guide)
console.log(
  'Verified',
  out.length,
  'takes, 34 event codes, four voices',
  Object.fromEntries(Object.keys(roles).map((k) => [k, out.filter((r) => r.voice_key === k).length])),
)
