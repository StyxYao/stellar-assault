"""Optional Chrome single-file edition for sending by chat. Keep MP3s for the release."""
from pathlib import Path
import argparse,base64,json,subprocess,zipfile
parser=argparse.ArgumentParser()
parser.add_argument('--chat',action='store_true',help='Build the smaller Feishu edition in build/')
chat=parser.parse_args().chat
src=Path('release/Stellar-Assault-3D.html').read_bytes()
prefix,rest=src.split(b'const ASSETS=',1)
assets,js=rest.split(b';\n',1)
data=json.loads(assets)
for k in ('irisFilm27','inbound26','safe26','lost26'):data.pop(k,None)
data.pop('rollcall23',None)
for i in range(5):data.pop(f'contact{i}',None)
data.pop('kiln24Film',None)
data.pop('cover23',None)
data.pop('reef21', None)
data.pop('cover21', None)
data.pop('salvo20',None)
data.pop('cover20',None)
data.pop('flyby18',None)
data.pop('depart18',None)
for key in sorted(data):
    if not key.startswith('bgm-') or key=='bgm-menu-m': continue
    track=Path('classic/assets/audio',key+'.mp3')
    if key.startswith('bgm-encore') or key=='bgm-dawn44': track=Path('build/site',key+'.mp3')
    output=Path('build',key+('-chat.opus' if chat else '.opus'))
    if not output.exists() or output.stat().st_mtime < track.stat().st_mtime:
        subprocess.run(['ffmpeg','-y','-v','error','-i',str(track),'-vn','-map_metadata','-1','-ac','2','-c:a','libopus','-b:a','36k' if chat else '56k','-vbr','constrained',str(output)],check=True)
    data[key]='data:audio/ogg;base64,'+base64.b64encode(output.read_bytes()).decode()
page=prefix+b'const ASSETS='+json.dumps(data,separators=(',',':')).encode()+b';\n'+js
Path('build/Chat.html' if chat else 'build/Chrome.html').write_bytes(page)
dest=Path('build/Stellar-Assault-Alpha45.2-Chat.zip' if chat else 'release/Stellar-Assault-Alpha45.2-Chrome.zip')
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('Stellar-Assault-Alpha45.2.html',page)
    for name in ['LICENSE','Orbitron-OFL.txt','Rajdhani-OFL.txt','THIRD_PARTY_NOTICES.md']:
        z.write(Path('build/site',name),name)
with zipfile.ZipFile(dest) as z: assert not z.testzip()
print(dest,dest.stat().st_size)
