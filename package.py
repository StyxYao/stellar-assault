from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256

def package(kind, paths):
    dest=Path('release/Stellar-Assault-Alpha15-'+kind+'.zip')
    with ZipFile(dest,'w',ZIP_DEFLATED,compresslevel=6) as out:
        for p in map(Path,paths):
            assert p.exists(),p
            for file in (sorted(p.rglob('*')) if p.is_dir() else [p]):
                if file.as_posix()!='src/heritage.js' and file.is_file() and (file.name=='.gitignore' or not file.name.startswith('.')):
                    out.write(file,'Stellar-Assault-3D/'+str(file))
        if kind=='Source':
            for i in range(1,4):
                name=f'bgm-encore{i}.mp3'
                if name in allowed:
                    out.write(site/name,f'Stellar-Assault-3D/art/encore/stage{i}.mp3')
    with ZipFile(dest) as z:
        assert not z.testzip()
        print(kind,len(z.namelist()),dest.stat().st_size,sha256(dest.read_bytes()).hexdigest())
site=Path('build/site')
dest=Path('release/Stellar-Assault-Alpha15-Web.zip')
music=['m','a','b','c','menu-singularity','stage4','stage5','boss2','boss3','boss4','boss5','ending-kaleidoscope']
allowed={'index.html','bgm-menu-m.mp3','THIRD_PARTY_NOTICES.md','LICENSE','Orbitron-OFL.txt','Rajdhani-OFL.txt'}
allowed.update(f'{name}.jpg' for name in [*range(5),'cast','bay'])
allowed.update('bgm-'+name+'.mp3' for name in music)
allowed.update(f'bgm-encore{i}.mp3' for i in range(1,4) if any(Path(f'art/encore/stage{i}.{ext}').exists() for ext in ['wav','mp3']))
actual={p.name for p in site.iterdir() if not p.name.startswith('.')}
if actual!=allowed:
    raise ValueError(f'Check build/site and rebuild before packaging: {actual ^ allowed}')
with ZipFile(dest,'w',ZIP_DEFLATED,compresslevel=6) as out:
    for p in sorted(site.iterdir()):
        if p.is_file() and not p.name.startswith('.'):
            assert p.stat().st_size <= 25*1024**2
            out.write(p,p.name)
with ZipFile(dest) as z:
    assert z.testzip() is None and 'index.html' in z.namelist() and len(z.namelist()) <= 1000
    assert z.read('index.html')==(site/'index.html').read_bytes()
    print('Web',len(z.namelist()),dest.stat().st_size,sha256(dest.read_bytes()).hexdigest())
base=['release/Stellar-Assault-Alpha14-Suno.txt','README.md','DEPLOY.md','lan.mjs','lobby.mjs','Start-Mac.command','Start-Windows.cmd','vendor','classic/THIRD_PARTY_NOTICES.md','node_modules/three/LICENSE','node_modules/ws','art/Orbitron-OFL.txt','art/Rajdhani-OFL.txt']
package('Handoff',['docs/NAMELESS-MASS.md','voice/演绎交接.md','voice/lines.jsonl','HANDOFF-DEEPSEEK.md'])
package('Play',base+['release/Stellar-Assault-3D.html'])
forge=['forge/Parallax.blend','art/orbit.hdr','forge/lighting.mjs','forge/workshop.py','art/foundry.bin','qa/foundry.jpg']
package('Blender',forge+['forge/README.md'])
shots=list(Path('qa').glob('control-*.jpg'))+list(Path('qa').glob('shot[0-9]-*.jpg'))
package('Source',[p for p in base if not p.startswith('node_modules/')]+['MAINTENANCE.md','docs/MECHANICS_DIFF_2D_3D.md']+forge+shots+['docs/NAMELESS-MASS.md','voice/演绎交接.md','voice/lines.jsonl','forge/compact.py','forge/voice.mjs','art/cues','art/encore/README.md','forge/conform.py','forge/README.md','HANDOFF-DEEPSEEK.md','.gitignore','qa/music-audit.py','build.mjs','package.py','src','package.json','package-lock.json','classic/src','classic/VERSION','classic/assets/fonts','art/cast.png','art/cast-prompt.txt','art/prompts.json','art/bay.png']+list(Path('art').glob('sky*.png'))+list(Path('art').glob('boss_*.png'))+[Path('art/b5_entity.png')]+list(Path('qa').glob('*.mjs'))+[p for p in Path('classic/assets/audio').glob('*.mp3') if not p.name.startswith('bgm-')]+['classic/assets/audio/bgm-'+s+'.mp3' for s in music])
