import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const { b, p } = await launch()
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  const raw = fs.createWriteStream('build/overture.raw')
  await p.exposeFunction('sendPCM', (data) => raw.write(Buffer.from(data, 'base64')))
  await p.evaluate(async () => {
    qa.freeze = true
    for (let i = 0; i < 10; i++) {
      const rate = 44100,
        ctx = new OfflineAudioContext(2, qa.runtime(i) * rate, rate)
      await qa.prepareCue(ctx, i)
      qa.overture(ctx, i, 0, { sound: 2, music: 2 }, 0)
      const buf = await ctx.startRendering(),
        pcm = new Float32Array(buf.length * 2)
      for (let j = 0; j < 2; j++) {
        const arr = buf.getChannelData(j)
        for (let n = 0; n < buf.length; n++) pcm[n * 2 + j] = arr[n]
      }
      const src = new Uint8Array(pcm.buffer)
      let str = ''
      for (let k = 0; k < src.length; k += 24576)
        str += btoa(String.fromCharCode(...src.subarray(k, k + 24576)))
      await sendPCM(str)
    }
  })
  raw.end()
} finally {
  await b.close()
}
