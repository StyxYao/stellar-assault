"""24 fps gallery print. Run after all 168 Blender frames are present."""
from pathlib import Path
import subprocess,struct
import numpy as np
from scipy.signal import butter,sosfilt
ff=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y']
rate=48000
t=np.arange(7*rate)/rate
rng=np.random.default_rng(23)
raw=subprocess.check_output(ff+['-i','art/cues/08.mp3','-t','7','-ac','2','-ar',str(rate),'-f','f32le','-'])
mix=np.frombuffer(raw,dtype='<f4').reshape(-1,2).copy()*.73
assert len(t)==len(mix)
def layer(signal,pan):
    mix[:,0]+=signal*np.sqrt(.5-.5*pan)
    mix[:,1]+=signal*np.sqrt(.5+.5*pan)
def noise(lo,hi):
    y=sosfilt(butter(3,(lo,hi),fs=rate,btype='bandpass',output='sos'),rng.normal(size=len(t)))
    return y/y.std()
def phase(freq):
    return np.sin(2*np.pi*np.cumsum(freq)/rate)
# Relay steps across the 12 bays. Retract the audible contacts below the score
# as the cut moves from the recesses into open orbit.
click=noise(1100,5200)
air=noise(165,710)
for j in range(12):
    x=t-(.095+.5*j)
    v=np.maximum(x,0)
    latch=(1-np.exp(-420*v))*np.exp(-v*23)
    tone=.08*air+.044*click+.066*np.sin(690*v)
    layer(tone*latch*(1. if j<4 else .36),.56*np.sin(j*np.pi/6))
# Separate lateral and low-centre layers. Keep the two flybys out of phase.
for i,at in enumerate([1.96,4.48,5.62,6.04]):
    z=(t-at)/(.52 if i<2 else .22)
    v=z/np.sqrt(z*z+.32)
    core=phase(92-43*v)
    layer((core*.107+.061*noise(88,315)+.052*noise(370,1550)+.01*noise(2400,5900))*np.exp(-z*z),.71*v*(-1)**i)
dt=np.maximum(0,t-5.73)
layer((.20*phase(44+86*np.exp(-dt*15))+.14*noise(50,171))*(1-np.exp(-34*dt))*np.exp(-dt*2.95),0)
layer(.023*noise(60,190),.18)
mix=.93*np.tanh(1.36*mix)*np.minimum(1,np.minimum(t/.055,(7-t)/.39))[:,None]
assert np.isfinite(mix).all()
print('audio peak',abs(mix).max(),'rms',np.mean(mix**2)**.5)
frames=[Path('build/blender23-%03d.png'%i) for i in range(168)]
assert all(struct.unpack('>II',p.read_bytes()[16:24])==(1280,720) for p in frames)
subprocess.run(ff+['-framerate','24','-i','build/blender23-%03d.png','-f','f32le','-ar',str(rate),'-ac','2','-i','pipe:0','-map','0:v','-map','1:a','-t','7','-vf','fade=in:0:5,fade=out:159:9','-pix_fmt','yuv420p','-c:v','libx264','-crf','16','-maxrate','13M','-bufsize','18M','-c:a','aac','-b:a','192k','-movflags','+faststart','art/rollcall23.mp4'],input=mix.astype('<f4').tobytes(),check=True)
subprocess.run(ff+['-ss','3.71','-i','art/rollcall23.mp4','-frames:v','1','-vf','scale=864:-2','-q:v','2','art/rollcall23.jpg'],check=True)
