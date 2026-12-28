"""Encode the two Iris27 shots from a full UE take. Existing movies stay intact."""
import subprocess,sys,struct
from pathlib import Path
def conform(take,out):
    if not take.is_dir() or len(list(take.glob('shot????.png')))!=180:
        raise ValueError('Expected a complete 180 frame take')
    out.mkdir(exist_ok=True,parents=True)
    for j in range(180):
        with (take/f'shot{j:04d}.png').open('rb') as f:
            hdr=f.read(24)
        if hdr[:8]!=b'\x89PNG\r\n\x1a\n' or struct.unpack('>II',hdr[16:])!=(3840,2160):
            raise ValueError(f'Expected 3840x2160 PNG at frame {j}')
    for start,n,name in [(0,84,'contact2.mp4'),(84,96,'iris27.mp4')]:
        subprocess.run(['ffmpeg','-v','error','-n','-framerate','24','-start_number',str(start),
            '-i',str(take/'shot%04d.png'),'-frames:v',str(n),
            '-vf','scale=1920:1080:flags=lanczos:out_color_matrix=bt709,format=yuv420p',
            '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
            '-c:v','libx264','-crf','16','-preset','medium','-threads','9','-maxrate','16M',
            '-bufsize','16M','-movflags','+faststart',str(out/name)],check=True)
if __name__=='__main__':
    if len(sys.argv)!=3:sys.exit('Usage: conform27.py TAKE_DIR EMPTY_OUTPUT_DIR')
    conform(Path(sys.argv[1]),Path(sys.argv[2]))
