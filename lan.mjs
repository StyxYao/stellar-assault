import { lobby, launch } from './lobby.mjs'
import { fileURLToPath } from 'node:url'
import http from 'node:http'
import os from 'node:os'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { WebSocketServer } from 'ws'
export function serve(local = false) {
  const content = readFileSync(new URL('./release/Stellar-Assault-3D.html', import.meta.url))
  const token = () => randomBytes(16).toString('hex')
  const host = '/' + token() + '/host',
    wing = '/' + token() + '/wing',
    peers = new Map()
  const loopback = (req) => req.socket.remoteAddress === '127.0.0.1'
  function role(req) {
    return req.url === host && loopback(req) ? 'host' : req.url === wing ? 'wing' : null
  }
  const lobbyPath = '/' + token() + '/lobby',
    soloPath = '/' + token() + '/solo'
  let rooms
  const srv = http.createServer((req, res) => {
    const isLobby =
      req.url === lobbyPath && loopback(req) && req.headers.host === '127.0.0.1:' + srv.address().port
    if (req.method !== 'GET' || (!role(req) && !isLobby && req.url !== soloPath)) {
      res.writeHead(404)
      res.end()
      return
    }
    res.writeHead(200, {
      'Content-Type': 'text/html;charset=utf-8',
      'X-Frame-Options': 'DENY',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    })
    res.end(isLobby ? lobby(rooms) : content)
  })
  const wss = new WebSocketServer({ noServer: true, maxPayload: 200000, perMessageDeflate: false })
  srv.on('upgrade', (req, sock, head) => {
    const who = role(req)
    if (!who || peers.has(who) || req.headers.origin !== 'http://' + req.headers.host) return sock.destroy()
    wss.handleUpgrade(req, sock, head, (ws) => {
      peers.set(who, ws)
      ws.on('pong', () => {
        ws.alive = true
      })
      let other = () => peers.get(who === 'host' ? 'wing' : 'host')
      if (other()) {
        ws.send('+')
        other().send('+')
      }
      ws.on('error', () => ws.terminate())
      ws.on('close', () => {
        peers.delete(who)
        other()?.send('-')
      })
      ws.on('message', (data, binary) => {
        if (binary || (who === 'wing' && data.length > 250)) return ws.close(1009)
        let p = other()
        if (p && p.bufferedAmount < 300000) p.send(data, { binary: false })
      })
    })
  })
  const ping = setInterval(() => {
    for (const ws of peers.values()) {
      if (ws.alive === false) {
        ws.terminate()
        continue
      }
      ws.alive = false
      ws.ping()
    }
  }, 5000)
  ping.unref()
  return new Promise((resolve, reject) => {
    srv.once('error', reject)
    srv.listen(0, local ? '127.0.0.1' : '0.0.0.0', () => {
      const url = (ip) => 'http://' + ip + ':' + srv.address().port
      const address = url('127.0.0.1')
      const ips = Object.values(os.networkInterfaces())
        .flat()
        .filter(
          (a) =>
            a.family === 'IPv4' &&
            !a.internal &&
            /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address),
        )
      rooms = {
        lobby: address + lobbyPath,
        solo: (local ? [address] : ips.map((a) => url(a.address))).map((base) => base + soloPath),
        host: address + host,
        wing: address + wing,
        urls: local ? [address + wing] : ips.map((a) => url(a.address) + wing),
        close() {
          for (let p of peers.values()) p.terminate()
          clearInterval(ping)
          wss.close()
          srv.close()
        },
      }
      resolve(rooms)
    })
  })
}
if (process.argv[1] === fileURLToPath(import.meta.url) || import.meta.main) {
  const s = await serve(process.argv.includes('--local'))
  console.log('本地大厅及邀请二维码', s.lobby)
  if (process.argv.includes('--open')) launch(s.lobby)
  console.log('P1 主机在本机打开', s.host)
  console.log('P2 在可信局域网中打开以下临时地址', s.urls.join('\n') || s.wing)
  console.log('只向队友分享 P2 链接。按 Ctrl+C 结束服务。')
}
