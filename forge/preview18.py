"""Mix the game's authored cue and laser with a stereo Doppler pass. Run after build.mjs."""
from pathlib import Path
import json,base64,subprocess,sys
import numpy as np
from scipy.signal import butter,sosfilt
root=Path(__file__).resolve().parents[1]
out=root/'build'
rate=48000
def decode(buf):
    raw=subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-ac','2','-ar',str(rate),'-f','f32le','pipe:1'],input=buf,capture_output=True,check=True)
    return np.frombuffer(raw.stdout,dtype='<f4').reshape(-1,2)
assets=json.loads((out/'site/index.html').read_bytes().split(b'const ASSETS=',1)[1].split(b';\n',1)[0])
def sound(key):return decode(base64.b64decode(assets['extra-'+key].split(',')[1]))
charge=sound('b_charge')
laser=sound('laser_fire')
score=decode((root/'art/cues/00.mp3').read_bytes())
t=np.arange(rate*12)/rate
rng=np.random.default_rng(111)
def band(lo,hi):
    x=sosfilt(butter(3,[lo,hi],btype='bandpass',fs=rate,output='sos'),rng.normal(size=len(t)))
    return x/x.std()
def oscillator(f):return np.sin(2*np.pi*np.cumsum(f)/rate)
def gauss(center,width):return np.exp(-((t-center)/width)**2)
mix=np.zeros((len(t),2))
mix[:len(score)]=.83*score[:len(t)]
def stereo(x,pan):
    mix[:,0]+=x*np.sqrt(.5-.5*pan)
    mix[:,1]+=x*np.sqrt(.5+.5*pan)
def hit(clip,start,pan,gain,speed):
    i=round(start*rate)
    src=clip.mean(axis=1)
    x=np.interp(np.arange(round(len(src)/speed))*speed,np.arange(len(src)),src)
    stereo(np.pad(x,(i,len(t)-i-len(x)))*gain,pan)
# Jet wake beds and transients change with the camera's relative velocity.
engine=(.12*band(46,112)+.038*band(270,1140)+.013*band(2120,6900))
stereo(engine*(.22+.63*gauss(.27,1.9)+.4*gauss(8,.63)),-.26*np.cos(t))
for i,(center,length,dir) in enumerate([(1.28,.52,1),(3.99,.46,-1),(6.68,.83,1),(7.99,.4,1),(10.6,.78,-1)]):
    tau=(t-center)/length
    shift=tau/np.sqrt(tau*tau+.34)
    freq=(133-58*shift)*(1.+.1*i)
    buzz=(.035*oscillator(freq)+.013*oscillator(freq*2.02)+.01*oscillator(freq*4.1))
    stereo((buzz+.085*band(54,410)+.018*band(570,3300))*gauss(center,length),.83*dir*shift)
for start,pan,spd in [(8.98,-.57,1.01),(9.4,.57,.94)]:
    hit(charge,start-.87,pan,.19,1.09)
    hit(laser,start,pan,.69,spd)
    hit(laser,start+.14,-pan,.12,spd*.86)
    dt=np.maximum(t-start,0.)
    stereo(.23*oscillator(42+77*np.exp(-dt*26))*np.exp(-dt*7)*(t>start),pan*.44)
    stereo(band(35,140)*gauss(start+.07,.16)*.13,-pan*.3)
mix*=np.minimum(np.clip(t/.08,0,1),np.clip((12-t)/.59,0,1))[:,None]
mix=np.tanh(mix*1.28)*.935
assert np.isfinite(mix).all()
mix.astype('<f4').tofile(out/'orbit18.f32')
uhd='--uhd' in sys.argv
src=out/('OrbitUHD.mp4' if uhd else 'Orbit18.mp4')
dest=root/'release'/('Stellar-Assault-Alpha18-Orbit-4K.mp4' if uhd else 'Stellar-Assault-Alpha18-UE59.mp4')
meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(src)]))['streams'][0]
assert (meta['width'],meta['height'])==((3840,2160) if uhd else (1920,1080))
assert meta['r_frame_rate']=='24/1' and int(meta['nb_frames'])==288
subprocess.run(['ffmpeg','-v','error','-y','-i',str(src),'-f','f32le','-ar',str(rate),'-ac','2',
    '-i',str(out/'orbit18.f32'),'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','256k',
    '-movflags','+faststart','-t','12','-metadata','title=STELLAR ASSAULT   /   VECTOR     •     UE 5.9',str(dest)],check=True)
if uhd:
    for height,crf,file in [(720,20,root/'art/flyby18.mp4'),(1080,18,root/'release/Stellar-Assault-Alpha18-Depart.mp4')]:
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(dest),'-vf',f'scale=-2:{height}:flags=lanczos',
           '-c:v','libx264','-crf',str(crf),'-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',str(file)],check=True)
