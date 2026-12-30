import assert from 'node:assert/strict'
import { bake431, install431 } from '../src/bank431.js'
import { preload431 } from '../src/preload431.js'
import { foley } from '../src/foley.js'
import { energyBank33 } from '../src/energy33.js'
import { atmosphereBank } from '../src/tides.js'

const ctx = {
  sampleRate: 48000,
  createBuffer(channels, length, sampleRate) {
    const planes = Array.from({ length: channels }, () => new Float32Array(length))
    return {
      sampleRate,
      planes,
      getChannelData: (n) => planes[n],
      copyToChannel: (p, n) => planes[n].set(p),
    }
  },
}
const original = {}
foley(ctx, original)
energyBank33(ctx, original)
Object.assign(original, atmosphereBank(ctx))
const packed = bake431(48000)
const transfer = packed.clips.flatMap(([, , planes]) => planes.map((p) => p.buffer))
const data = structuredClone(packed, { transfer })
assert(transfer.every((t) => !t.byteLength))
const clips = {}
assert(!install431({ ...ctx, sampleRate: 44100 }, clips, data))
assert(!install431(ctx, clips, undefined))
assert(
  !install431(ctx, clips, {
    ...data,
    clips: [data.clips[0], ['bad', 48000, []]],
  }),
)
assert.equal(Object.keys(clips).length, 0)
assert(install431(ctx, clips, data))
assert.deepEqual(Object.keys(clips), Object.keys(original))
let samples = 0
for (const key of Object.keys(original)) {
  assert.equal(clips[key].sampleRate, original[key].sampleRate)
  assert.deepEqual(clips[key].planes, original[key].planes)
  samples += clips[key].planes.reduce((sum, x) => sum + x.length, 0)
}
const orig = globalThis.Worker
const revoke = URL.revokeObjectURL
let worker,
  closed = 0,
  revoked = 0
try {
  URL.revokeObjectURL = (url) => {
    revoke.call(URL, url)
    revoked++
  }
  globalThis.Worker = class {
    constructor() {
      worker = this
    }
    terminate() {
      closed++
    }
  }
  const take = preload431('')
  worker.onmessage({ data })
  assert.equal(take(), data)
  assert.equal(take(), undefined)
  const early = preload431('')
  assert.equal(early(), undefined)
  assert.equal(worker.onmessage, null)
  const fail = preload431('')
  worker.onerror({ preventDefault() {} })
  assert.equal(fail(), undefined)
  assert.equal(closed, 3)
  globalThis.Worker = undefined
  assert.equal(preload431('')(), undefined)
  assert.equal(revoked, 4)
} finally {
  URL.revokeObjectURL = revoke
  if (orig === undefined) delete globalThis.Worker
  else globalThis.Worker = orig
}
console.log(
  'PASS',
  Object.keys(clips).length,
  'effects,',
  samples,
  'identical PCM samples, rate mismatch, early input, failed and missing worker',
)
