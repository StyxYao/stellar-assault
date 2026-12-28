"""Run after node qa/preview25.mjs. Assemble the five game themes with the rendered cue bus."""
from pathlib import Path
import subprocess
src=['ffmpeg','-v','error','-y','-i','build/album25.mp4']
video=['-c:v','libx264','-b:v','2740k','-preset','fast','-pix_fmt','yuv420p','-passlogfile','build/album25-pass']
subprocess.run(src+video+['-an','-pass','1','-f','null','-'],check=True)
src+=['-f','s16le','-ar','44100','-ac','2','-i','build/album25.raw']
mix=[]
for i,key in enumerate(['c','boss2','boss3','boss4','boss5']):
    src+=['-ss','7','-i','classic/assets/audio/bgm-'+key+'.mp3']
    mix.append(f'[{i+2}:a]atrim=duration=15.5,asetpts=PTS-STARTPTS,aresample=44100,afade=t=in:d=.38,afade=t=out:st=14.5:d=1,adelay={i*14900}:all=1[m{i}]'.replace('d=.38','d=0.38'))
mix.append('[1:a]volume=1.5[fx]')
mix.append('[m0][m1][m2][m3][m4]amix=inputs=5:normalize=0,volume=0.44[score]')
mix.append('[fx][score]amix=inputs=2:normalize=0,afade=t=out:st=73.2:d=1.3,alimiter=limit=0.91:level=0,atrim=duration=74.5[out]')
dest=Path('release/Stellar-Assault-Alpha25-Preview.mp4')
subprocess.run(src+['-filter_complex',';'.join(mix),'-map','0:v:0','-map','[out]']+video+['-pass','2','-c:a','aac','-b:a','160k','-movflags','+faststart',str(dest)],check=True)
assert dest.stat().st_size<30000000
print(dest,dest.stat().st_size)
