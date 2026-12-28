"""Offline resolve of SceneCapture PNGs. Python 3.10+, Pillow and NumPy."""
import sys,io,json,hashlib,argparse
from pathlib import Path
from collections import defaultdict
import numpy as np
from PIL import Image
sys.path.insert(0,str(Path(__file__).resolve().parent/'Content/Python'))
import choreo23 as shot

def srgb(x):
    y=np.clip(x,0.,1.)
    return (np.where(y<.0031308,12.92*y,1.055*y**(1./2.4)-.055)*255+.5).astype('uint8')

x=np.arange(256,dtype=np.float32)/255
linear=np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)

def read(path,expected):
    data=path.read_bytes()
    if shot.png_info(data)!=(expected,len(data)):
        raise ValueError('RGBA export has unexpected shape or padding: '+path.name)
    with Image.open(io.BytesIO(data)) as im:
        return np.asarray(im.convert('RGB'))

def resolve(files,size):
    if len(files)==1:return read(files[0],size)
    accum=np.zeros((size[1],size[0],3),dtype=np.float32)
    for path in files:
        im=read(path,size)
        for y in range(0,size[1],128):
            accum[y:y+128]+=linear[im[y:y+128]]
    out=np.empty_like(im)
    for y in range(0,size[1],128):
        out[y:y+128]=srgb(accum[y:y+128]/len(files))
    return out

def develop(take,dest,samples,proof=False,size=None):
    if not size:size=(1920,1080) if proof else (3840,2160)
    frames=defaultdict(list)
    for frame,instant,name,reset in shot.schedule(proof,samples):
        frames[frame].append(take/name)
    missing=[path.name for group in frames.values() for path in group if not path.is_file()]
    if missing:raise FileNotFoundError(str(len(missing))+' missing captures, first '+missing[0])
    dest.mkdir(parents=True,exist_ok=False)
    rows=[]
    stamps=set()
    sheet=Image.new('RGB',(4*384,4*216))
    for frame,paths in frames.items():
        im=resolve(paths,size)
        digest=hashlib.sha256(im).hexdigest()
        if digest in stamps:raise ValueError('duplicated image data at frame '+str(frame))
        stamps.add(digest)
        photo=Image.fromarray(im)
        photo.save(dest/('frame%04d.png'%frame),compress_level=2)
        small=photo.resize((384,216),getattr(Image,'Resampling',Image).LANCZOS)
        if frame in shot.PROOFS:
            n=shot.PROOFS.index(frame)
            sheet.paste(small,(n%4*384,n//4*216))
        v=np.asarray(small.convert('L'))
        if np.ptp(v)<4:raise ValueError('flat frame '+str(frame))
        rows.append(dict(frame=frame,cut=frame in shot.CUTS,sha256=digest,
                         median=float(np.median(v)),high=float(np.percentile(v,99.9)),
                         clip=float(np.mean(v>=254)),black=float(np.mean(v<=2))))
    sheet.save(dest/'review.jpg',quality=95)
    (dest/'levels.json').write_text(json.dumps(rows,indent=2))
    print('RESOLVE_OK',len(rows),sum(map(len,frames.values())),size)
    return rows

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('take',type=Path)
    parser.add_argument('dest',type=Path)
    parser.add_argument('--proof',action='store_true')
    parser.add_argument('--samples',type=int,choices=[1,3],default=1)
    args=parser.parse_args()
    develop(args.take,args.dest,args.samples,args.proof)
