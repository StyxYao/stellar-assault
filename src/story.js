export const script = [
  [
    ['塔台  /  陆遥', '零七，接回逃生舱。有人在里面敲了六下。'],
    ['零七', '这个节奏……小时候，姐姐敲门也敲六下。'],
    ['塔台  /  陆遥', '舱内无人。记录时间是明天。'],
  ],
  [
    ['零七', '每扇星门都在重播那六下敲击。'],
    ['未知信号', '别追着我飞。把门打开。'],
    ['零七', '是姐姐的声音。她在门的另一头。'],
  ],
  [
    ['塔台  /  陆遥', '重装舰带走了星门的黑匣子。'],
    ['零七', '里面有我的阵亡记录。五份。'],
    ['塔台  /  陆遥', '五条航线，五次求救。接收人都是你。'],
  ],
  [
    ['缄默号  /  舰长', '我们载着最后一座钟。请护送我们。'],
    ['零七', '这些钟，究竟在倒数什么？'],
    ['缄默号  /  旧录音', '每过一秒，就有一条航线被抹去。'],
  ],
  [
    ['塔台  /  陆遥', '时钟回响在用我们的航迹封死出口。'],
    ['未知信号', '你毁掉钟以后，会看到五个我。'],
    ['零七', '等我敲第六下。我们一起回家。'],
  ],
]

export const endings = [
  '零七，你迟到了一秒。欢迎回家。',
  '逃生舱发来坐标。我们终于找到你了。',
  '缄默号领航，所有船队，跟我回家。',
  '听见了。六下。我们一个也没落下。',
]
export const all = [
  ...script.flat().map((row) => row[1]),
  '零七，返航！你的信号在倒放。',
  '五条航线正在重叠！',
  '带我出去。',
  ...endings,
  '救援信标接通了。门的另一头有人。',
  '缄默号收到。零七，我们为你带路。',
]
export function ending(g) {
  const k = Number(g.route.includes('接回逃生舱')) + 2 * Number(g.route.includes('护送运输舰'))
  return { id: 18 + k, text: endings[k], name: ['迟到一秒', '归航坐标', '领航者', '全员返航'][k] }
}
export function cue(g, i) {
  if (i === 0 && g.stage === 1 && g.rescued) return 22
  if (i === 0 && g.stage === 4 && g.lift) return 23
  return 3 * g.stage + i
}
export function spoken(g, i) {
  if (i >= 3) return interlude(g, i)
  const id = cue(g, i)
  return id < 15 ? script[g.stage][i] : [id === 22 ? '塔台　/　陆遥' : '缄默号　/　舰长', all[id]]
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
    ['零七', '救生灯还亮着。舱壁上的霜是从里面结的。'],
    ['塔台  /  陆遥', '刚才掠过你左翼的战机，也叫零七。'],
  ],
  [
    ['塔台  /  陆遥', '第一扇门的背面有一行字。别关灯。'],
    ['零七', '五盏灯。每盏灯下面都是我的编号。'],
  ],
  [
    ['零七', '黑匣子里有杂音。能把五条录音合在一起吗？'],
    ['未知信号', '听见了吗？我们五个，都在等第六声。'],
  ],
  [
    ['缄默号  /  舰长', '有人先我们一步到了断桥，替我们点亮了引航灯。'],
    ['零七', '我认得这条航迹。上次飞到这里，我没能回来。'],
  ],
  [
    ['零七', '他们每次都在同一秒消失。'],
    ['塔台  /  陆遥', '这一次，给他们留一条编队频道。'],
  ],
]
export function interlude(g, i) {
  if (i === 4 && g.stage === 3 && g.task.failed) return ['零七', '缄默号失联了。它留下的引航灯还亮着。']
  if (i === 3 && g.stage === 0 && g.task.done) return ['零七', '两个舱里的计时器，相差整整一天。']
  return echoes[g.stage][i - 3]
}
