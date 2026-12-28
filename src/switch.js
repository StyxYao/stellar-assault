import { guest, hosting } from './link.js'
import { keyName } from './pilot.js'

// Local intent, separate from snapshot state. LAN resends the absolute value
// so that a dropped input frame can never invert the switch.
export const pilotLocks = [false, false]
export const canLock = g => !g.orbit && !g.lesson && !(g.drill >= 0)
export function lockButtons(g, binds) {
  if (!canLock(g)) return ''
  return g.team.map((p, i) => {
    if ((guest && !i) || (hosting && i)) return ''
    const second = i && !guest
    const key = second ? '；' : keyName(binds, 'KeyX')
    return '<button class="ammoLock" id="module' + i + '" data-do="lock' + (second ? '2' : '') +
      '" title="锁定弹种 · ' + key + '" aria-label="P' + (i+1) + ' 锁定弹种" aria-pressed="' +
      pilotLocks[second ? 1 : 0] + '"></button>'
  }).join('')
}
export function toggleLock(g, i, say) {
  if (!canLock(g) || (i && (guest || hosting || !g.team[i]))) return false
  const p = g.team[guest ? 1 : i]
  if (!p || p.hp <= 0) return false
  const on = pilotLocks[i] = !pilotLocks[i]
  if (!guest) p.weaponLock = on
  document.getElementById('module' + p.slot)?.setAttribute('aria-pressed', String(on))
  say((g.team.length > 1 ? 'P' + (p.slot + 1) + '  ·  ' : '') +
    (on ? '已锁定' + ['磁轨弹', '散射', '光束', '追踪'][p.weapon || 0] : '已解锁换弹'), 1.08)
  return true
}

export function positionSwitch(slot, left, center, width, scale) {
  const el = document.getElementById('module' + slot)
  if (!el) return
  const box = [left, center, width, scale].join(',')
  if (el.dataset.box === box) return
  el.dataset.box = box
  el.style.left = left + 'px'
  el.style.width = width + 'px'
  el.style.top = center + 'px'
  el.style.height = Math.max(32, scale * 31) + 'px'
}
