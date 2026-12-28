import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
const { b, p } = await launch()
try {
  await p.setViewport({ width: 800, height: 450 })
  await p.goto(pathToFileURL('release/Stellar-Assault-3D.html').href + '#qa')
  await p.evaluate(() => { qa.freeze = true; Object.assign(qa.store,{sound:0,music:0,cinema:false,quality:2}); qa.act('mode0'); qa.act('start') })
  console.log(await p.evaluate(() => {
    const g = qa.game, out = []
    for (let st = 0; st < 5; st++) {
      g.begin(st)
      out.push([st, g.spawnTime, g.miniRun?.schedule?.map((e) => [e.at, e.types])])
    }
    return JSON.stringify(out)
  }))
} finally { await b.close() }
