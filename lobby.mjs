import qr from './vendor/qr.cjs'
import { spawn } from 'node:child_process'
function tag(url) {
  const { size, data } = qr.create(url, { errorCorrectionLevel: 'M' }).modules
  let path = ''
  for (let i = 0; i < data.length; i++)
    if (data[i]) path += 'M' + (i % size) + ' ' + Math.floor(i / size) + 'h1v1h-1z'
  return (
    '<svg viewBox="-4 -4 ' +
    (size + 8) +
    ' ' +
    (size + 8) +
    '" shape-rendering="crispEdges"><path d="' +
    path +
    '"/></svg>'
  )
}
export function lobby(rooms) {
  return (
    `<!doctype html><html lang=zh-CN><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>星海强袭 · 本地大厅</title>
 <style>*{box-sizing:border-box}body{background:radial-gradient(ellipse at top right,#143251,#040912 70%);min-height:100vh;color:#eefdff;margin:0;padding:6vh 6vw;font:16px/1.65 system-ui}main{max-width:900px;margin:auto}h1{font-size:clamp(30px,5vw,52px);letter-spacing:.08em;margin:6px 0}b{letter-spacing:.14em;color:#7ee7ff}section{display:flex;gap:18px;flex-wrap:wrap}article{background:#08172e;border:1px solid #4d6a83;flex:1;min-width:268px;padding:22px;text-align:center}svg{width:min(100%,220px);background:#fff;display:block;margin:18px auto}a{color:#90eaff;overflow-wrap:anywhere}a.launch{display:inline-block;text-decoration:none;background:#9bf6ff;color:#061026;padding:12px 28px;font-weight:700}p{color:#c1cddd}h3{color:#ffcc93}</style>
 <main><b>STELLAR ASSAULT　 /　 LOCAL</b><h1>星海强袭　联机大厅</h1>
 <p>电脑和手机连入同一可信 Wi-Fi，选与手机同网段的地址。先邀请僚机，再在这台电脑开启双人主机。独立试玩可供多人分别游玩。</p>
 <a class="launch" href="` +
    rooms.host +
    `" target="_blank" rel="noopener">开启双人主机　P1　↗</a>
 ` +
    rooms.urls
      .map(
        (wing, i) =>
          '<h3>' +
          new URL(wing).hostname +
          '</h3><section>' +
          [wing, rooms.solo[i]]
            .map(
              (url, j) =>
                '<article><b>' +
                (j ? '独立试玩　/　SOLO' : '僚机加入　/　P2') +
                '</b>' +
                tag(url) +
                '<a href="' +
                url +
                '">' +
                url +
                '</a></article>',
            )
            .join('') +
          '</section>',
      )
      .join('') +
    '<p>二维码是临时入场凭证。只分享给队友。每房限一位僚机。若没有显示二维码，请接入本地 Wi-Fi 后重启服务。关闭终端服务后链接失效。</p></main></html>'
  )
}
export function launch(url) {
  const [cmd, args] =
    process.platform === 'darwin'
      ? ['open', [url]]
      : process.platform === 'win32'
        ? ['rundll32.exe', ['url.dll,FileProtocolHandler', url]]
        : ['xdg-open', [url]]
  const child = spawn(cmd, args, { stdio: 'ignore', detached: true })
  child.on('error', () => console.log('请复制本地大厅链接进入浏览器。'))
  child.unref()
}
