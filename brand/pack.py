from pathlib import Path
import struct,json,subprocess,zipfile
import xml.etree.ElementTree as XML
root=Path('brand/export')
work=Path('build/brand')
movie=work/'Stellar-Assault-Ident.mp4'
info=json.loads(subprocess.check_output(['ffprobe','-loglevel','error','-of','json','-count_frames','-show_streams',movie]))['streams']
assert len(info)==1 and info[0]['nb_read_frames']=='360' and info[0]['r_frame_rate']=='60/1' and info[0]['width']==1920
sizes=[16,32,48,64,128,256]
def ico():
 entries,blocks=[],[]
 off=6+16*len(sizes)
 for w in sizes:
  b=(root/f'icons/{w}.png').read_bytes()
  entries.append(struct.pack('<BBBBHHII',w%256,w%256,0,0,1,32,len(b),off))
  off+=len(b)
  blocks.append(b)
 return struct.pack('<HHH',0,1,len(sizes))+b''.join(entries+blocks)
(root/'icons/favicon.ico').write_bytes(ico())
svgs=list(root.glob('*/*.svg'))
assert len(svgs)==50
for f in svgs:
 xml=XML.parse(f)
 assert all(n.tag.split('}')[-1] not in ('text','script','image','foreignObject') for n in xml.iter())
 px=(root/'png'/f.relative_to(root).with_suffix('.png')).read_bytes()
 assert px[25]==6 and struct.unpack('>I',px[16:20])[0]>=256
print('50 SVG masters and 50 matched RGBA files')
dest=Path('release/Stellar-Assault-Identity-01.zip')
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
 z.write('brand/README.md','README.md')
 for f in sorted(root.rglob('*')):
  if f.is_file() and f.suffix in {'.svg','.png','.ico'}:z.write(f,str(f.relative_to(root)))
 for f in sorted(Path('brand').iterdir()):
  if f.is_file() and f.suffix in {'.mjs','.css','.py','.md'}:z.write(f)
 for f in [work/'Identity-2.jpg',*sorted(work.glob('Title-*.jpg')),*sorted(work.glob('menu-*.jpg'))]:
  z.write(f,'preview/'+f.name)
 z.write(movie,'motion/'+movie.name)
for f in [dest]:
 with zipfile.ZipFile(f) as z:
  assert not z.testzip() and len(z.namelist())==len(set(z.namelist()))
  assert f.stat().st_size<30*1024*1024
  print(f,len(z.namelist()),f.stat().st_size)
