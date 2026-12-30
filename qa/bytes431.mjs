import { bytes431 } from '../src/bytes431.js'
import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const sources = [
  'art/orbit.hdr',
  ...['art', 'art/cues'].flatMap((dir) =>
    readdirSync(dir)
      .filter((f) => /\.(mp3|bin)$/.test(f))
      .map((f) => dir + '/' + f),
  ),
]
const orig = Object.getOwnPropertyDescriptor(Uint8Array, 'fromBase64')
const cases = [
  ...Array.from({ length: 7 }, (_, i) => Buffer.alloc(i, 255)),
  Buffer.from(Array.from({ length: 256 }, (_, i) => i)),
  ...sources.map((f) => readFileSync(f)),
]
try {
  for (const fallback of [false, true]) {
    if (fallback) Object.defineProperty(Uint8Array, 'fromBase64', { value: undefined, configurable: true })
    for (const input of cases) {
      const encoded = input.toString('base64')
      const raw = bytes431(encoded)
      assert.equal(raw.byteOffset, 0)
      assert.equal(raw.buffer.byteLength, input.length)
      assert.ok(Buffer.from(raw.buffer).equals(input))
      structuredClone(raw.buffer, { transfer: [raw.buffer] })
      assert.equal(raw.buffer.byteLength, 0)
      assert.ok(Buffer.from(bytes431(encoded)).equals(input))
    }
    assert.throws(() => bytes431('@@!'))
  }
} finally {
  if (orig) Object.defineProperty(Uint8Array, 'fromBase64', orig)
  else delete Uint8Array.fromBase64
}
console.log('PASS', sources.length, 'assets, all byte values, padding, fallback and detached audio buffers')
