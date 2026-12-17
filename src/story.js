// 无名质量 · The station verifies names, the survivors count bodies.
const tower = '塔台  /  陆遥',
  pilot = '零七',
  physicist = '沈砚',
  captain = '缄默号  /  舰长'
export const script = [
  [
    [tower, '回收两只绿舱。别接站里的点名。'],
    [pilot, '点到谁，谁的座位就空了。'],
    [tower, '最后点到的是沈砚。物理组的。'],
  ],
  [
    [tower, '指纹没收齐。先穿金色星门。'],
    [physicist, '我叫沈砚。我就坐在那张空椅子上。'],
    [pilot, '她说暖和了。你们听见没有？'],
  ],
  [
    [tower, '截住带菱标的重装舰。它们在传名单。'],
    [pilot, '同一个呼号，怎么签了五次死亡证明？'],
    [tower, '五条时间线。点名系统把它们并了。'],
  ],
  [
    [captain, '缄默号请求掩护。紫标追兵要抢底册。'],
    [pilot, '指纹能复原肉身。名字得靠底册。'],
    [tower, '光翼在扫描。把所有屏幕扣过去。'],
  ],
  [
    [tower, '底册没送到。我们得靠记忆认人。'],
    [physicist, '时钟回响一停，它就会念你的名字。'],
    [pilot, '把我从名册里划掉。现在。'],
  ],
]
export const riftLines = [
  [tower, '划掉了。还有五个零七！'],
  [pilot, '他们都在晶体里面。'],
  [physicist, '还活着。'],
]
export const mergeLines = [
  [pilot, '它把战场卷成了五层！'],
  [physicist, '拆开一层，放出一个你。'],
  [pilot, '我掩护。'],
]
export const endingLines = [
  [physicist, '我听得见你。椅子还是空的。'],
  [tower, '指纹都在。醒来的人，没一个记得自己。'],
  [captain, '名字都在。我得挨个去找他们的手。'],
  [physicist, '零七，我能碰到你了。手怎么这么凉？'],
]
export const endings = endingLines.map((r) => r[1])
export const endingNames = ['空椅', '无名者', '寻人启事', '体温']
export const all = [
  ...script.flat().map((row) => row[1]),
  ...riftLines.map((row) => row[1]),
  ...endings,
  '两舱指纹都在。穿金色星门，追信号。',
  '底册送到了。零七，我们等你下班。',
]
export function ending(g) {
  const k = Number(g.route.includes('接回逃生舱')) + 2 * Number(g.route.includes('护送运输舰'))
  return { id: 18 + k, text: endings[k], name: endingNames[k] }
}
export function cue(g, i) {
  if (i === 0 && g.stage === 1 && g.rescued) return 22
  if (i === 0 && g.stage === 4 && g.lift) return 23
  return 3 * g.stage + i
}
export function spoken(g, i) {
  if (i >= 3) return interlude(g, i)
  const id = cue(g, i)
  return id < 15 ? script[g.stage][i] : [id === 22 ? tower : captain, all[id]]
}
export function radioTick(g, prev, now, rift = false) {
  if (g.lesson || g.orbit || (!rift && (g.opts.mode || g.opts.practice || g.boss))) return
  const times = rift ? [0.13, 2.86, 5.53] : radioTimes(g)
  times.forEach((at, i) => {
    if (prev < at && at <= now)
      g.event('voice', { line: rift ? 15 + i : i >= 3 ? 24 + g.stage * 2 + i - 3 : cue(g, i) })
  })
}

// Extra transmissions fall in the two breathing spaces before the next movement.
export const radioTimes = (g) => [
  5.5,
  g.spawnTime * 0.48,
  g.spawnTime - 8,
  g.spawnTime * 0.31,
  g.spawnTime * 0.647,
]
const echoes = [
  [
    [pilot, '绿舱里有指纹。取张胶片给我。'],
    [tower, '重测了。推力相同，空舱加速偏慢。'],
  ],
  [
    [tower, '拿假名试过了。门没反应。'],
    [pilot, '她说冷。把舱里的暖气打开。'],
  ],
  [
    [pilot, '黑匣子里有五个零七。听这段。'],
    [physicist, '听吸气的地方。每个人都不一样。'],
  ],
  [
    [tower, '星门改得了数据库，改不了纸。'],
    [pilot, '我爸那栏签得歪。他是个左撇子。'],
  ],
  [
    [pilot, '我爸叫我吃饭，从来不喊名字。'],
    [tower, '划掉你，连抚恤金都没人能领。'],
  ],
]
export function interlude(g, i) {
  if (i === 4 && g.stage === 3 && g.task.failed) return [pilot, '底册烧了。我还记得我爸的签名。']
  if (i === 3 && g.stage === 0 && g.task.done) return [pilot, '两张胶片都洗出来了。全是指纹。']
  return echoes[g.stage][i - 3]
}
const salvage = [
  [pilot, '晶格散了。里面有一把空椅子。'],
  [tower, '炮塔停转了。它一直在替人答到。'],
  [physicist, '看残骸。那是你第一架飞机的编号。'],
  [pilot, '炸弹里装着纸灰。它知道了。'],
  [tower, '第一对解体。名单还在复制。'],
  [physicist, '第二对熄火。有人在念你的姓。'],
  [pilot, '最后一面镜子碎了。里面没人。'],
]
export function miniLine(stage, group = 0) {
  return salvage[stage + (stage === 4 ? group : 0)]
}
export const failedBridge = ['焚书', '陆遥', '缄默号失联。底册烧了。', '零七', '我替他们记。先记第一页。']
export const reels = [
  ['失踪', '陆遥', '轨道站刚做完晨点。', '零七', '那一千二百个人呢？'],
  ['惯性', '陆遥', '空舱多了六十八公斤。', '零七', '又来了。有人敲力传感器。'],
  ['盲测', '零七', '把舱号念给星门听。', '陆遥', '没用。它只认实名。'],
  ['热源', '沈砚', '你开暖气的时候，我哭了。', '零七', '沈博士，帮我找其他人。'],
  ['埋藏层', '陆遥', '地幔里埋着一座档案馆。', '零七', '谁在往外运东西？'],
  ['死亡证明', '零七', '他们死前都做了什么？', '陆遥', '广播点名。他们答了到。'],
  ['底册', '舰长', '一千二百人，亲笔签名。', '零七', '这本册子，千万别联网。'],
  ['原件', '舰长', '底册保住了。最后一页是你。', '零七', '借支笔。我要改一处。'],
  ['除名', '陆遥', '要救他们，得毁掉总索引。', '零七', '用我的呼号把它引出来。'],
  ['无名质量', '零七', '关掉点名。谁在我身边？', '沈砚', endings[3]],
]
