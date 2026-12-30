import { preload431 } from './src/preload431.js'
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
for (const name of ['tear44','spool44','latch44']) files[name]=data('art/foley44/'+name+'.mp3','audio/mpeg')
for (const id of ['dawn44','encore4','encore5']) {
  const path='art/encore/'+id+'.mp3'
  if (fs.existsSync(path)) files['bgm-'+id]=data(path,'audio/mpeg')
}
if(fs.existsSync('art/vision36.jpg')) files.vision36=data('art/vision36.jpg','image/jpeg')
files.irisFilm27=data('art/iris27.mp4','video/mp4')
const rescueFilms = ['inbound26','safe26','lost26']
for (const id of rescueFilms) files[id]=data('art/'+id+'.mp4','video/mp4')
files.cover23 = data('art/rollcall23.jpg','image/jpeg')
for (let i = 0; i < 5; i++) {
  const key = 'contact' + i
  files[key] = data('art/' + key + '.mp4', 'video/mp4')
}
files.kiln24Film = data('art/kiln24.mp4','video/mp4')
files.rollcall23 = data('art/rollcall23.mp4','video/mp4')
files.cover21 = data('art/reef21.jpg', 'image/jpeg')
files.reef21 = data('art/reef21.mp4', 'video/mp4')
files.cover20 = data('art/salvo20.jpg', 'image/jpeg')
files.salvo20 = data('art/salvo20.mp4', 'video/mp4')
files.depart18 = data('art/depart18.jpg', 'image/jpeg')
files.flyby18 = data('art/flyby18.mp4', 'video/mp4')
// Read the reference project's packed MP3s without executing legacy game code.
const bank = source('classic/src/legacy/sfx-extra.js')
const sfx = JSON.parse(bank.slice(bank.indexOf('{'), bank.lastIndexOf('}') + 1))
for (const id of ['p_missile', 'b_charge', 'laser_fire', 'pickup_real', 'ui_move', 'ui_holo', 'ui_metal']) {
  if (!sfx[id]) throw Error('Missing reference sound ' + id)
  files['extra-' + id] = 'data:audio/mpeg;base64,' + sfx[id]
}
for (let i = 0; i < 10; i++) files['cue' + i] = data('art/cues/0' + i + '.mp3', 'audio/mpeg')
// Reference playBgm('m') uses the embedded original. Keep campaign encodes unchanged.
files['bgm-menu-m'] = data('classic/assets/audio/bgm-m.mp3', 'audio/mpeg')
files.orbitHDR = data('art/orbit.hdr', 'application/octet-stream')
for (const name of ['extra-b_hit', 'extra-e_hit'])
  files[name] = data('classic/assets/audio/' + name + '.mp3', 'audio/mpeg')
for (const id of ['ark26','nozzle26','spire26','pulse31','strata30','corona29','lock28']) files[id]=data('art/'+id+'.bin','application/octet-stream')
files.kiln24 = data('art/kiln24.bin','application/octet-stream')
files.relay23 = data('art/relay23.bin','application/octet-stream')
files.lantern23 = data('art/lantern23.bin','application/octet-stream')
files.meridian22 = data('art/meridian22.bin','application/octet-stream')
files.dart20 = data('art/dart20.bin', 'application/octet-stream')
files.armor18 = data('art/armor18.bin', 'application/octet-stream')
files.vector18 = data('art/vector18.bin', 'application/octet-stream')
files.station17 = data('art/station17.bin', 'application/octet-stream')
files.foundry = data('art/foundry.bin', 'application/octet-stream')
for (let i = 0; i < 6; i++)
  files['petal' + i] = data(
    'art/' + (i === 5 ? 'b5_entity' : 'boss_' + (i + 1) + '_phase' + (i === 4 ? 1 : 3)) + '.png',
    'image/png',
  )
// A QA contact sheet can share the same basename. Regenerate the hangar
// from the original plate on every build, isolated from QA output.
fs.mkdirSync('build/plates', { recursive: true })
execFileSync('ffmpeg', ['-y','-v', 'error', '-i', 'art/bay.png', '-q:v', '2', 'build/plates/bay.jpg'])
files.bay = data('build/plates/bay.jpg', 'image/jpeg')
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
// A small embedded version of each sky survives even a failed external JPEG.
for (const key of ['bay', 0, 1, 2, 3, 4]) {
  const source = key === 'bay' ? 'build/plates/bay.jpg' : 'build/sky' + key + '.jpg'
  const path = 'build/base42-' + key + '.jpg'
  if (!fs.existsSync(path) || fs.statSync(path).mtimeMs < fs.statSync(source).mtimeMs)
    execFileSync('ffmpeg', ['-v','error','-y','-i',source,'-vf','scale=512:-2:flags=lanczos','-q:v','5',path])
  files['base42_' + key] = data(path, 'image/jpeg')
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
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', 'art/cast.png', '-i', 'art/captain37.png',
  '-filter_complex', '[1:v][0:v]scale2ref=w=iw/2:h=ih/2[captain][atlas];[atlas][captain]overlay=x=W/2:y=H/2:format=rgb',
  '-frames:v','1','-q:v', '2', 'build/cast.jpg'])
files.cast = data('build/cast.jpg', 'image/jpeg')
// A canvas-only capture cannot detect a broken DOM control layer.
const style31 = source('src/style.css')
for (const token of ['@font-face','FONT1','FONT2','#wheel','#ui .ammoLock','data-chime','.trace31 em']) {
  if (!style31.includes(token)) throw Error('Missing game stylesheet rule or placeholder: '+token)
}
if (/^import\s/m.test(style31)) throw Error('Unexpected JavaScript in game stylesheet')
const worker431 = await build({
  entryPoints: ['src/worker431.js'], bundle: true, write: false, minify: true, format: 'iife',
})
const preload = 'const takeEffects431=(' + preload431.toString() + ')(' +
  JSON.stringify(worker431.outputFiles[0].text).replace(/</g, '\\u003c') + ');'
import {withLogo} from './brand/trial.mjs'
const bundle = (files) => withLogo(
  source('src/index.html')
    .replace('/*STYLE*/', () =>
      style31
        .replaceAll('FONT1', files['orbitron-600'])
        .replaceAll('FONT2', files['rajdhani-600']),
    )
    .replace(
      '/*CODE*/',
      () =>
        preload + '</script><script>const ASSETS=' +
        JSON.stringify(files) +
        ';\n' +
        res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'),
    ))
const page = bundle(files)
fs.writeFileSync('release/Stellar-Assault-3D.html', page)
const site = 'build/site/'
fs.mkdirSync(site, { recursive: true })
// Move retired optional tracks out of the public directory on incremental builds.
for (const key of ['bgm-encore1', 'bgm-encore2', 'bgm-encore3','bgm-dawn44','bgm-encore4','bgm-encore5']) {
  const output = site + key + '.mp3'
  if (!(key in files) && fs.existsSync(output))
    fs.renameSync(output, 'build/retired-' + Date.now() + '-' + key + '.mp3')
}
fs.copyFileSync('art/reef21.mp4', site + 'reef21.mp4')
fs.copyFileSync('art/rollcall23.mp4',site+'rollcall23.mp4')
fs.copyFileSync('art/kiln24.mp4',site+'kiln24.mp4')
const web = { ...files, kiln24Film: './kiln24.mp4', rollcall23: './rollcall23.mp4', reef21: './reef21.mp4', flyby18: './flyby18.mp4', salvo20: './salvo20.mp4' }
for (let i = 0; i < 5; i++) {
  const key = 'contact' + i
  fs.copyFileSync('art/' + key + '.mp4', site + key + '.mp4')
  web[key] = './' + key + '.mp4'
}
fs.copyFileSync('art/salvo20.mp4', site + 'salvo20.mp4')
fs.copyFileSync('art/flyby18.mp4', site + 'flyby18.mp4')
fs.copyFileSync('art/iris27.mp4',site+'iris27.mp4')
web.irisFilm27='./iris27.mp4'
for(const key of rescueFilms) {
  fs.copyFileSync('art/'+key+'.mp4', site+key+'.mp4')
  web[key] = './'+key+'.mp4'
}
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
fs.appendFileSync(site + 'THIRD_PARTY_NOTICES.md', '\n\n' + fs.readFileSync('art/foley44/CREDITS.md','utf8'))
console.log('Site HTML', fs.statSync(site + 'index.html').size)
console.log('Offline build', Math.round(page.length / 1e5) / 10, 'MB')
