"""Run node qa/reel22.mjs video first. Generate H.264 master and chat cut."""
import subprocess
from pathlib import Path
cuts=[(0,0,11.6),(2,.22,3.6),(0,11.6,4.8),(3,1,4.2),(0,16.4,28),(4,.2,3.8),(0,44.4,60)]
filters=[]
nodes=[]
for i,(source,start,duration) in enumerate(cuts):
    fade=.09 if source else .022
    filters.append(f'[{source}:v]trim=start={start}:duration={duration},setpts=PTS-STARTPTS,scale=1280:720:flags=lanczos,setsar=1,fps=30,format=yuv420p[v{i}]')
    filters.append(f'[{source or 1}:a]atrim=start={start}:duration={duration},asetpts=PTS-STARTPTS,aresample=48000,volume={.43 if source else .81},afade=t=in:d={fade},afade=t=out:st={duration-fade}:d={fade}[a{i}]')
    nodes.append(f'[v{i}][a{i}]')
filters+=[''.join(nodes)+'concat=n=7:v=1:a=1[film][fx]',
          '[film]fade=t=out:st=115.2:d=0.8[video]',
          '[5:a]aresample=48000,volume=.44,afade=t=in:d=0.42,afade=t=out:st=113.8:d=2.2[music]',
          '[music][fx]amix=inputs=2:duration=shortest:normalize=0,alimiter=limit=.92:latency=1[audio]']
out='release/Stellar-Assault-Alpha22-Preview.mp4'
def ff(*args):
    subprocess.run(['ffmpeg','-v','error','-y',*args],check=True)
opts='-preset fast -pix_fmt yuv420p -movflags +faststart -c:a aac'.split()
ff('-i','build/combat22.mp4','-f','s16le','-ar','44100','-ac','2','-i','build/combat22.raw','-i','art/flyby18.mp4','-i','art/reef21.mp4','-i','art/salvo20.mp4','-ss','26','-t','116','-i','art/encore/stage2.mp3','-filter_complex',';'.join(filters),'-map','[video]','-map','[audio]','-c:v','libx264','-crf','16','-maxrate','10600k','-bufsize','16000k','-b:a','192k',*opts,out)
print('Master',Path(out).stat().st_size,flush=True)
share='build/Alpha22-Share.mp4'
for n in [1,2]:
    ff('-i',out,'-c:v','libx264','-b:v','1930k','-pass',str(n),'-passlogfile','build/chat22','-b:a','128k',*opts,*(['-an','-f','null','-'] if n==1 else [share]))
print('Share',Path(share).stat().st_size)
assert Path(share).stat().st_size<30*1024**2
