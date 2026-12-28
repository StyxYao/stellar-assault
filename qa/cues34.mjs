import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
const result = await build({
  entryPoints: ['src/contact25.js'],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'cues',
  plugins: [
    {
      name: 'clock-probe',
      setup(b) {
        b.onResolve({ filter: /audio\.js$/ }, () => ({ path: 'probe', namespace: 'test' }))
        b.onLoad({ filter: /.*/, namespace: 'test' }, () => ({
          contents: 'export function synth(ctx,k,o,v,t=ctx.currentTime){probe(k,t)}',
        }))
      },
    },
  ],
})
const rows = []
const context = { document: { hidden: false }, probe: (k, t) => rows.push([k, t]) }
runInNewContext(result.outputFiles[0].text, context)
const sync = context.cues.syncContact25
for (const recorded of [true, false]) {
  rows.length = 0
  const tick = (g, t) =>
    sync(
      { stage: 4, ...g },
      'play',
      { sound: 2, calm: true },
      { currentTime: 400 + t },
      recorded ? 20 + t : undefined,
    )
  for (let i = 0; i < 240; i++) tick({ phase: 'rift', warp: 2.25 + i / 60 }, i / 60)
  for (let i = 0; i < 168; i++) tick({ shift25: 2.8 - i / 60 }, 4 + i / 60)
  assert.deepEqual(
    rows.map((a) => a[0]),
    ['pass', 'roll', 'pulse', 'pulse', 'break', 'hullLock', 'roll'],
  )
  const marks = [0.05, 1.86, 2.93, 4.09, 5.03, 5.28, 6.32]
  rows.forEach(([, time], i) => assert.ok(Math.abs(time - (recorded ? 20 : 400) - marks[i]) < 0.017))
}
console.log('Crystal reveal and phase change cues start on the live and offline audio clocks')
