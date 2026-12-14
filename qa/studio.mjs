import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const { b, p } = await launch()
try {
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  const out = await p.evaluate(async () => {
    qa.freeze = true
    const rate = 44100,
      c = new OfflineAudioContext(2, rate * 11, rate)
    await qa.samples(c)
    for (const [t, key, obj] of [
      [0, 'impact', {}],
      [1, 'impact', { big: true }],
      [2, 'hurt', { hp: 4 }],
      [3.2, 'hurt', { hp: 2 }],
      [4.5, 'shieldHit', {}],
      [5.5, 'warning', { laserCharge: true }],
      [6.77, 'ray', { minor: false }],
      [8.2, 'detonate', {}],
      [9.4, 'explode', { big: true }],
    ]) {
      qa.synth(c, key, { x: 0, z: 0, id: 2, ...obj }, 2, t)
    }
    const buf = await c.startRendering()
    const pcm = new Int16Array(buf.length * 2)
    for (let ch = 0; ch < 2; ch++) buf.getChannelData(ch).forEach((x, i) => (pcm[i * 2 + ch] = x * 32767))
    const a = new Uint8Array(pcm.buffer),
      list = []
    for (let j = 0; j < a.length; j += 24000)
      list.push(btoa(String.fromCharCode(...a.subarray(j, j + 24000))))
    return list
  })
  fs.writeFileSync('qa/studio.raw', Buffer.concat(out.map((a) => Buffer.from(a, 'base64'))))
} finally {
  await b.close()
}
