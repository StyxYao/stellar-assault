const role = location.protocol === 'http:' && location.pathname.match(/^\/[a-f0-9]{32}\/(wing|host)$/)?.[1]
export const guest = role === 'wing',
  hosting = role === 'host'
let sock,
  ready = false,
  last = 0,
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
    sock = new WebSocket('ws://' + location.host + location.pathname)
    sock.onmessage = (e) => {
      if (e.data === '-') {
        ready = false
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
        }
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
export function transmit(stamp, data) {
  if (!ready || sock.readyState !== 1 || sock.bufferedAmount > 180000) return
  if (
    stamp - last < (guest ? 14 : ['play', 'movie'].includes(data.state) ? 31 : 180) &&
    !data.focus &&
    !data.bomb &&
    !data.charge &&
    !data.roll &&
    !data.dash
  )
    return
  last = stamp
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
