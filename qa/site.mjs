import { readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
const dir = process.env.SITE || 'build/site/'
const all = readdirSync(dir)
const server = createServer((req, res) => {
  const f = req.url === '/' ? 'index.html' : req.url.slice(1)
  if (f === 'favicon.ico') {
    res.writeHead(204)
    res.end()
    return
  }
  if (!all.includes(f)) {
    res.writeHead(404)
    res.end()
    return
  }
  if (f.endsWith('mp3') || f.endsWith('mp4')) {
    const buf = readFileSync(dir + f),
      range = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '')
    const first = range ? Number(range[1]) : 0,
      last = range?.[2] ? Math.min(+range[2], buf.length - 1) : buf.length - 1
    res.writeHead(range ? 206 : 200, {
      'Content-Type': f.endsWith('mp4') ? 'video/mp4' : 'audio/mpeg',
      'Accept-Ranges': 'bytes',
      'Content-Length': last - first + 1,
      ...(range ? { 'Content-Range': 'bytes ' + first + '-' + last + '/' + buf.length } : {}),
    })
    res.end(buf.subarray(first, last + 1))
    return
  }
  res.writeHead(200, {
    'Content-Type': f.endsWith('mp3')
      ? 'audio/mpeg'
      : f.endsWith('jpg')
        ? 'image/jpeg'
        : 'text/html;charset=utf-8',
  })
  res.end(readFileSync(dir + f))
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const root = 'http://127.0.0.1:' + server.address().port + '/'
export {root,server}
