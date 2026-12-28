"""Stationary ring at origin, ship on -Y. Distances in centimetres, angles in degrees."""
from math import sin, cos, pi, exp, radians
FPS=24
COUNT=168
CUTS=(0,48,108)
PROOFS=(0,18,47,48,68,85,107,108,126,137,144,150,160,167)
SCALE=6.0

def ease(t):
    v=max(0.,min(1.,t))
    return v*v*(3.-2.*v)

def position(frame):
    if not 0<=frame<COUNT:raise ValueError(frame)
    t=frame/FPS
    d=66000-10200*t-11500*ease((t-5.3)/1.7)
    ship=(820*cos(t*1.62),d,730*sin(2.12*t))
    door=ease((t-4.18)/1.4)
    spin=7*t+15*ease((t-4.35)/1.33)
    lamps=[.015+.985*ease((2*t-i-.12)*2.7) for i in range(12)]
    if frame<48:
        # Track the moving number-one passenger rack past camera.
        s=frame/48
        a=radians(spin)
        focus=(13860*cos(a),2110,13860*sin(a))
        eye=(focus[0]+4750-8500*s,5120+5520*s,focus[2]-1510+2790*s)
        roll=11-23*s
        fov=60+17*s
    elif frame<108:
        # Pull behind VECTOR. The aperture is still closed.
        s=(frame-48)/60
        eye=(ship[0]-3350+4900*s,d+2720+4400*s,ship[2]+630+1780*s)
        focus=(ship[0]*(1-s),d-630-8900*s,ship[2]*(1-s))
        roll=-8+16*s; fov=58+20*s
    else:
        s=(frame-108)/60
        eye=(ship[0]+1820-3290*s,d+5040+640*s,ship[2]+990+945*sin(pi*s))
        focus=(ship[0]*.45,d-3360,ship[2]*.58-125)
        roll=9-23*ease(s)+12*ease((s-.7)*3.34)
        fov=68+24*door
    # Accelerate into the opening. The previous take inherited an 8.9 s cue.
    drive=.65+.036*sin(t*23.)+.024*sin(t*7.)+.91*ease((t-4.48)/1.03)
    drive+=.153*exp(-((t-5.73)/.154)**2)-.32*ease((t-6.14)/.85)
    return dict(drive=drive,t=t,ship=ship,eye=eye,focus=focus,fov=fov,roll=roll,door=door,spin=spin,
                lights=lamps,cross=exp(-(d/5000)**2))

def pose(block,i,frame):
    v=frame['door']
    a=frame['spin']+i*30.
    z=0.
    reach=0.
    if block=='Leaf23':
        a-=17*frame['t']+35*v
        reach=v*(3.5 if i%2 else 2.3)
        z=.85+.62*reach
    if block=='Lantern23':z=-2.2*v
    p=radians(a)
    return tuple(k*100*SCALE for k in (reach*cos(p),z,reach*sin(p))),a


PARTS=('Race23','Leaf23','Lantern23','Relay23')
# Tint, metallic fraction, roughness, base emissive intensity. Scene-linear pigments.
SURFACES={
    'V18_Indigo':(0x183255,.68,.39,0.), 'V18_Pearl':(0xd9e6ed,.21,.35,0.),
    'V18_Heat':(0xa65c38,.85,.32,0.),'V18_Basalt':(0x192433,.47,.56,0.),
    'V18_Ion':(0x2ec4ff,0.,.19,4.6), 'V18_Beacon':(0xff560e,0.,.26,3.1),
    'V18_Steel':(0x596e80,.76,.36,0.),'Arc_ffeb96':(0xff8729,0.,.23,1.)}
def rgb(slot):
    color=SURFACES[slot][0]
    return tuple(((color>>s&255)/255.)**2.2 for s in (16,8,0))
def spill(shot,index):
    a=radians(shot['spin']+index*30.)
    intensity=max(.0,(shot['lights'][index]-.015)/.985)
    return (13860*cos(a),2950.-1320*shot['door'],13860*sin(a)),intensity
def exposure(frame,samples=1):
    if samples not in (1,3):raise ValueError('Expected one or three samples')
    if not 0<=frame<COUNT:raise ValueError(frame)
    # 144 degree shutter. Reset motion and history at every edit.
    if samples==1 or frame in CUTS:return (frame,)
    return (frame-2/15,frame,frame+2/15)

def schedule(quick,samples):
    if quick and samples!=1:raise ValueError('Proof mode expects single frames')
    result=[]
    for frame in PROOFS if quick else range(COUNT):
        times=exposure(frame,samples)
        for n,instant in enumerate(times):
            name=('proof' if quick else 'shot')+'%04d'%frame
            if samples>1:name+='_s%d'%n
            result.append((frame,instant,name+'.png',quick or frame in CUTS))
    return result

def png_info(data):
    """Locate the true end of the PNG, even when UE exports extra allocation bytes."""
    import struct,zlib
    if data[:8]!=b'\x89PNG\r\n\x1a\n':raise ValueError('PNG signature')
    pos=8;size=None;pixels=False
    while pos+12<=len(data):
        length=struct.unpack_from('>I',data,pos)[0]
        kind=data[pos+4:pos+8]
        end=pos+length+12
        if end>len(data):raise ValueError('truncated '+repr(kind))
        if zlib.crc32(memoryview(data)[pos+4:end-4])!=struct.unpack_from('>I',data,end-4)[0]:
            raise ValueError('CRC '+repr(kind))
        if kind==b'IHDR' and pos==8 and length==13:size=struct.unpack_from('>II',data,pos+8)
        if kind==b'IDAT' and length:pixels=True
        if kind==b'IEND':
            if not pixels or not size or length:raise ValueError('invalid PNG structure')
            return size,end
        pos=end
    raise ValueError('missing IEND')
