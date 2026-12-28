"""Finalize the three story clips from a UE render directory or three 1080p rushes."""
from pathlib import Path
import subprocess as sp, sys
root=Path(sys.argv[1])
dest=Path(sys.argv[2])
dest.mkdir(parents=True,exist_ok=True)
ff=['ffmpeg','-hide_banner','-v','error','-y']
encode=['-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-maxrate','16M','-bufsize','16M','-movflags','+faststart']
if (root/'shot0000.png').exists():
    for start,n,name in [(0,96,'inbound26'),(96,72,'safe26'),(168,72,'lost26')]:
        sp.run(ff+['-framerate','24','-start_number',str(start),'-i',str(root/'shot%04d.png'),'-frames:v',str(n),'-vf','scale=1920:1080:flags=lanczos:out_color_matrix=bt709,format=yuv420p']+encode+[str(root/(name+'.mp4'))],check=True)
assert root.resolve()!=dest.resolve()
for name in ['inbound26.mp4','safe26.mp4']:
    (dest/name).write_bytes((root/name).read_bytes())
# Start both endings on the same flight path. Cut to the damaged hull two frames before peak light.
sp.run(ff+['-i',str(root/'safe26.mp4'),'-i',str(root/'lost26.mp4'),'-filter_complex',
    '[0:v]trim=end_frame=16,setpts=PTS-STARTPTS[a];[1:v]trim=start_frame=16,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0,fps=24[v]','-map','[v]']+encode+[str(dest/'lost26.mp4')],check=True)
for name,frames in [('inbound26',96),('safe26',72),('lost26',72)]:
    info=sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,nb_frames,r_frame_rate','-of','csv=p=0',str(dest/(name+'.mp4'))],text=True)
    assert info.strip()==f'1920,1080,24/1,{frames}',info
