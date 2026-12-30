// One countdown per pulse. Name each pilot using the same checks as the reward.
export function gateStatus(team, slot, points, current) {
  return team
    .filter((p) => p.hp > 0 && (slot == null || slot === p.slot))
    .map((p) => {
      const taken = current?.taken37?.[p.slot]
      const inside =
        p.z < 1.5 && points.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1.12)
      return (
        (team.length > 1 ? 'P' + (p.slot + 1) + ' ' : '') +
        (taken ? (taken < 0 ? '已超频' : '已护体') : p.z >= 1.5 ? '退回零纵深' : inside ? '已入环' : '进入光环')
      )
    })
    .join('   /   ')
}

export function ribbon(c, x, y, width, text, time, amount, ink, s) {
  const unit = Math.max(0.77, s),
    r = 11 * unit
  const side = Math.min(width / 2, (text.length * 7 + 45) * unit)
  const right = x + side,
    left = x - side,
    stamp = 42 * unit
  c.save()
  c.shadowBlur = 0
  c.fillStyle = '#031023eb'
  c.beginPath()
  c.moveTo(left, y + r)
  c.lineTo(left + 7 * unit, y - r)
  c.lineTo(right, y - r)
  c.lineTo(right - 7 * unit, y + r)
  c.closePath()
  c.fill()
  c.fillStyle = ink
  c.fillRect(
    left + 2 * unit,
    y + r,
    (side * 2 - 9 * unit) * Math.max(0, Math.min(1, amount)),
    2 * unit,
  )
  c.fillRect(right - stamp, y - r * 0.6, 1, 1.2 * r)
  c.font = 'bold ' + 14 * unit + 'px Raj, "PingFang SC", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(
    Math.max(0, time).toFixed(1) + 's',
    right - stamp / 2 - 2 * unit,
    y,
    stamp - 9 * unit,
  )
  c.fillStyle = '#fff'
  c.fillText(
    text,
    x - stamp / 2 + 2 * unit,
    y,
    Math.max(1, side * 2 - 18 * unit - stamp),
  )
  c.restore()
}
