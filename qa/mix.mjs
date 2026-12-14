import { execFileSync as run } from 'node:child_process'
const pieces = ['c', 'boss2', 'boss3', 'boss4', 'boss5']
const durations = [6, 6, 6, 6, 6]
const music = pieces
  .map(
    (n, j) =>
      '[' +
      (j + 2) +
      ':a]atrim=duration=' +
      durations[j] +
      ',asetpts=PTS-STARTPTS,aresample=44100,afade=t=in:d=.23,afade=t=out:st=' +
      (durations[j] - 0.32) +
      ':d=.32[p' +
      j +
      ']',
  )
  .join(';')
const combine =
  music +
  ';' +
  pieces.map((_, j) => '[p' + j + ']').join('') +
  'concat=n=5:v=0:a=1,volume=0.54[bed];[1:a]volume=1.6[fx];[bed][fx]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.82:latency=1:level=false,volume=-3dB[a]'
run(
  'ffmpeg',
  [
    '-y',
    '-loglevel',
    'error',
    '-i',
    'release/Stellar-Assault-3D-preview.mp4',
    '-f',
    's16le',
    '-ar',
    '44100',
    '-ac',
    '2',
    '-i',
    'build/effects.raw',
    ...pieces.flatMap((n) => ['-ss', '15', '-i', 'classic/assets/audio/bgm-' + n + '.mp3']),
    '-filter_complex',
    combine.replaceAll('d=.', 'd=0.'),
    '-map',
    '0:v',
    '-map',
    '[a]',
    '-c:v',
    'libx264',
    '-b:v',
    '6700k',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-movflags',
    '+faststart',
    'release/Stellar-Assault-Alpha13-Laser.mp4',
  ],
  { stdio: 'inherit' },
)
