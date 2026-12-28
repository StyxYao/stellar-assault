// Development only. Track geometry creation stacks without shipping debug code
// or modifying installed Three.js. Use with: node qa/alloc34.mjs
import fs from 'node:fs'
import { build } from 'esbuild'
const audit = {
  name: 'allocation-audit',
  setup(b) {
    b.onLoad({ filter: /three\.(core|module)\.js$/ }, ({ path }) => {
      let contents = fs.readFileSync(path, 'utf8')
      if (path.endsWith('core.js')) {
        const start = contents.indexOf('class BufferGeometry extends')
        const i = contents.indexOf('super();', start) + 8
        if (i < start) throw Error('BufferGeometry changed')
        contents =
          contents.slice(0, i) +
          ' this.allocation34=new Error().stack.split("\\n").slice(2,8).map(l=>l.trim().split(" (")[0]).join(" "); ' +
          contents.slice(i)
      } else {
        contents = contents
          .replace(
            'info.memory.geometries ++;',
            'info.memory.geometries ++; (globalThis.alloc34??=new Map()).set(geometry.id,geometry.allocation34);',
          )
          .replace(
            'info.memory.geometries --;',
            'info.memory.geometries --; globalThis.alloc34.delete(geometry.id);',
          )
      }
      return { contents }
    })
  },
}
const res = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  format: 'iife',
  plugins: [audit],
})
const page = fs.readFileSync('release/Stellar-Assault-3D.html', 'utf8')
const start = page.indexOf(';\n', page.indexOf('const ASSETS=')) + 2
const end = page.indexOf('</script>', start)
if (start < 2 || end < start) throw Error('Missing bundle')
fs.writeFileSync(
  'build/audit34.html',
  page.slice(0, start) + res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + page.slice(end),
)
process.env.SA_ALLOC = '1'
await import('./cache34.mjs')
