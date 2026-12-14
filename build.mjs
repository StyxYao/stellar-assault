import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
for (let dir of ['build', 'release']) fs.mkdirSync(dir, { recursive: true })
const source = (p) => fs.readFileSync(p, 'utf8')
const raw = source('classic/src/game/ships.js').split('var selectedSkins')[0]
fs.writeFileSync(
  'src/heritage.js',
  [
    raw,
    ...['stage-waves', 'stage5-waves', 'enemy-archetypes'].map((n) =>
      source('classic/src/content/' + n + '.js'),
    ),
    'export {STAGE_WAVES,STAGE5_WAVES,ET}',
    ...['content/bosses', 'core/math', 'core/rng'].map((x) => source('classic/src/' + x + '.js')),
    'export {SHIP_DEFS,SHIP_SKINS,BOSSES,BOSS_PALETTES,clamp,lerp,setRngSeed,rand,rng}',
  ].join('\n'),
)
const res = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  legalComments: 'inline',
})
const data = (p, m) => 'data:' + m + ';base64,' + fs.readFileSync(p).toString('base64')
let files = {}
// Read the reference project's packed MP3s without executing legacy game code.
const bank = source('classic/src/legacy/sfx-extra.js')
const sfx = JSON.parse(bank.slice(bank.indexOf('{'), bank.lastIndexOf('}') + 1))
for (const id of ['b_charge', 'laser_fire', 'ui_move', 'ui_holo', 'ui_metal']) {
  if (!sfx[id]) throw Error('Missing reference sound ' + id)
  files['extra-' + id] = 'data:audio/mpeg;base64,' + sfx[id]
}
for (let i = 0; i < 10; i++) files['cue' + i] = data('art/cues/0' + i + '.mp3', 'audio/mpeg')
// Reference playBgm('m') uses the embedded original. Keep campaign encodes unchanged.
files['bgm-menu-m'] = data('classic/assets/audio/bgm-m.mp3', 'audio/mpeg')
files.orbitHDR = data('art/orbit.hdr', 'application/octet-stream')
for (const name of ['extra-b_hit', 'extra-e_hit'])
  files[name] = data('classic/assets/audio/' + name + '.mp3', 'audio/mpeg')
files.foundry = data('art/foundry.bin', 'application/octet-stream')
for (let i = 0; i < 6; i++)
  files['petal' + i] = data(
    'art/' + (i === 5 ? 'b5_entity' : 'boss_' + (i + 1) + '_phase' + (i === 4 ? 1 : 3)) + '.png',
    'image/png',
  )
if (!fs.existsSync('build/bay.jpg'))
  execFileSync('ffmpeg', ['-v', 'error', '-i', 'art/bay.png', '-q:v', '2', 'build/bay.jpg'])
files.bay = data('build/bay.jpg', 'image/jpeg')
for (let i = 0; i < 5; i++) {
  let path = 'build/sky' + i + '.jpg'
  if (!fs.existsSync(path))
    execFileSync('ffmpeg', [
      '-y',
      '-v',
      'error',
      '-i',
      'art/sky' + i + '.png',
      '-q:v',
      '2',
      '-pix_fmt',
      'yuvj444p',
      path,
    ])
  files[i] = data(path, 'image/jpeg')
}
for (let f of ['orbitron-600', 'rajdhani-600'])
  files[f] = data('classic/assets/fonts/' + f + '.ttf', 'font/ttf')
for (const id of [
  'm',
  'a',
  'b',
  'stage4',
  'stage5',
  'c',
  'boss2',
  'boss3',
  'boss4',
  'boss5',
  'menu-singularity',
  'ending-kaleidoscope',
]) {
  const f = 'bgm-' + id,
    path = 'build/album-' + id + '.mp3'
  if (!fs.existsSync(path))
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-i',
      'classic/assets/audio/' + f + '.mp3',
      '-ar',
      '44100',
      '-b:a',
      '80k',
      path,
    ])
  files[f] = data(path, 'audio/mpeg')
}
// These trims / gains only apply to the three measured masters. Export the processed
// files in the source archive so a clean checkout never needs the original WAVs.
const conform = [
  ['d6ccf7b49339c91467b462badba024c5144030c86e1077556ee1326d3361ec25',0.27,221.04,-3.5],
  ['974c43d85ff2ca976fb03cfde36678d69222c84f9ce4ccf0c6464485b6ac635b',0.14,186.8,-2.7],
  ['b4b1ee68d6bae4ee0b929065593199ab6ee315b33091b2cd1213899a7bc548e5',0,219.6,-2.6],
]
for (let stage = 1; stage <= 3; stage++) {
  const base = 'art/encore/stage' + stage
  const key = 'bgm-encore' + stage
  let path = base + '.mp3'
  if (fs.existsSync(base + '.wav')) {
    const [hash, start, end, gain] = conform[stage - 1]
    const known = createHash('sha256').update(fs.readFileSync(base + '.wav')).digest('hex') === hash
    const filter = known
      ? ['-af', 'atrim=start=' + start + ':end=' + end + ',asetpts=PTS-STARTPTS,volume=' + gain +
         'dB,afade=t=in:d=0.009,afade=t=out:st=' + (end - start - 0.055) + ':d=0.055']
      : []
    path = 'build/' + key + '.mp3'
    execFileSync('ffmpeg', ['-y','-v','error','-i',base + '.wav','-vn','-map_metadata','-1',
      ...filter,'-ar','44100','-ac','2','-b:a','160k',path])
  }
  if (fs.existsSync(path)) files[key] = data(path, 'audio/mpeg')
}
for (const name of ['extra-boom', 'aegis-cannon', 'extra-p_normal', 'missile-c', 'heavy-missile-a'])
  files[name] = data('classic/assets/audio/' + name + '.mp3', 'audio/mpeg')
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', 'art/cast.png', '-q:v', '2', 'build/cast.jpg'])
files.cast = data('build/cast.jpg', 'image/jpeg')
const bundle = (files) =>
  source('src/index.html')
    .replace('/*STYLE*/', () =>
      source('src/style.css')
        .replaceAll('FONT1', files['orbitron-600'])
        .replaceAll('FONT2', files['rajdhani-600']),
    )
    .replace(
      '/*CODE*/',
      () =>
        'const ASSETS=' +
        JSON.stringify(files) +
        ';\n' +
        res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'),
    )
const page = bundle(files)
fs.writeFileSync('release/Stellar-Assault-3D.html', page)
const site = 'build/site/'
fs.mkdirSync(site, { recursive: true })
// Move retired optional tracks out of the public directory on incremental builds.
for (const key of ['bgm-encore1', 'bgm-encore2', 'bgm-encore3']) {
  const output = site + key + '.mp3'
  if (!(key in files) && fs.existsSync(output))
    fs.renameSync(output, 'build/retired-' + Date.now() + '-' + key + '.mp3')
}
const web = { ...files }
for (const [key, file] of Object.entries(files)) {
  if (!key.startsWith('bgm-') && !/^([0-4]|cast|bay)$/.test(key)) continue
  const name = key + (key.startsWith('bgm-') ? '.mp3' : '.jpg')
  fs.writeFileSync(site + name, Buffer.from(file.split(',')[1], 'base64'))
  web[key] = './' + name
}
fs.writeFileSync(site + 'index.html', bundle(web))
for (const f of [
  'classic/THIRD_PARTY_NOTICES.md',
  'node_modules/three/LICENSE',
  'art/Orbitron-OFL.txt',
  'art/Rajdhani-OFL.txt',
])
  fs.copyFileSync(f, site + f.split('/').at(-1))
console.log('Site HTML', fs.statSync(site + 'index.html').size)
console.log('Offline build', Math.round(page.length / 1e5) / 10, 'MB')
