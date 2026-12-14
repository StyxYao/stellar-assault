import fs from 'node:fs'
// Analytic orbital light rig in equirectangular Radiance RGBE.  Four literal packets per channel.
const W = 512,
  H = 256,
  chunks = [Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 256 +X 512\n')]
for (let y = 0; y < H; y++) {
  const out = Buffer.alloc(W * 4)
  for (let x = 0; x < W; x++) {
    const U = x / W,
      V = y / H,
      lat = Math.cos(V * Math.PI)
    const c = [0.034, 0.061, 0.118].map((n) => n * (1 + 0.77 * lat))
    function add(rgb, g) {
      for (let i = 0; i < 3; i++) c[i] += rgb[i] * g
    }
    add([0.72, 1, 1.55], Math.exp(-Math.abs(lat + 0.12) * 8) * 0.57)
    for (const [u, v, a, b, L, col] of [
      [0.27, 0.29, 0.064, 0.047, 10, [1, 0.84, 0.65]],
      [0.84, 0.432, 0.13, 0.012, 9, [0.26, 0.62, 1]],
      [0.484, 0.32, 0.014, 0.22, 4, [0.56, 0.74, 1]],
      [0.61, 0.64, 0.075, 0.019, 3.6, [1, 0.32, 0.11]],
      [0.206, 0.258, 0.005, 0.01, 84, [1, 0.92, 0.78]],
    ]) {
      const t = ((U - u) / a) ** 2 + ((V - v) / b) ** 2
      add(col, L * (Math.exp(-t * t) + 0.05 / (1 + t)))
    }
    if (Math.abs(V - 0.52) < 0.008 && x % 21 < 15) add([1.12, 1.3, 1.6], 1)
    const e = 1 + Math.floor(Math.log2(Math.max(...c)))
    for (let k = 0; k < 3; k++) out[k * W + x] = Math.floor(c[k] * 2 ** (8 - e))
    out[3 * W + x] = 128 + e
  }
  chunks.push(Buffer.from([2, 2, 2, 0]))
  for (let i = 0; i < out.length; i += 128) chunks.push(Buffer.from([128]), out.subarray(i, i + 128))
}
fs.writeFileSync('art/orbit.hdr', Buffer.concat(chunks))
