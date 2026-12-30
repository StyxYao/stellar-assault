import { aegisAction, aegisProgress, aegisReady } from './arsenal.js'
// Separate axes and action ownership. Extra fingers never release another pointer's control.
export function thumbMarkup(orbit, charge, label = '炸弹') {
  const labels = orbit ? ['加速', '刹停'] : ['前移', '后撤']
  return (
    '<div class="thumbs">' +
    '<div id="stick" aria-label="方向摇杆"><i></i></div>' +
    '<div class="trimTouch throttle">' +
    [1, -1, ...(charge ? [2] : [])]
      .map((n, j) => '<button data-trim="' + n + '">' + (labels[j] || '蓄力') + '</button>')
      .join('') +
    '</div>' +
    '<div id="wheel">' +
    '<div id="flick" aria-label="滑向' + label + '后松手"><i></i></div>' +
    ['dash', 'bomb', 'roll', 'focus']
      .map(
        (name, i) => '<button data-do="' + name + '">' + ['突进', label, '翻滚', '折时'][i] + '</button>',
      )
      .join('') +
    '</div></div>'
  )
}
// The HUD key, mouse side button and touch pad share a single pointer owner
// per pilot. A second finger cannot release the first, even after a lost capture.
export function chargeDown(e, slot, drag, held, taps) {
  e.preventDefault()
  if (held[slot]) return
  e.target.setPointerCapture(e.pointerId)
  drag[e.pointerId] = { slot, trim: 2 }
  held[slot] = true
  taps[slot ? 'charge2' : 'charge'] = true
}
export function chargeUp(e, drag, held, taps) {
  const d = drag[e.pointerId]
  if (d?.trim !== 2) return false
  delete drag[e.pointerId]
  held[d.slot] = false
  if (e.type !== 'pointerup') {
    delete taps[d.slot ? 'charge2' : 'charge']
    taps[d.slot ? 'cancel2' : 'cancel'] = true
  }
  return true
}
const owners = new Map()
function reset(d) {
  d.el.classList.remove('engaged')
  d.el.style.removeProperty('--dx')
  d.el.style.removeProperty('--dy')
  d.selected?.classList.remove('engaged')
}
export function clearThumbs() {
  for (const d of owners.values()) reset(d)
  owners.clear()
}
export function thumbDown(e, touch, act) {
  const el = e.target.closest('#stick,#flick,#wheel button,.touch button')
  if (!el) return false
  if (el.tagName === 'BUTTON' && e.pointerType === 'mouse') return false
  e.preventDefault()
  if ([...owners.values()].some((d) => d.el === el)) return true
  el.setPointerCapture(e.pointerId)
  const box = el.getBoundingClientRect(),
    d = { el, x: box.x + box.width / 2, y: box.y + box.height / 2, r: box.width * 0.34 }
  owners.set(e.pointerId, d)
  el.classList.add('engaged')
  if (el.dataset.do) act(el.dataset.do)
  else thumbMove(e, touch)
  return true
}
export function thumbMoving() {
  return [...owners.values()].some((d) => d.el.id === 'stick')
}
export function thumbMove(e, touch) {
  const d = owners.get(e.pointerId)
  if (!d) return false
  if (d.el.dataset.do) return true
  const x = e.clientX - d.x,
    y = e.clientY - d.y,
    dist = Math.hypot(x, y),
    a = x / Math.max(0.001, dist),
    b = y / Math.max(0.001, dist)
  const z = Math.min(1, dist / d.r),
    k = Math.min(1, Math.max(0, (z - 0.135) / 0.865))
  d.el.style.setProperty('--dx', a * z * d.r + 'px')
  d.el.style.setProperty('--dy', b * z * d.r + 'px')
  if (d.el.id === 'stick') touch[0] = { x: a * k, y: -b * k }
  else {
    const key = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'bomb' : 'focus') : y > 0 ? 'roll' : 'dash'
    d.selected?.classList.remove('engaged')
    d.selected =
      dist > Math.max(14, d.r * 1.15) ? d.el.parentNode.querySelector('[data-do=' + key + ']') : null
    d.selected?.classList.add('engaged')
  }
  return true
}
export function thumbUp(e, touch, act) {
  const d = owners.get(e.pointerId)
  if (!d) return false
  if (d.el.id === 'flick' && e.type === 'pointerup') thumbMove(e, touch)
  owners.delete(e.pointerId)
  if (d.el.id === 'stick') delete touch[0]
  reset(d)
  if (d.selected && e.type === 'pointerup') act(d.selected.dataset.do)
  return true
}
export function thumbClick(e, button) {
  return (
    button?.matches('#wheel button,.touch button') &&
    e.detail > 0 &&
    (e.pointerType === 'touch' || e.pointerType === 'pen' || e.sourceCapabilities?.firesTouchEvents)
  )
}
function notify(text) {
  let el = document.getElementById('rotateNote')
  if (!el) {
    el = document.createElement('div')
    el.id = 'rotateNote'
    document.body.append(el)
  }
  el.textContent = text
  clearTimeout(el.timer)
  el.timer = setTimeout(() => el.remove(), 3400)
}
export async function landscape() {
  if (document.fullscreenElement) {
    try {
      screen.orientation?.unlock?.()
    } catch {}
    try {
      await document.exitFullscreen()
    } catch {}
    return
  }
  if (document.fullscreenEnabled) {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    } catch {}
  }
  try {
    if (!screen.orientation?.lock) throw Error()
    await screen.orientation.lock('landscape')
  } catch {
    if (innerHeight > innerWidth) notify('请关闭设备的方向锁定，再将手机横放。竖屏也可继续玩。')
  }
}
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement)
    try {
      screen.orientation?.unlock?.()
    } catch {}
  document
    .querySelectorAll('[data-do=landscape]')
    .forEach((el) => (el.textContent = document.fullscreenElement ? '退出全屏' : '横屏'))
})

const bombLabel = p => p.type === 1 ? (p.force === 'broken' ? '修盾' : '净空') : p.type === 0 ? '炸弹' : '相位'
// Only change the DOM when the displayed tenth or percentage crosses a boundary.
export function wheelFeedback(ui,game,p) {
  const wheel=ui.querySelector('#wheel')
  if(!p||game.orbit)return
  const meter=(el,progress,detail,caption)=>{
    if(!el)return
    const fill=Math.round(Math.max(0,Math.min(1,progress))*100)+'%'
    if(el.style.getPropertyValue('--ready')!==fill)el.style.setProperty('--ready',fill)
    if(el.dataset.meter!==detail)el.dataset.meter=detail
    if(caption&&el.textContent!==caption)el.textContent=caption
  }
  for(const charge of ui.querySelectorAll('[data-trim="2"]')){
    const pilot=charge.dataset.p2?game.team[1]:p
    charge.hidden=!pilot || pilot.type!==1 || pilot.hp<=0
    if (charge.hidden) continue
    const cooling = pilot.aegisCool > 0 && !pilot.odT
    const phase = pilot.odT > 0 ? 'auto' : pilot.charging && aegisReady(pilot) ? 'ready' :
      pilot.chargeQueued ? 'queued' : cooling ? 'cool' : 'idle'
    if (charge.dataset.phase !== phase) charge.dataset.phase = phase
    const detail = cooling ? Math.max(pilot.aegisCool,.1).toFixed(1)+'s' : pilot.charging ? Math.floor(pilot.charge*100)+'%' : ''
    meter(charge, aegisProgress(pilot), detail, aegisAction(pilot))
  }
  if (!wheel) {
    for (const button of ui.querySelectorAll('.touch [data-do=bomb],.touch [data-do=p2bomb]')) {
      const pilot = button.dataset.do === 'p2bomb' ? game.team[1] : p
      if (!pilot) continue
      const action = bombLabel(pilot)
      if (button.textContent !== action) button.textContent = action
    }
    return
  }
  const btn=k=>wheel.querySelector('[data-do='+k+']')
  const cooldown=(key,time,total)=>meter(btn(key),1-time/total,time>0?Math.max(time,.1).toFixed(1)+'s':'')
  cooldown('dash',p.reheat,4.5)
  cooldown('roll',p.cool,1.65)
  meter(btn('focus'),game.focus/100,game.slow?game.slow.toFixed(1)+'s':game.focus<100?Math.floor(game.focus)+'%':'')
  const action = bombLabel(p)
  const stock=p.cloak>0?p.cloak.toFixed(1)+'s':'×'+p.bombs
  meter(btn('bomb'),p.bombs>0?1:0,stock,action)
}
