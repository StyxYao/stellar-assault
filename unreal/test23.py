"""Exercise output naming, shutter weights, discontinuities and bad-frame rejection without UE."""
from pathlib import Path
import tempfile,numpy as np
from PIL import Image
from develop23 import develop,shot,resolve,linear,srgb
assert np.array_equal(srgb(linear),np.arange(256))
with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)
    take=root/'take'
    take.mkdir()
    for quick,samples in [(True,1),(False,1),(False,3)]:
        schedule=shot.schedule(quick,samples)
        for n,instant,name,reset in schedule:
            pixels=np.zeros((18,32,3),dtype='uint8')
            pixels[::2]=n+20
            if samples==3 and not reset:
                pixels[1::2]=255 if instant>n else 0
            pixels[:,16:]=245
            Image.fromarray(pixels).save(take/name)
        out=root/('out'+str(len(schedule)))
        levels=develop(take,out,samples,quick,(32,18))
        for row in levels:
            n=row['frame']
            with Image.open(out/('frame%04d.png'%n)) as im:
                assert im.getpixel((0,0))[0]==n+20
                assert im.getpixel((0,1))[0]==(156 if samples==3 and n not in shot.CUTS else 0)
    try:develop(take,out,3,size=(32,18))
    except FileExistsError:pass
    else:raise AssertionError('overwrote take')
    (take/schedule[3][2]).write_bytes(b'incomplete')
    try:develop(take,root/'bad',3,size=(32,18))
    except ValueError:pass
    else:raise AssertionError('accepted corrupt frame')
print('PASS local test fixtures, three samples in linear light, hard edits and incomplete outputs')
# Exercise the audio/video path with a tiny fixture; it is discarded after decoding.
import shutil
if shutil.which('ffmpeg') and shutil.which('ffprobe'):
    from render23 import mux
    with tempfile.TemporaryDirectory() as name:
        root=Path(name)
        for n in range(shot.COUNT):
            Image.new('RGB',(96,54),(n,120,96)).save(root/('frame%04d.png'%n))
        mux(root,root/'timing.mp4',(96,54))
