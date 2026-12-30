// Inject a read-only probe in a separate development page, never the release.
import { launch } from './base.mjs'
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { at41 } from '../src/witness41.js'
import assert from 'node:assert/strict'
const name = process.argv[2] || 'trial'
const probe = `
  if(shot43 && window.qa?.probe431) {
    const hits=[], ray=new T.Raycaster()
    const sample=shot43.position.clone().project(camera)
    const objects=[]
    for(const root of [field,rocks,play,runway.panels431]){
      root.traverseVisible(o=>{
        if(!o.isMesh || !camera.layers.test(o.layers) || o.material?.transparent)return
        if(o.isInstancedMesh)o.computeBoundingSphere()
        objects.push(o)
      })
    }
    for(const [x,y] of [[0,0],[.12,0],[-.12,0],[0,.1],[0,-.1]]){
      ray.setFromCamera({x:sample.x+x/camera.aspect,y:sample.y+y},camera)
      ray.far=shot43.position.distanceTo(camera.position)-2
      const hit=ray.intersectObjects(objects,false)[0]
      if(hit){
        let obj=hit.object
        while(obj.parent && ![field,play,world].includes(obj.parent))obj=obj.parent
        const id=obj.parent===field?'field'+field.children.indexOf(obj):obj.parent===play?'play'+obj.name:'world'+obj.name
        hits.push([x,y,id,hit.instanceId,+hit.distance.toFixed(1),...hit.point.toArray().map(n=>+n.toFixed(1))])
      }
    }
    qa.sight431={hits,center:[sample.x,sample.y].map(n=>+n.toFixed(3))}
  }
`
const packed = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  plugins: [
    {
      name: 'sight',
      setup(b) {
        b.onLoad({ filter: /[/]world\.js$/ }, ({ path }) => {
          const src = readFileSync(path, 'utf8')
          const tag = "  if (menu && state==='menu' && !document.hidden"
          assert.ok(src.includes(tag))
          return { contents: src.replace(tag, probe + tag) }
        })
      },
    },
  ],
})
const html = readFileSync('build/site/index.html', 'utf8')
const i = html.indexOf(';\n', html.indexOf('const ASSETS=')),
  end = html.indexOf('</script>', i)
assert(i > 1000000 && end > i)
const output = 'build/sight431.html'
writeFileSync(
  output,
  html.slice(0, i + 2).replace('<head>', '<head><base href="./site/">') +
    packed.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') +
    html.slice(end),
)
const { b, p } = await launch(),
  records = [],
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.goto(pathToFileURL(output).href + '#qa')
  await p.waitForFunction(() => window.qa?.state === 'menu')
  await p.evaluate(() => {
    qa.freeze = true
    Object.assign(qa.store, { music: 0, sound: 0, cinema: false, shake: false })
    qa.act('mode0')
    qa.act('timing28')
  })
  for (const [width, height] of [
    [768, 432],
    [390, 844],
  ]) {
    await p.setViewport({ width, height })
    for (const stage of [0, 1, 2, 3, 4]) {
      const samples = await p.evaluate(
        (stage, at) => {
          const g = Object.assign(
            qa.game,
            new qa.game.constructor({ stage, codes: [0], cinema: true }, () => {}),
          )
          g.nextWave = 999
          if (stage === 4) g.miniRun.cleared = g.miniRun.schedule.length
          while (g.timer < at - 0.0001 && !g.witness41) {
            g.team[0].grace = 4
            g.step(1 / 60, [{}])
            if (g.time > at + 10 || g.phase !== 'run') throw Error('failed to reach witness ' + g.time)
          }
          if (!g.witness41) g.step(1 / 60, [{}])
          if (!g.witness41) throw Error('no witness')
          const distance = g.travel,
            out = []
          const render = () =>
            qa.render({ game: g, state: 'play', stage, code: 0, t: g.timer, dt: 0.067, settings: qa.store })
          for (const view of [0, 1, 2, 3])
            for (const x of [-7, 7]) {
              Object.assign(qa.store, { view, quality: 2, autoView: false })
              Object.assign(g.team[0], { x, y: x > 0 ? 3.5 : -3.5, vx: 0, z: 2 })
              qa.probe431 = false
              g.witness41 = 9.6
              for (let n = 0; n < 12; n++) render()
              qa.probe431 = true
              for (const offset of stage === 4
                ? [0, 13, 39, 78, 117, 210, 249, 327, 420, 459, 537]
                : [0, 13, 39, 78, 117])
                for (const age of [2.6, 3.17, 4.9, 6.42]) {
                  g.travel = distance + offset
                  g.witness41 = 9.6 - age
                  render()
                  out.push({ view, x, age, distance, offset, ...qa.sight431 })
                }
            }
          return out
        },
        stage,
        at41[stage],
      )
      const blocks = samples.filter((s) => s.hits.length),
        center = blocks.filter((s) => s.hits.some((h) => h[0] === 0 && h[1] === 0))
      console.log(width, stage, samples.length, 'blocks', blocks.length, 'center', center.length, 'types', [
        ...new Set(blocks.flatMap((s) => s.hits.map((h) => h[2]))),
      ])
      records.push({ width, height, stage, samples })
      writeFileSync('build/sight431-' + name + '.json', JSON.stringify(records))
      assert.deepEqual(errors, [])
    }
  }
  if (process.argv.includes('--strict')) {
    assert.equal(records.length, 10)
    for (const r of records) {
      assert.equal(r.samples.length, r.stage === 4 ? 352 : 160)
      assert.equal(r.samples.filter((s) => s.hits.length).length, 0, [r.width, r.stage].join('/'))
    }
  }
} finally {
  await b.close()
}
