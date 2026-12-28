"""Run after node qa/preview27.mjs. Assemble the finale theme with the rendered cue bus."""
from pathlib import Path
import subprocess
src=['ffmpeg','-v','error','-y','-i','build/album27.mp4']
video=['-c:v','libx264','-b:v','3900k','-preset','fast','-pix_fmt','yuv420p','-passlogfile','build/album27-pass']
subprocess.run(src+video+['-an','-pass','1','-f','null','-'],check=True)
src+=['-f','s16le','-ar','44100','-ac','2','-i','build/album27.raw']
src+=['-ss','14','-i','classic/assets/audio/bgm-boss5.mp3']
mix=['[1:a]volume=1.12[fx]', '[2:a]atrim=duration=52.5,asetpts=PTS-STARTPTS,aresample=44100,afade=t=in:d=0.39,volume=0.49[score]']
mix.append('[fx][score]amix=inputs=2:normalize=0,afade=t=out:st=51.2:d=1.3,alimiter=limit=0.91:level=0,atrim=duration=52.5[out]')
dest=Path('release/Stellar-Assault-Alpha27-Preview.mp4')
subprocess.run(src+['-filter_complex',';'.join(mix),'-map','0:v:0','-map','[out]']+video+['-pass','2','-c:a','aac','-b:a','160k','-movflags','+faststart',str(dest)],check=True)
assert dest.stat().st_size<30000000
print(dest,dest.stat().st_size)
