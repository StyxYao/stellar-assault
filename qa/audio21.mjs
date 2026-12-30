import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { connectScore, musicGain, samples } from '../src/score.js'
import { synth } from '../src/audio.js'
import { Flight } from '../src/sim.js'

for (const stage of ['m', 'a', 'b', 'stage4', 'stage5', 'encore1', 'encore2', 'encore3'])
  assert.equal(musicGain(stage, 0), 0)
for (const boss of ['c', 'boss2', 'boss3', 'boss4', 'boss5'])
  assert.equal(musicGain(boss, 0), 0)

const bank = readFileSync('classic/src/legacy/sfx-extra.js', 'utf8')
const clips = JSON.parse(bank.slice(bank.indexOf('{'), bank.lastIndexOf('}') + 1))
const hash = data => createHash('sha256').update(data).digest('hex')
const pickup = hash(Buffer.from(clips.pickup_real, 'base64'))
assert.equal(pickup, '6bffbb8f9647330d5afa8eb1712a47d30d9bf988e93c5ec3d4af6ff836e0821c')
const bytes = key => ['spool44','tear44','latch44'].includes(key)
  ? readFileSync('art/foley44/' + key + '.mp3').toString('base64')
  : ['pickup_real', 'b_charge', 'laser_fire', 'p_missile'].includes(key.slice(6))
  ? clips[key.slice(6)] : readFileSync('classic/assets/audio/' + key + '.mp3').toString('base64')
globalThis.ASSETS = new Proxy({}, {get: (_, key) => 'data:audio/mpeg;base64,' + bytes(key)})

// Trace sample selection and gain nodes without a browser or audio device.
const sources = []
const node = () => ({
  connect(next) { this.next = next; return next },
  threshold: {}, ratio: {}, attack: {}, delayTime: {}, release: {}, gain: {}, pan: {}, playbackRate: {},
  start(time, offset) { sources.push([this.buffer, this.playbackRate.value, offset, this.next.curve ? this.next.next.gain.value : this.next.gain.value]) }
})
const media = node()
const ctx = {
  sampleRate: 12000, destination: node(),
  createGain: node, createWaveShaper: node, createStereoPanner: node,
  createDelay: node, createDynamicsCompressor: node, createBufferSource: node,
  createMediaElementSource: () => media,
  createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
  decodeAudioData: async buffer => hash(Buffer.from(buffer))
}
await samples(ctx)
connectScore(ctx, {src: 'data:audio/mpeg;base64,AA=='}, 'm')
const sum = media.next
assert.equal(sum.gain.value, 0.5)
const curve = sum.next.curve
assert.equal(sum.next.next, ctx.destination)
curve.forEach((v, i) => {
  assert.ok(Math.abs(v) < 0.98)
  const x = (i / (curve.length - 1) * 2 - 1) / sum.gain.value
  if (Math.abs(x) < 0.84) assert.equal(v, x)
})

synth(ctx, 'pickup', {}, 1, 0)
assert.deepEqual(sources.pop(), [pickup, 1.06, 0, 0.48 * 0.42])
for (const minor of [false, true]) {
  synth(ctx, 'ray', {minor}, 1, minor ? 2 : 1)
  synth(ctx, 'ray', {minor}, 1, minor ? 2 : 1)
  assert.deepEqual(sources.pop(), [hash(Buffer.from(clips.laser_fire, 'base64')), 0.95, 0, 0.5 * 0.42])
  assert.equal(sources.length, 0)
}
for (const big of [false, true]) {
  synth(ctx, 'impact', {big}, 1, 3)
  synth(ctx, 'impact', {big, ion: true}, 1, 3.1)
  assert.equal(sources.length, 2)
  assert.deepEqual(sources.pop(), sources.pop())
}
// A fast laser keeps the actor flashing longer than the interval between
// damage ticks. Even so, every new tick must be audible, once per target.
for (let code = 0; code < 9; code++) {
  const times = []
  const g = new Flight({ codes: [code], calm: true }, (k, o) => {
    if (k === 'impact' && o.ion) {
      times.push(g.timer)
      synth(ctx, k, o, 1, 5 + 2 * code + g.timer)
    }
  })
  const p = g.team[0]
  Object.assign(p, { x: 0, y: 0, z: 0, weapon: 2, level: 1 })
  g.actors.push(g.uidFor({ x: 0, y: 0, z: 20, r: 2, hp: 1e6, max: 1e6, t: 0, dummy: true }))
  for (let i = 0; i < 60; i++) {
    g.timer += 1 / 60
    g.laserFire(p, 1 / 60)
  }
  assert.ok(times.length >= 10)
  assert.equal(new Set(times).size, times.length)
  assert.equal(sources.length, times.length)
  sources.length = 0
}
console.log('PASS 9 sustained beams, 8 stage cues, 5 boss cues, mix ceiling, reference pickup and rays, matching ion hits')
