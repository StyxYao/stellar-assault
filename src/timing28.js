// The exercise controls the launch schedule, never the success decision.
// Successful rolls are recorded by the normal updatePilot path.
export const warningLead = .5
export const rollGate = .26
export const trials = [
  ['重型能量弹', -1, 1.91],
  ['轨道残骸', 0, 1.72],
  ['高速弹', -1, 1.24],
  ['晶簇放电', 1, 1.87],
  ['熔岩陨石', 2, 1.33],
  ['延时炸弹', 6, 1.62],
  ['高速弹', -1, 1.08],
  ['航迹回响', 4, 1.47],
]
export function beginTiming(g, last = null) {
  // Keep a single completed attempt for a direct retry. Never touch campaign saves.
  g.lesson.prior = last?.length === trials.length ? last : null
  Object.assign(g.lesson, { step: 2, round: -1, age: 0, next: 0.65, timing: true, samples: [] })
}
export function timingTick(g, input, dt, firstContact) {
  const l = g.lesson,
    p = g.team[0]
  l.age += dt
  const down = !!input?.roll
  const tap = down && !l.held
  l.held = down
  if (l.age >= l.next) {
    if (++l.round === trials.length) {
      g.phase = 'trained'
      g.event('trained')
      return {}
    }
    const [, kind, delay] = trials[l.round]
    l.contact = l.age + delay
    l.next = l.contact + 1.04
    l.result = null
    p.guard33 = false
    p.cool = p.roll = p.perfect = p.riposte = p.odT = p.od = 0
    g.shots = []
    g.beams = []
    if (kind < 0) {
      g.shoot({ x: 0, y: 0, z: 32 }, 0, 0, 32 / delay, 1)
      // Keep the drill cadence. Score at hull entry, just like a live dodge.
      if (firstContact) {
        const eta = firstContact(g.shots[0], p, 0, delay)
        if (Number.isFinite(eta)) l.contact = l.age + eta
      }
    }
    else
      g.beams.push(
        g.uidFor({
          type: kind,
          x: 0,
          y: 0,
          t: delay,
          total: delay,
          life: 0.16,
          r: 1.04,
          angle: kind === 1 ? 0.32 : 1,
          origin: [5, 2, 38],
        }),
      )
  }
  // No movement or alternate defensive skills. Only a fresh press counts.
  p.fire = 5
  if (l.round < 0 || l.result) return {}
  if (tap && l.age < l.contact + 0.32) return { roll: true }
  if (l.age >= l.contact + 0.32) sample(l, 'miss')
  return {}
}
function sample(l, state) {
  l.result = { state, ms: Math.round(1000 * (l.contact - l.age)) }
  l.samples.push(l.result)
}
export function timingRoll(l, perfect) {
  sample(l, perfect ? 'perfect' : l.age < l.contact ? 'early' : 'late')
}
export function timingCaption(l, key) {
  const current = trials[l.round]
  if (!current) return ['蓝光校准', '白光亮起准备，蓝弧合拢按' + key]
  const row = l.result
  let text = '叮声响起准备，蓝弧合拢时按' + key
  if (row) {
    if (row.state === 'miss') text = '未翻滚　·　看机翼两侧的蓝光'
    if (row.state === 'perfect') text = '完美规避　·　提前 ' + Math.max(0, row.ms) + ' 毫秒'
    if (row.state === 'early') text = '偏早　·　等两侧蓝弧合拢再按'
    if (row.state === 'late') text = '偏晚　·　下次看到蓝光就按'
  }
  return [l.round + 1 + ' / ' + trials.length + '　' + current[0], text]
}
export function timingReport(l) {
  const total = (k) => l.samples.filter((r) => r.state === k).length
  const perfect = total('perfect'),
    early = total('early'),
    late = total('late')
  // Distance to the nearer gate edge. A median is robust to a stray key press.
  const edge = Math.round(1000 * rollGate)
  function missBy(state) {
    const errors = l.samples.filter(r => r.state === state)
      .map(r => Math.max(1, state === 'early' ? r.ms - edge : -r.ms))
      .sort((a,b) => a-b)
    const mid = errors.length >> 1
    return Math.round((errors[mid] + errors[(errors.length-1)>>1]) / 2)
  }
  let tip
  if (perfect === trials.length) tip = '八次都抓住了窗口。进实战试试翻滚后的反击。'
  else if (total('miss') > Math.max(early,late)) tip = '松开按键，每次蓝光出现时单独按一次。'
  else if (early === late) tip = '时早时晚。听见叮声先准备，等蓝弧合拢再按。'
  else if (early > late) tip = '提前约 ' + missBy('early') + ' 毫秒。等蓝弧合拢再按。'
  else tip = '迟了约 ' + missBy('late') + ' 毫秒。蓝弧合拢就按。'
  const pos = ms => Math.max(1, Math.min(99, (600 - ms) / 9))
  const scale = '--cue:' + pos(warningLead * 1000) + '%;--gate:' + pos(edge) + '%'
  const chart = l.samples.map(({ state, ms }, i) => {
    const status = { perfect: '完美', early: '偏早', late: '偏晚', miss: '未按' }[state]
    // Left of the zero mark means the input preceded predicted contact.
    const value = state === 'miss' ? '—' : (ms > 0 ? '−' : ms < 0 ? '+' : '') + Math.abs(ms)
    const at = pos(ms)
    const prev = l.prior?.[i]
    const ghost = !prev || prev.state==='miss' ? '' : '<u style="left:' + pos(prev.ms) + '%"></u>' 
    return '<li class="' + state + '"><span>0' + (i+1) + '　' + trials[i][0] +
      '</span><b>' + status + '</b><i>' + value + '</i><div>' + ghost +
      (state === 'miss' ? '' : '<em style="left:' + at + '%"></em>') + '</div></li>'
  }).join('')
  return (
    '<div class="result31"><strong>完美规避　' +
    perfect +
    ' / ' +
    trials.length +
    '</strong><span>偏早 ' +
    early +
    '　·　偏晚 ' +
    late +
    '　·　未按 ' +
    total('miss') +
    '</span></div><ol class="trace31" style="' + scale + '">' + chart +
    '</ol><div class="legend31">毫秒　✦ 预警　青带 可闪避　白线 命中'+(l.prior?'　○ 上轮':'')+'</div><p>' +
    tip +
    '</p>'
  )
}
