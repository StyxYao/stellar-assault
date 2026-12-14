"""Optional Chrome single-file edition for sending by chat. Keep MP3s for the release."""
from pathlib import Path
import base64,json,subprocess,zipfile
src=Path('release/Stellar-Assault-3D.html').read_bytes()
prefix,rest=src.split(b'const ASSETS=',1)
assets,js=rest.split(b';\n',1)
data=json.loads(assets)
for key in sorted(data):
    if not key.startswith('bgm-') or key=='bgm-menu-m': continue
    track=Path('classic/assets/audio',key+'.mp3')
    if key.startswith('bgm-encore'): track=Path('build/site',key+'.mp3')
    output=Path('build',key+'.opus')
    if not output.exists() or output.stat().st_mtime < track.stat().st_mtime:
        subprocess.run(['ffmpeg','-y','-v','error','-i',str(track),'-vn','-map_metadata','-1','-ac','2','-c:a','libopus','-b:a','56k','-vbr','constrained',str(output)],check=True)
    data[key]='data:audio/ogg;base64,'+base64.b64encode(output.read_bytes()).decode()
page=prefix+b'const ASSETS='+json.dumps(data,separators=(',',':')).encode()+b';\n'+js
Path('build/Chrome.html').write_bytes(page)
dest=Path('release/Stellar-Assault-Alpha14-Encore-Menu.zip')
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('Stellar-Assault-Alpha14-Encore.html',page)
    for name in ['LICENSE','Orbitron-OFL.txt','Rajdhani-OFL.txt','THIRD_PARTY_NOTICES.md']:
        z.write(Path('build/site',name),name)
with zipfile.ZipFile(dest) as z: assert not z.testzip()
print(dest,dest.stat().st_size)
