"""Run after node qa/preview26.mjs. Assemble the convoy theme with the rendered cue bus."""
from pathlib import Path
import subprocess
src=['ffmpeg','-v','error','-y','-i','build/album26.mp4']
video=['-c:v','libx264','-b:v','5100k','-preset','fast','-pix_fmt','yuv420p','-passlogfile','build/album26-pass']
subprocess.run(src+video+['-an','-pass','1','-f','null','-'],check=True)
src+=['-f','s16le','-ar','44100','-ac','2','-i','build/album26.raw']
src+=['-ss','14','-i','classic/assets/audio/bgm-boss4.mp3']
mix=['[1:a]volume=1.12[fx]', '[2:a]atrim=duration=32.5,asetpts=PTS-STARTPTS,aresample=44100,afade=t=in:d=0.39,volume=0.49[score]']
mix.append('[fx][score]amix=inputs=2:normalize=0,afade=t=out:st=31.2:d=1.3,alimiter=limit=0.91:level=0,atrim=duration=32.5[out]')
dest=Path('release/Stellar-Assault-Alpha26-Preview.mp4')
subprocess.run(src+['-filter_complex',';'.join(mix),'-map','0:v:0','-map','[out]']+video+['-pass','2','-c:a','aac','-b:a','160k','-movflags','+faststart',str(dest)],check=True)
assert dest.stat().st_size<30000000
print(dest,dest.stat().st_size)
