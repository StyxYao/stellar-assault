"""Run after node qa/preview36.mjs. Assemble the finale theme with the rendered cue bus."""
from pathlib import Path
import subprocess
src=['ffmpeg','-v','error','-y','-i','build/album36.mp4']
video=['-c:v','libx264','-b:v','5550k','-preset','fast','-pix_fmt','yuv420p','-passlogfile','build/album36-pass']
subprocess.run(src+video+['-an','-pass','1','-f','null','-'],check=True)
src+=['-f','s16le','-ar','44100','-ac','2','-i','build/album36.raw']
src+=['-ss','14','-i','classic/assets/audio/bgm-boss5.mp3']
mix=['[1:a]volume=1.15[fx]', '[2:a]atrim=duration=30,asetpts=PTS-STARTPTS,aresample=44100,afade=t=in:st=5.1:d=1.5,volume=0.175[score]']
mix.append('[fx][score]amix=inputs=2:normalize=0,volume=3.5dB,afade=t=out:st=28.7:d=1.3,alimiter=limit=0.91:level=0,atrim=duration=30[out]')
dest=Path('release/Stellar-Assault-Alpha36.1-Preview.mp4')
subprocess.run(src+['-filter_complex',';'.join(mix),'-map','0:v:0','-map','[out]']+video+['-pass','2','-c:a','aac','-b:a','160k','-movflags','+faststart',str(dest)],check=True)
assert dest.stat().st_size<30000000
print(dest,dest.stat().st_size)
