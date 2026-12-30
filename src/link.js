const role = location.protocol === 'http:' && location.pathname.match(/^\/[a-f0-9]{32}\/(wing|host)$/)?.[1]
export const guest = role === 'wing',
  hosting = role === 'host'
let sock,
  ready = false,
  last = 0,
  lastCharge = false,
  objects = new Map(),
  report
export function connect(onData, onDisconnect) {
  if (!role) return
  report = document.createElement('div')
  report.className = 'network'
  document.body.append(report)
  const wait = () => {
    report.textContent = guest ? 'P2　等待主机出击　·　WASD / 空格 / Shift' : 'LAN　等待僚机'
  }
  function open() {
    wait()
    objects.clear()
    sock = new WebSocket('ws://' + location.host + location.pathname)
    sock.onmessage = (e) => {
      if (e.data === '-') {
        ready = false
        objects.clear()
        wait()
        onDisconnect()
        return
      }
      if (e.data === '+') {
        ready = true
        report.textContent = guest ? 'P2　已连接　·　等待主机出击' : 'LAN　僚机已连接'
        return
      }
      let d
      try {
        d = JSON.parse(e.data)
      } catch {
        return
      }
      if (!d || typeof d !== 'object') return
      if (hosting) {
        const number = (x) => (Number.isFinite(x) ? x : undefined)
        onData({
          x: number(d.x) || 0,
          y: number(d.y) || 0,
          trim: number(d.trim) || 0,
          tx: number(d.tx),
          ty: number(d.ty),
          focus: d.focus === true,
          dash: d.dash === true,
          roll: d.roll === true,
          bomb: d.bomb === true,
          charge: d.charge === true,
          chargeEdge: d.chargeEdge === true,
          chargeCancel: d.chargeCancel === true,
          weaponLock: typeof d.weaponLock === 'boolean' ? d.weaponLock : undefined,
        })
      } else {
        report.textContent =
          d.state === 'movie'
            ? d.cut?.paused
              ? 'P2　放映暂停'
              : 'P2　LAN'
            : d.state === 'play'
              ? 'P2　LAN'
              : 'P2　' +
                ({ menu: '等待主机出击', clear: '等待主机选择改装', won: '战役完成', lost: '等待主机重试' }[
                  d.state
                ] || '主机暂停中')
        if (d.game) {
          const next = new Map()
          for (let l of ['actors', 'shots', 'beams', 'drops'])
            d.game[l] = d.game[l].map((a) => {
              let k = l + a.id + ':' + a.kind + ':' + !!a.hostile,
                m = Object.assign(objects.get(k) || {}, a)
              next.set(k, m)
              return m
            })
          objects = next
        } else objects.clear()
        onData(d)
      }
    }
    sock.onclose = () => {
      ready = false
      wait()
      onDisconnect()
      setTimeout(open, 2000)
    }
  }
  open()
}
// An input can arrive and end between two host simulation ticks. Preserve one
// edge per action, but an interrupted pointer must never become a tap.
export function mergeWing(previous, d) {
  return {
    ...d,
    focus: d.focus || previous.focus,
    dash: d.dash || previous.dash,
    roll: d.roll || previous.roll,
    bomb: d.bomb || previous.bomb,
    chargeCancel: d.chargeCancel || previous.chargeCancel,
    chargeEdge: !d.chargeCancel && (d.chargeEdge || (d.charge && !previous.charge) || previous.chargeEdge),
  }
}
export function transmit(stamp, data) {
  if (!ready || sock.readyState !== 1 || sock.bufferedAmount > 180000) return
  if (
    stamp - last < (guest ? 14 : ['play', 'movie'].includes(data.state) ? 31 : 180) &&
    !data.focus &&
    !data.bomb &&
    !data.charge &&
    !data.chargeEdge &&
    !data.chargeCancel &&
    !(guest && lastCharge) &&
    !data.roll &&
    !data.dash
  )
    return
  last = stamp
  lastCharge = !!data.charge
  sock.send(
    JSON.stringify(data, function (k, v) {
      // Guests need only the ID for the missile's real lock, never a nested actor.
      if (k === 'target' && this.weapon === 3 && v?.id) return v.id
      return ['anchor', 'rally', 'traces', 'checkpoint', 'target', 'source', 'skin'].includes(k)
        ? undefined
        : typeof v === 'number'
          ? Math.round(v * 1000) / 1000
          : v
    }),
  )
  return true
}
