// Local GPU regression and optional regeneration of the silent 4 s cut.
// node qa/crystal34.mjs [--film] writes only to build/. No game build required.
import { launch } from './base.mjs'
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

mkdirSync('build', { recursive: true })
const film = process.argv.includes('--film')
const asset = (file, mime) => 'data:' + mime + ';base64,' + readFileSync(file).toString('base64')
const assets = {
  4: asset('art/sky4.png', 'image/png'),
  corona29: asset('art/corona29.bin', 'application/octet-stream'),
}
for (let i = 0; i < 6; i++)
  assets['petal' + i] = asset(
    'art/' + (i === 5 ? 'b5_entity' : 'boss_' + (i + 1) + '_phase' + (i === 4 ? 1 : 3)) + '.png',
    'image/png',
  )
const code = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export * as T from 'three'
    export { buildHeart, awaken, centreHeart } from './src/heart.js'
    export { horizon, riftShot } from './src/liminal.js'
    export { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
    export { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
    export { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
    export { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
    `,
  },
  write: false,
  bundle: true,
  globalName: 'R',
})
const { b, p } = await launch(),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
try {
  await p.evaluate((a) => (window.ASSETS = a), assets)
  await p.addScriptTag({ content: code.outputFiles[0].text })
  await p.evaluate(async () => {
    const {
      T,
      buildHeart,
      awaken,
      centreHeart,
      horizon,
      riftShot,
      EffectComposer,
      RenderPass,
      OutputPass,
      UnrealBloomPass,
    } = R
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    const canvas = renderer.domElement,
      gl = renderer.getContext()
    const sky = horizon(new Image()),
      camera = new T.PerspectiveCamera(56, 16 / 9, 0.05, 500),
      scene = new T.Scene()
    const texture = document.createElement('canvas')
    texture.width = texture.height = 128
    const ctx = texture.getContext('2d'),
      fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [r, a] of [
      [0, 1],
      [0.13, 0.88],
      [0.35, 0.25],
      [0.7, 0.05],
      [1, 0],
    ])
      fade.addColorStop(r, 'rgba(255,255,255,' + a + ')')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, 128, 128)
    const glow = new T.CanvasTexture(texture)
    function flare(color) {
      return new T.Sprite(
        new T.SpriteMaterial({ color, map: glow, blending: T.AdditiveBlending, depthWrite: false }),
      )
    }
    const body = () => buildHeart(() => new T.Group(), flare)
    const heart = body(),
      gem = heart.children[7],
      light = flare(0x97bfff)
    const entity = (name) => (name === 'axisMundi' ? heart : light)
    scene.add(sky.mesh, heart, light)
    await new Promise((resolve) => {
      if (sky.mesh.material.uniforms.cosmos.value.image) resolve()
      else T.DefaultLoadingManager.onLoad = resolve
    })
    const boss = { x: 0, y: 0, z: 36, crystal: true, fractal: true, fire: 1.1, guard: 5 }
    const opts = { quality: 2, calm: false }
    const g = { opts, boss, actors: [0,1,2,3,4].map(echo => ({echo, hp:1})), stage: 4, team: [{ hp: 1, x: 0, y: 0 }], merging: false }
    const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b)
    renderer.setSize(1920, 1080)
    const comp = new EffectComposer(renderer)
    comp.renderTarget1.samples = 4
    comp.renderTarget2.samples = 4
    const bloom = new UnrealBloomPass(new T.Vector2(1920, 1080), 0.62, 0.31, 0.81)
    comp.addPass(new RenderPass(scene, camera))
    comp.addPass(bloom)
    comp.addPass(new OutputPass())
    window.draw = (t, cinema = false, calm = false, quality = 2, portrait = false) => {
      const w = cinema ? 1920 : portrait ? 432 : 896,
        h = cinema ? 1080 : portrait ? 768 : 504
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h)
      camera.aspect = w / h
      opts.quality = quality
      opts.calm = calm
      const merge = t >= 36
      g.phase = merge || t < 10 ? 'rift' : 'battle'
      boss.crystal = t < 21
      boss.guard = boss.crystal || t>=26 ? 0 : 5
      boss.released = t>=26 ? [19,20,21,22,23] : undefined
      boss.cycle = Math.floor(t)
      g.beyond = t >= 10
      g.warp = Math.min(10, t)
      g.anchorTime = 10
      g.timer = t
      if (t < 10) {
        riftShot(g, camera, entity, null, body, flare, opts)
      } else if (merge) {
        light.scale.setScalar(.01)
        camera.position.set(0,0,6)
        camera.lookAt(0,0,-36)
        heart.position.set(0,0,-36)
        heart.scale.setScalar(1.8)
        centreHeart(heart, camera, 1.5 + .2 * smooth(2, 7, t - 30))
        awaken(heart, g, boss, t-30, opts, true)
      } else {
        light.scale.setScalar(0.01)
        camera.position.set(4.95, 6.45, 10.55)
        camera.fov = 55
        camera.rotation.set(-0.286, 0.187, 0, 'YXZ')
        heart.position.set(Math.sin(t) * 4, 1.6 * Math.cos(t), -36)
        boss.x = heart.position.x / (1 + 0.023 * 36)
        boss.y = heart.position.y / (1 + 0.023 * 36)
        boss.beam = boss.fire = 0.6 + 0.6 * Math.sin(t * 2)
        heart.scale.setScalar(1.97)
        centreHeart(heart, camera, boss.crystal ? 1.5 : 1.7)
        awaken(heart, g, boss, t - 10, opts)
      }
      if (cinema) {
        const s = t - 2.25,
          ease = smooth(0.0, 1.36, s),
          exit = smooth(1.7, 3.65, s)
        const bank = 1 - exit
        const focus = heart.position.clone().add(new T.Vector3(0, 0, gem.position.z * heart.scale.z))
        const target = focus
          .clone()
          .add(new T.Vector3((-1.3 + 2.62 * ease) * bank, (-0.41 + 0.83 * ease) * bank, 0))
        const a = (-0.74 + 1.2 * ease) * bank
        const distance = 14 + 22.48 * exit
        camera.position.set(
          focus.x + distance * Math.sin(a),
          focus.y + (2.3 - 5.4 * ease) * bank,
          focus.z + distance * Math.cos(a),
        )
        camera.lookAt(target)
        camera.rotateZ((0.57 - 0.93 * ease) * bank + 0.14 * Math.sin(t * 2) * bank * 0.5)
        camera.fov = 44 + 12 * exit - 13 * smooth(5.35, 7.75, t)
        heart.matrixAutoUpdate = true
        heart.rotation.set(0.13 * bank, -0.11 * bank, 0.29 * bank)
        heart.updateMatrix()
        heart.matrixAutoUpdate = false
        light.visible = false
        bloom.strength = 0.061 + 0.012 * ease
      } else light.visible = true
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      sky.tick(g, camera, quality)
      if (cinema) {
        const lens = gem.getWorldPosition(new T.Vector3()).project(camera)
        sky.mesh.material.uniforms.center.value.set(lens.x, lens.y)
        comp.render(1 / 48)
      } else renderer.render(scene, camera)
      const c = gem.getWorldPosition(new T.Vector3()).project(camera)
      const x = Math.floor(((1 + c.x) * w) / 2),
        y = Math.floor(((1 + c.y) * h) / 2)
      const pix = new Uint8Array(3 * 3 * 4)
      gl.readPixels(x - 1, y - 1, 3, 3, gl.RGBA, gl.UNSIGNED_BYTE, pix)
      const luminance = Math.max(
        ...Array.from(
          { length: 9 },
          (_, k) => 0.21 * pix[k * 4] + 0.72 * pix[k * 4 + 1] + 0.07 * pix[k * 4 + 2],
        ),
      )
      return { t, x, y, luminance, err: gl.getError() }
    }
    window.jpeg = () => canvas.toDataURL('image/jpeg', 0.97).split(',')[1]
  })
  const loops = []
  for (const mode of [
    [false, 2, false],
    [true, 0, true],
  ]) {
    for (const t of [
      2.9, 3.4, 4, 4.5, 5, 6.24, 6.28, 7, 8.25, 9.9, 10, 10.5, 11, 11.5, 12, 12.5, 13, 14, 15, 16, 17, 18,
      19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 36.4, 36.5, 36.6, 37, 37.5,
    ]) {
      const data = await p.evaluate((t, mode) => draw(t, false, ...mode), t, mode)
      loops.push({ ...data, mode })
      if (!mode[0] && [3.4, 5, 6.28, 10, 15, 23].includes(t))
        writeFileSync(
          'build/crystal34-' + t + '.jpg',
          Buffer.from(await p.evaluate(() => jpeg()), 'base64'),
        )
    }
  }
  assert.deepEqual(errors, [])
  const low = loops.filter((d) => d.luminance > 90 || d.err)
  console.log(
    'Real-time centre samples',
    loops.length,
    'peak luminance',
    Math.max(...loops.map((d) => d.luminance)),
  )
  assert.deepEqual(low, [])
  const fps = 48
  const frames = film
    ? Array.from({ length: 4 * fps }, (_, i) => i)
    : [0, 15, 32, 56, 78, 96, 120, 144, 168, 191]
  const ff =
    film &&
    spawn(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-r',
        String(fps),
        '-c:v',
        'mjpeg',
        '-i',
        'pipe:0',
        '-an',
        '-c:v',
        'libx264',
        '-crf',
        '16',
        '-maxrate',
        '16M',
        '-bufsize',
        '20M',
        '-preset',
        'fast',
        '-vf',
        'scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p',
        '-colorspace',
        'bt709',
        '-color_trc',
        'bt709',
        '-color_primaries',
        'bt709',
        '-movflags',
        '+faststart',
        'build/iris34.mp4',
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    )
  try {
    for (const i of frames) {
      const { info, data } = await p.evaluate(
        (t) => ({ info: draw(t, true), data: jpeg() }),
        2.25 + i / fps,
      )
      assert.ok(info.luminance < 92 && !info.err, 'Horizon obscured at film frame ' + i)
      const frame = Buffer.from(data, 'base64')
      if (!film || i % 24 === 0) {
        console.log(i, info)
        writeFileSync('build/iris34-' + i + '.jpg', frame)
      }
      if (ff && !ff.stdin.write(frame)) await once(ff.stdin, 'drain')
    }
  } finally {
    if (ff) {
      ff.stdin.end()
      assert.equal((await once(ff, 'close'))[0], 0)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
