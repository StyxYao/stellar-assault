import { launch } from './base.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const { b, p } = await launch()
try {
  let shots = []
  for (const path of [
    process.argv[2] || '../stellar-assault-3d-alpha2/release/Stellar-Assault-3D.html',
    'release/Stellar-Assault-3D.html',
  ]) {
    await p.goto(pathToFileURL(path).href + '#qa')
    await p.evaluate(async () => {
      qa.freeze = true
      qa.store.music = 0
      qa.store.sound = 0
      qa.store.shake = false
      qa.act('start')
      let g = qa.game
      const redraw = () => {
        qa.render({ state: 'play', game: g, code: 0, t: g.time, dt: 1 / 60, settings: qa.store, stage: 0 })
        qa.hud(g, 'play', 1 / 60, g.time)
      }
      await document.querySelector('#sky').decode()
      for (let i = 0; i < 158; i++) {
        g.step(1 / 60, [{ x: i > 111 && i < 131 ? -1 : 0, y: i > 127 && i < 134 ? -1 : 0 }])
        if (i > 114) redraw()
      }
      redraw()
    })
    shots.push(await p.screenshot({ type: 'jpeg', quality: 96, encoding: 'base64' }))
  }
  await p.setViewport({ width: 1920, height: 1080 })
  const font = fs.readFileSync('classic/assets/fonts/orbitron-600.ttf').toString('base64')
  await p.setContent(`<style>@font-face{font-family:Orb;src:url(data:font/ttf;base64,${font})}
 body{margin:0;background:radial-gradient(ellipse at 64% 135%,#16385c,#090f20 60%,#030915);color:#edf5ff;font-family:Arial,'PingFang SC',sans-serif;padding:83px 62px}
 header,footer{display:flex;align-items:center;justify-content:space-between}
 header{font:italic 47px Orb;letter-spacing:-2px}header b{font:23px Orb;color:#79f4ff;letter-spacing:5px}
 main{display:flex;gap:28px;margin:105px 0 95px}h2{font-size:32px;margin:0 0 23px;letter-spacing:3px}
 h2 b{color:#9daec3;margin-right:26px;font:24px Orb}section+section b,footer strong{color:#6cedff}
 img{display:block;width:884px;border-top:3px solid #586882}section+section img{border-color:#63edff}
 footer{font-size:24px;color:#b1bed7;letter-spacing:2px}strong{font-weight:400}</style>
 <header>STELLAR ASSAULT<b>FLIGHT TEST　/　03</b></header>
 <main>${shots.map((s, i) => '<section><h2><b>0' + (i + 1) + '</b>' + (i ? '余晖行动' : '折跃航道') + '</h2><img src="data:image/jpeg;base64,' + s + '"></section>').join('')}</main>
 <footer>晨曦轨道　 /　 同一时刻 · 相同操作<strong>V　切换视角　　 E　突进　　 SHIFT　翻滚</strong></footer>`)
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((i) => i.decode()))
  })
  await p.screenshot({ path: 'release/Stellar-Assault-Alpha2-Compare.jpg', quality: 96 })
} finally {
  await b.close()
}
