"""Run node qa/lantern23.mjs video first. No external footage or audio."""
from pathlib import Path
import subprocess
ff=['ffmpeg','-nostdin','-y','-v','error']
music=Path('art/encore/stage2.mp3')
if not music.exists():music=Path('build/site/bgm-encore2.mp3')
out='release/Stellar-Assault-Alpha24-Preview.mp4'
# In-engine menu, the self-contained short, then the 5 game sectors.
filters=[
 '[0:v]trim=end=2,setpts=PTS-STARTPTS,setsar=1[v0]',
 '[1:v]scale=1280:720:flags=lanczos,fps=30,setsar=1,setpts=PTS-STARTPTS[v1]',
 '[0:v]trim=start=2:end=19,setpts=PTS-STARTPTS,setsar=1[v2]',
 '[4:v]scale=1280:720:flags=lanczos,fps=30,setsar=1,setpts=PTS-STARTPTS[v3]',
 '[0:v]trim=start=19,setpts=PTS-STARTPTS,setsar=1[v4]',
 '[v0][v1][v2][v3][v4]concat=n=5:v=1:a=0,fade=out:1470:30[v]',
 '[1:a]volume=.76,adelay=2000:all=1[film]',
 '[2:a]aresample=48000,asplit=2[a0][a1]',
 '[a0]atrim=end=19,asetpts=PTS-STARTPTS,adelay=7000:all=1,volume=.76,afade=t=out:st=25.9:d=0.1[fx]',
 '[a1]atrim=start=19,asetpts=PTS-STARTPTS,adelay=29000:all=1,volume=.76[fx2]',
 "[3:a]aresample=48000,volume='if(between(t,2,9),0.09,0.42)':eval=frame,afade=t=in:d=0.38,afade=t=out:st=48.9:d=1.1[m]",
 '[m][film][fx][fx2]amix=inputs=4:normalize=0:duration=first,alimiter=limit=.93:latency=1[a]']
subprocess.run(ff+['-i','build/combat23.mp4','-i','art/rollcall23.mp4','-f','s16le','-ar','44100','-ac','2','-i','build/combat23.raw','-ss','24','-t','50','-i',str(music),'-i','art/kiln24.mp4','-filter_complex',';'.join(filters),'-map','[v]','-map','[a]','-c:v','libx264','-preset','fast','-b:v','4110k','-maxrate','4400k','-bufsize','4800k','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',out],check=True)
print(out,Path(out).stat().st_size)
