import {continuous43} from './splice43.js'
// Campaign seconds, between the task/radio windows. The simulation owns the
// replicated countdown. Rendering seeks by time alone, even on a late join.
export const at41 = [47, 126, 164, 47, 250]
export const duration41 = 9.6
export const title41 = ['地平线炮阵', '失压的星门', '双星接触', '第七码头', '逆行的航迹']
export const radio41 = [
  [
    ['零七', '等等，地平线炮怎么指着自己人？'],
    ['陆遥', '那艘重舰……龙骨断了！'],
    ['陆遥', '开火指令还没发！表快了六秒？'],
  ],
  [
    ['沈砚', '副门失压！零七，别进门！'],
    ['零七', '炸开了！看断口……两道焊疤？'],
    ['沈砚', '那是我焊的。我只补过一处。'],
  ],
  [
    ['零七', '两颗卫星？矿区图上只有一颗。'],
    ['沈砚', '撞上了！拉高，躲开喷流！'],
    ['零七', '不对，碎石飞回去了！它们在分开！'],
  ],
  [
    ['舰长', '左舷那列船，在打撤离灯语。'],
    ['零七', '它冲上去替咱们挡了！舰桥，回话！'],
    ['舰长', '……没回话。灯别关。再叫一次。'],
  ],
  [
    ['沈砚', '我给一块碎片打了绿标。盯紧它。'],
    ['零七', '绿点还在！它跟着碎片回去了！'],
    ['沈砚', '要是录像，怎么留得住刚打的标记？'],
  ],
]
export function witnessCuts41(stage) {
  return stage === 1 ? [0, 3.46, 6.22, duration41] : [0, 3.1, 6, duration41]
}
export function witnessStart(g, prev) {
  if (
    !g.opts.cinema ||
    g.opts.practice ||
    g.opts.training ||
    g.opts.range ||
    g.opts.mode ||
    g.orbit ||
    g.lesson ||
    g.beyond ||
    g.drill >= 0 ||
    g.boss ||
    g.spawnTime !== 360
  )
    return
  const mark = g.delay431 || at41[g.stage]
  if (prev < mark && g.timer >= mark) {
    // A late duel has right of way. Retry on the next six-second echo,
    // no later than 262 s, with room for the transmission at 268.92 s.
    const run = g.miniRun
    const busy = g.actors.some(a => a.mini && a.hp > 0) || run?.warned?.[run.cleared] ||
      (g.stage === 4 && g.timer - (run?.lastClear?.at ?? -Infinity) < 1.5)
    if (busy) {
      if (g.stage === 4 && mark < at41[4]+12) g.delay431 = mark + 6
      return
    }
    if (g.stage===1) g.detour431=0
    g.clearApproach()
    g.witness41 = duration41
    g.event('spectacle41', { index: g.stage, kind: 'charge', x: -3 })
    return true
  }
}
export function witnessTick(g, dt) {
  const age = duration41 - g.witness41
  if(g.stage===2&&age<5.05&&age+dt>=5.05)g.event('fold43',{kind:'reverse',index:2,x:0})
  for (const [time, kind] of [
    [3.17, 'burst'],
    [5.95, 'fall'],
  ]) {
    if (age < time && age + dt >= time)
      g.event('spectacle41', { index: g.stage, kind, x: kind === 'burst' ? 1 : 4 })
  }
  if (g.witness41 <= dt + 1e-8) g.skipBeat()
  else g.witness41 -= dt
}
export function witnessHud(c, w, h, g, canSkip) {
  const age = duration41 - g.witness41
  const cuts = witnessCuts41(g.stage)
  const id = age < cuts[1] ? 0 : age < cuts[2] ? 1 : 2
  const t = age - cuts[id],
    left = cuts[id+1] - age
  const [speaker, line] = radio41[g.stage][id]
  const fade = Math.min(1, age / 0.38, g.witness41 / 0.45)
  const portrait = w < h
  const band = Math.max(portrait ? 90 : 48, h * (portrait ? 0.13 : 0.122))
  const size = Math.min(w / 20, Math.max(14, h * 0.035), 34)
  c.save()
  c.globalAlpha = continuous43(g.stage) && !g.album ? 0 : 1 - fade
  c.fillStyle = '#030916'
  c.fillRect(0, 0, w, h)
  c.globalAlpha = fade
  c.fillStyle = '#020409'
  c.fillRect(0, 0, w, band * 0.71)
  c.fillRect(0, h - band, w, band)
  c.fillStyle = '#a4d9ef'
  c.textAlign = 'left'
  c.font = '600 ' + Math.max(12, Math.min(w * 0.035, h * 0.032)) + 'px sans-serif'
  const label='0' + (g.stage + 1) + '   /   ' + title41[g.stage]
  c.fillText(label, w * 0.043, g.album && portrait ? band * 0.61 : band * 0.46)
  c.textAlign = 'right'
  if (canSkip) c.fillText('跳过  ›', w - Math.max(72,w*.078), band * 0.46)
  c.globalAlpha = fade * Math.min(1, t / 0.14, left / 0.14)
  c.textAlign = 'center'
  c.font = 'bold ' + size * 0.72 + 'px sans-serif'
  c.fillStyle = '#ffca83'
  c.fillText(speaker, w * 0.5, h - band * 0.67)
  c.fillStyle = '#fff'
  c.font = '600 ' + size + 'px sans-serif'
  c.fillText(line, w * 0.5, h - band * 0.25, w * 0.93)
  c.restore()
}
