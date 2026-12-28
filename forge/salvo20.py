"""Mix locked 24 fps picture with the original game score and staggered launches."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter,sosfilt
rate=48000
t=np.arange(rate*6)/rate
rng=np.random.default_rng(20)
ff=['ffmpeg','-hide_banner','-y','-loglevel','error']
score=subprocess.check_output(ff+['-ss','2.2','-i','art/cues/06.mp3','-t','6','-f','f32le','-ac','2','-ar',str(rate),'-'])
mix=np.frombuffer(score,dtype='<f4').reshape(-1,2).copy()*.78
assert len(mix)==len(t)
def layer(x,pan):
    mix[:,0]+=x*np.sqrt(.5-.5*pan)
    mix[:,1]+=x*np.sqrt(.5+.5*pan)
def band(lo,hi):
    v=sosfilt(butter(3,[lo,hi],btype='bandpass',fs=rate,output='sos'),rng.normal(size=len(t)))
    return v/v.std()
def osc(f):return np.sin(2*np.pi*np.cumsum(f)/rate)
for s in [-1,1]:
    layer(.034*band(38,123)+.008*band(810,3100),s*.76)
for n,(a,duration) in enumerate([(.74,.245),(2.22,.144)]):
    for k in range(4):
        onset=a+duration*k
        dt=np.maximum(0,t-onset)
        sweep=1-np.exp(-dt*6)
        pan=(-1)**(n+k)*.71*sweep
        env=np.exp(-dt*4)*(1-np.exp(-dt*160))
        layer(env*(.105*band(60,310)+.044*band(750,2900)+.012*band(3900,8600)+.13*osc(68+150*np.exp(-dt*22))),pan)
        layer(.081*band(200,3200)*np.exp(-np.abs(t-onset+.06)*115),-.58*pan)
for i,m in enumerate([1.98,3.91,5.87]):
    z=(t-m)/(.32+.06*i)
    v=z/np.sqrt(z*z+.28)
    layer((.08*band(72,340)+.09*osc(93-51*v)+.017*band(1370,4100))*np.exp(-z*z),.67*v*(-1)**i)
mix=.94*np.tanh(mix*1.38)*np.minimum(1,np.minimum(t/.045,(6.-t)/.21))[:,None]
subprocess.run(ff+['-i','build/Salvo20.mp4','-f','f32le','-ar',str(rate),'-ac','2','-i','pipe:0','-map','0:v','-map','1:a','-c:v','libx264','-preset','medium','-crf','19','-maxrate','14M','-bufsize','16M','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','art/salvo20.mp4'],input=mix.astype('<f4').tobytes(),check=True)
subprocess.run(ff+['-ss','1.24','-i','art/salvo20.mp4','-vf','scale=864:-2','-frames:v','1','-q:v','2','art/salvo20.jpg'],check=True)
