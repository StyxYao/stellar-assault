"""Re-cut only the CC0 files on Harness's local candidate board. No network."""
from pathlib import Path
import json,subprocess as sp,sys
import numpy as np
folder=Path(sys.argv[1]) if len(sys.argv)>1 else Path.home()/'.dsh/im/sfx-candidates-43'
items={d['n']:d for d in json.loads((folder/'manifest.json').read_text())}
R=48000
out=Path('art/foley44')
out.mkdir(parents=True,exist_ok=True)
used=set()
def take(n,t,length,speed=1):
 d=items[n];assert d['license']=='CC0'
 used.add(n)
 raw=sp.check_output(['ffmpeg','-hide_banner','-loglevel','error','-ss',str(t),'-t',str(length),'-i',str(folder/'audio'/d['file']),'-ac','1','-ar',str(R),'-f','f32le','-'])
 x=np.frombuffer(raw,'<f4')
 if speed<0:x=x[::-1]
 x=np.interp(np.arange(0,len(x),abs(speed)),np.arange(len(x)),x)
 u=np.arange(len(x))/R
 return x/max(abs(x))*np.clip(u/.005,0,1)*np.clip((u[-1]-u)/min(.14,u[-1]*.27),0,1)**2
def mix(name,pairs):
 y=np.zeros(max(round(t*R)+len(x) for t,k,x in pairs))
 for t,k,x in pairs:y[round(t*R):round(t*R)+len(x)]+=k*x
 y=y/max(abs(y))*.76
 sp.run(['ffmpeg','-hide_banner','-y','-loglevel','error','-ar',str(R),'-ac','1','-f','f32le','-i','-','-af','highpass=f=38,lowpass=f=9200','-b:a','160k',str(out/(name+'.mp3'))],input=y.astype('<f4').tobytes(),check=True)
mix('latch44',[(0,.88,take(2,0,.85,.84)),(.085,.47,take(8,2.25,.98,.76)),(.29,.27,take(9,.02,1.2,.73))])
mix('tear44',[(0,.78,take(11,12.9,2.04,.84)),(.035,.8,take(6,6.97,.98,.68)),(.19,.31,take(9,0,1.7,.66))])
# Uneven edits on the same recorded motor make the reel briefly lose tracking.
mix('spool44',[(.018,.56,take(10,1.44,1.39,-1.16)),(.007,.39,take(8,2.27,.18,-1.48))]+[(t,.62-i*.065,take(10,4.48,.106,-v)) for i,(t,v) in enumerate([(0,1.7),(.077,1.63),(.159,1.54),(.314,1.22),(.431,.96),(.759,.59)])])
(out/'CREDITS.md').write_text('# Alpha 44 · Freesound CC0\n\nDeepSeek Harness 本地候选板的 MP3 摘录。latch44 用 02、08、09。tear44 用 11、06、09。spool44 用 10、08 倒放切片。\n\n'+''.join(f"- {i:02d} [{items[i]['title']}]({items[i]['url']}) — {items[i]['author']} (CC0)\n" for i in sorted(used)))
