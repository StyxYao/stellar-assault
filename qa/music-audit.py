import subprocess as sp
from pathlib import Path
import numpy as np
from scipy.signal import find_peaks
def samples(p):
 return np.frombuffer(sp.check_output(['ffmpeg','-hide_banner','-v','error','-i',str(p),'-ac','1','-ar','12000','-f','f32le','-']),dtype='f')
def db(a):return 10*np.log10(np.maximum(1e-10,a))
def profile(p):
 x=samples(p)
 frames=np.lib.stride_tricks.sliding_window_view(x,1200)[::120]
 power=np.mean(frames**2,axis=1)
 z=np.abs(np.fft.rfft(frames*np.hanning(1200)))[:,:450]
 strength=np.maximum(0,np.diff(np.log1p(z*4),axis=0)).mean(1)
 ranks=find_peaks(strength,distance=32)[0]
 top=np.sort(ranks[np.argsort(-strength[ranks])[:11]])
 active=np.where(db(power)>max(-47,db(power.max())-35))[0]
 if p.suffix=='.wav':
  print(p.name[:2],round(len(x)/12000,2),'active',active[0]/100,active[-1]/100+.1, 'dB',np.round(db(power.mean()),1),'onsets',top/100+.05, ' | ',np.round(db([i.mean() for i in np.array_split(power,round(len(x)/12000))])).astype(int))
  return
 bands=np.array([np.linalg.norm(z[:,a:b],axis=1) for a,b in zip([2,10,25,50,140,230],[10,25,50,140,230,450])]).T
 bpm=np.correlate(strength-strength.mean(),strength-strength.mean(),'full')[len(strength)-1:]
 k=30+np.argmax(bpm[30:86])
 print(p.stem,round(len(x)/12000,1),'pulse',round(6000/k),'dB',round(db(power.mean()),1),'head/tail',np.round(db([power[:80].mean(),power[-80:].mean()])).astype(int),'energy',np.round(db([v.mean() for v in np.array_split(power,6)])).astype(int))
 return bands
for p in sorted(Path('art/cutscene_bgm').glob('*.wav')): profile(p)
tracks={p.stem:profile(p) for p in sorted(Path('classic/assets/audio').glob('bgm*.mp3'))}
from scipy.signal import correlate
for a,x in tracks.items():
 for b,y in tracks.items():
  if a>=b:continue
  x1=x[::5];y1=y[::5]
  def norm(v):return (v-v.mean(0))/(v.std(0)+1e-6)
  score=np.mean([correlate(u,v,method="fft").max() for u,v in zip(norm(x1).T,norm(y1).T)])/min(len(x1),len(y1))
  if score>.48:print('possible repeat',a,b,round(score,3))
