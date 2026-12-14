"""Build the game's score directly from the ten submitted WAV masters. No time stretching."""
from pathlib import Path
import subprocess as sp
import numpy as np
import hashlib
import json
rate=48000
out=Path('art/cues')
out.mkdir(exist_ok=True)
report=[]
# The downbeats at 4.15 (00), 5.20 (04), 10.22 (06) and 10.11 (08)
# land on lens changes at 4, 4, 10 and 8 seconds respectively.
for i,offset in enumerate([.15,.09,.12,.04,1.20,.07,.22,.04,2.09,1.08]):
    files=list(Path('art/cutscene_bgm').glob(f'{i:02d}.*.wav'))
    assert len(files)==1,files
    src=files[0]
    duration=15 if i==9 else 12
    base=['ffmpeg','-y','-hide_banner','-v','error']
    data=sp.check_output(base+['-i',str(src),'-ar',str(rate),'-ac','2','-f','f32le','-'])
    start=round(offset*rate)
    y=np.frombuffer(data,dtype='<f4').reshape(-1,2)[start:start+rate*duration].copy()
    assert len(y)==duration*rate
    t=np.arange(len(y))/rate
    env=np.clip(t/.036,0,1)*np.clip((duration-t)/.36,0,1)
    if i in [1,9]:
        # Leave the original in-engine sound of six knocks exposed, including the room tail.
        env*=10**(np.interp(t,[0,3.55,4.18,7.04,7.91,duration],[0,0,-21,-21,0,0])/20)
    if i==4:
        env*=10**(np.interp(t,[0,8.17,8.34,9.58,9.99,duration],[0,0,-2.4,-2.4,0,0])/20)
    if i==5:env*=np.interp(t,[0,1.52,1.96,3,4.2,duration],[.56,.56,.18,.22,1,1])
    gain=min(.95/np.max(abs(y)),.15/np.sqrt(np.mean(y*y)))
    y*=(gain*env)[:,None]
    dest=out/f'{i:02d}.mp3'
    sp.run(base+['-f','f32le','-ar',str(rate),'-ac','2','-i','-','-ar','44100','-b:a','112k',str(dest)],input=y.tobytes(),check=True)
    report.append(dict(id=i,source=src.name,sha256=hashlib.sha256(src.read_bytes()).hexdigest(),offset=offset,seconds=duration,mp3=hashlib.sha256(dest.read_bytes()).hexdigest()))
    print(src.name,round(np.max(abs(y)),2),round(np.sqrt(np.mean(y*y)),3))
(out/'masters.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
