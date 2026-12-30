from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256

import argparse
parser = argparse.ArgumentParser()
parser.add_argument('--docs-only', action='store_true', help='Refresh Handoff and Source without modifying player downloads')
parser.add_argument('--play-only', action='store_true', help='Build and verify only the desktop player archive')
parser.add_argument('--web-only', action='store_true',help='Package the current site without changing player archives')
args = parser.parse_args()
docs_only = args.docs_only
if sum((docs_only,args.play_only,args.web_only))>1:
    parser.error('choose only one packaging mode')

def package(kind, paths):
    if args.play_only and kind != 'Play':
        return
    if docs_only and kind not in {'Source', 'Handoff'}:
        return
    dest=Path('release/Stellar-Assault-Alpha45.2-'+kind+'.zip')
    with ZipFile(dest,'w',ZIP_DEFLATED,compresslevel=6) as out:
        for p in map(Path,paths):
            assert p.exists(),p
            for file in (sorted(p.rglob('*')) if p.is_dir() else [p]):
                if file.as_posix()!='src/heritage.js' and file.is_file() and not file.is_symlink() and file.suffix not in ('.pyc','.log','.tmp') and (file.name=='.gitignore' or not file.name.startswith('.')):
                    out.write(file,'Stellar-Assault-3D/'+str(file))
        if kind in ('Play','Source'):
            page='Stellar-Assault-3D/release/Stellar-Assault-3D.html'
            if kind=='Source':
                out.write('release/Stellar-Assault-3D.html',page)
            entry=f'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>星海强袭 3D</title><meta http-equiv="refresh" content="0;url=./{page}"><body style="background:#050c18;color:white;font:20px system-ui;text-align:center;padding-top:30vh"><a style="color:#8ef" href="./{page}">启动星海强袭 3D</a><p>请先解压整个文件夹，再用桌面 Chrome 打开。</p></body></html>'
            out.writestr('00-启动游戏.html',entry)
            note='完整解压后，用电脑 Chrome 打开同目录的 00-启动游戏.html。也可进入 Stellar-Assault-3D → release，直接打开 Stellar-Assault-3D.html。单机不用安装 Node.js。'
            note+='\r\n进入「飞行学院 → 回响突入」直接看五机合击，或选「终章演练」从晶核战开始。练翻滚请选择「蓝光校准」。'
            note+='\r\n进入「飞行学院 → 航迹影院 → 目击记录」观看五段现场通信。主线在战斗第 47、126、164、47、250 秒出现。请开启「过场与首领镜头」。空格、回车或点击画面可以跳过。'
            note+='\r\n第二关战斗计时 126 秒，副门断裂后向左飞往晶谷，向右登上高线。双人时跟随第一架仍在飞行的战机。'
            note+='\r\n飞行学院 → 航迹影院 → 现场回放，点选救援舰、轨道炮或环舰回卷。R 重看当前片段，P 暂停，Esc 返回。'
            if kind=='Source':
                note+='\r\n开发者如需重新构建，请在 Stellar-Assault-3D 目录使用 Node.js 24 和 FFmpeg，执行 npm ci 及 npm run build。'
            out.writestr('00-启动说明.txt', ('星海强袭 3D　Alpha 45.2\r\n'+note+'\r\n').encode('utf-8-sig'))
        if kind=='Source':
            for i in range(1,4):
                name=f'bgm-encore{i}.mp3'
                if name in allowed:
                    out.write(site/name,f'Stellar-Assault-3D/art/encore/stage{i}.mp3')
    with ZipFile(dest) as z:
        assert not z.testzip()
        print(kind,len(z.namelist()),dest.stat().st_size,sha256(dest.read_bytes()).hexdigest())
site=Path('build/site')
dest=Path('release/Stellar-Assault-Alpha45.2-Web.zip')
music=['m','a','b','c','menu-singularity','stage4','stage5','boss2','boss3','boss4','boss5','ending-kaleidoscope']
allowed={'iris27.mp4','inbound26.mp4','safe26.mp4','lost26.mp4','kiln24.mp4','rollcall23.mp4','reef21.mp4','salvo20.mp4','flyby18.mp4','index.html','bgm-menu-m.mp3','THIRD_PARTY_NOTICES.md','LICENSE','Orbitron-OFL.txt','Rajdhani-OFL.txt'}
allowed.update(f'contact{i}.mp4' for i in range(5))
allowed.update(f'{name}.jpg' for name in [*range(5),'cast','bay'])
allowed.update('bgm-'+name+'.mp3' for name in music)
allowed.update(f'bgm-encore{i}.mp3' for i in range(1,4) if any(Path(f'art/encore/stage{i}.{ext}').exists() for ext in ['wav','mp3']))
tracks44=[i for i in ('dawn44','encore4','encore5') if Path(f'art/encore/{i}.mp3').exists()]
allowed.update('bgm-'+i+'.mp3' for i in tracks44)
actual={p.name for p in site.iterdir() if not p.name.startswith('.')}
if actual!=allowed:
    raise ValueError(f'Check build/site and rebuild before packaging: {actual ^ allowed}')
if not docs_only and not args.play_only:
    with ZipFile(dest,'w',ZIP_DEFLATED,compresslevel=6) as out:
        for p in sorted(site.iterdir()):
            if p.is_file() and not p.name.startswith('.'):
                assert p.stat().st_size <= 25*1024**2
                out.write(p,p.name)
    with ZipFile(dest) as z:
        assert z.testzip() is None and 'index.html' in z.namelist() and len(z.namelist()) <= 1000
        assert z.read('index.html')==(site/'index.html').read_bytes()
        print('Web',len(z.namelist()),dest.stat().st_size,sha256(dest.read_bytes()).hexdigest())
if args.web_only:
    raise SystemExit(0)
base=['art/foley44/CREDITS.md','docs/SUNO44.md','release/Stellar-Assault-Alpha14-Suno.txt','README.md','DEPLOY.md','lan.mjs','lobby.mjs','Start-Mac.command','Start-Windows.cmd','vendor','classic/THIRD_PARTY_NOTICES.md','node_modules/three/LICENSE','node_modules/ws','art/Orbitron-OFL.txt','art/Rajdhani-OFL.txt']
evidence44=sorted(p for p in Path('docs/qa44').glob('*') if p.suffix in {'.jpg','.json'})
qa43=['docs/TRAILER43.md','docs/TRAILER43-cuts.csv','docs/TRAILER43-markers.csv']+sorted(p for p in Path('docs/qa43').glob('*') if p.is_file() and p.suffix in {'.txt','.mp3','.jpg','.html','.py','.mjs','.csv','.json','.md','.mp4'} and p.name not in {'sha256.txt','cloud.txt'})
package('Handoff',['docs/qa45']+evidence44+['docs/SUNO44.md','art/foley44/CREDITS.md','docs/qa44/report.md']+qa43+['MAINTENANCE.md','docs/qa32/verification.txt','docs/qa32/soak-final.txt','unreal/README.md','docs/UE5-CLOUD.md','docs/NAMELESS-MASS.md','voice/演绎交接.md','voice/lines.jsonl','HANDOFF-DEEPSEEK.md'])
package('Play',base+['release/Stellar-Assault-3D.html'])
if args.play_only:
    raise SystemExit(0)
emitter=sorted(Path('docs/qa32').glob('Emitter-*.jpg'))
assert len(emitter)==4
forge=['forge/Optical32.blend','forge/rig32.py','forge/optical32.mjs','forge/Pulse31.glb','forge/Pulse31.pipe','forge/pulse31.py','forge/Pulse31.blend','art/pulse31.bin','forge/Strata30.glb','forge/strata30.pipe','forge/strata30.py','forge/Strata30.blend','art/strata30.bin','forge/Corona29.glb','forge/corona29.pipe','forge/corona29.py','forge/Corona29.blend','art/corona29.bin','forge/Lock28.blend','forge/lock28.py','art/lock28.bin','forge/iris27.py','forge/Iris27.blend','art/iris27.bin','forge/Spire26.blend','forge/spire26.py','art/spire26.bin','forge/nozzle26.py','forge/Nozzle26.blend','art/nozzle26.bin','forge/ark26.py','forge/Ark26.blend','art/ark26.bin','forge/kiln24.py','forge/Kiln24.blend','art/kiln24.bin','forge/relay23.py','forge/Relay23.blend','art/relay23.bin','forge/lantern23.py','forge/Lantern23.blend','art/lantern23.bin','forge/meridian22.py','forge/Meridian22.blend','art/meridian22.bin','forge/Reef21.blend','forge/fulgur21.py','forge/Dart20.blend','forge/dart20.py','art/dart20.bin','forge/Carbon19','forge/vector18.py','forge/Vector18.blend','forge/surface18.py','forge/dock18.py','art/vector18.bin','art/armor18.bin','forge/check17.py','forge/extract17.mjs','forge/Station17.blend','forge/station17.py','forge/export17.py','art/station17.bin','forge/Parallax.blend','art/orbit.hdr','forge/lighting.mjs','forge/workshop.py','art/foundry.bin','qa/foundry.jpg']
trial=['unreal/check32.py','unreal/Content/Python/optical32.py','unreal/check31.py','unreal/Content/Python/pulse31.py','unreal/check30.py','unreal/Content/Python/strike30.py','unreal/Content/Python/strata30.py','unreal/Content/Python/corona29.py','unreal/Content/Corona29','unreal/conform27.py','unreal/Content/Python/iris27.py','unreal/Content/Iris27','unreal/conform26.py','unreal/Content/Python/ark26.py','unreal/Content/Ark26','unreal/Content/Python/arrival25.py','unreal/Content/Arrival25','unreal/Content/Python/kiln24.py','unreal/Content/Lantern23','unreal/Content/Kiln24','unreal/score23.m4a','unreal/render23.py','unreal/develop23.py','unreal/test23.py','unreal/Content/Python/choreo23.py','unreal/Content/Python/lantern23.py','unreal/verify23.py','unreal/Content/Python/reef21.py','unreal/Content/Reef21','unreal/Content/Python/salvo20.py','unreal/Content/Salvo20','unreal/verified18.sha256','unreal/orbit-check.sh','unreal/Config/DefaultEngine.ini','unreal/flight.sh','unreal/DockAssets']+sorted(Path('unreal/Content/Python').glob('*18.py'))+['unreal/StationTrial.uproject','unreal/Content/Python/stage17.py','unreal/run.sh','unreal/README.md','unreal/SourceAssets/inventory.json','unreal/SourceAssets/Station17.glb']+sorted(Path('unreal/SourceAssets').glob('*.fbx'))
cooked=[Path('unreal/Content/Orbital18')] if Path('unreal/Content/Orbital18/Approach.umap').is_file() else []
if cooked:
    if len(list(cooked[0].rglob('*.uasset')))!=60: print('Notice: UE asset count differs from the Alpha 24 snapshot')
    for row in Path('unreal/verified18.sha256').read_text().splitlines():
        h,rel=row.split('  ',1)
        if sha256((Path('unreal')/rel).read_bytes()).hexdigest()!=h: print('Modified UE asset',rel)
package('UE5',trial+cooked+emitter+['forge/Pulse31.glb','forge/Pulse31.pipe','forge/pulse31.py','forge/Strata30.glb','forge/strata30.pipe','forge/strata30.py','forge/corona29.pipe','forge/corona29.py','forge/Corona29.glb','forge/Lock28.blend','forge/lock28.py','forge/iris27.py','forge/Iris27.blend','forge/ark26.py','forge/Ark26.blend','forge/Kiln24.blend','forge/kiln24.py','forge/relay23.py','forge/Relay23.blend','forge/proof23.py','forge/validate23.py','forge/Carbon19','forge/README.md'])
master=Path('release/Stellar-Assault-Alpha45.2-Orbit-4K.mp4')
if master.is_file():
    package('Orbit4K',[master])
package('Blender',forge+emitter+['unreal/check31.py','forge/proof31.py','unreal/Content/Python/pulse31.py','unreal/DockAssets/Pulse31.fbx','unreal/DockAssets/T_Optical32.png','forge/README.md','docs/qa31/Pulse31.jpg']+([Path('build/Station17-Full.blend')] if Path('build/Station17-Full.blend').exists() else []))
shots=list(Path('qa').glob('control-*.jpg'))+list(Path('qa').glob('shot[0-9]-*.jpg'))
package('Source',['brand','forge/review45.py','forge/mix45.py','docs/qa45']+evidence44+['qa/play431.py','forge/foley44.py','forge/mix44.py','docs/qa44/report.md']+[f'art/foley44/{i}44.mp3' for i in ('tear','spool','latch')]+[f'art/encore/{i}.mp3' for i in tracks44]+qa43+['forge/review43.py','forge/cuts43.py']+['forge/preview42.py','forge/preview41.py','art/vision36.jpg','forge/gallery40.py','forge/preview40.py','forge/preview39.py','forge/preview38.py','forge/preview37.py','forge/preview36.py','forge/preview35.py','forge/preview34.py','forge/preview33.py']+[p for p in base if not p.startswith('node_modules/')]+sorted(Path('docs/qa32').glob('*.jpg'))+['docs/qa32/soak-final.txt','docs/qa32/verification.txt','docs/qa32/optics32.png','forge/preview32.py','MAINTENANCE.md','forge/proof31.py','docs/qa31/soak-final.txt','docs/qa31/Pulse31.jpg','docs/qa31/mixed390.jpg','docs/qa31/mixed844.jpg','docs/qa30/soak-final.txt','docs/qa30/battle.jpg','docs/qa30/flight.jpg','docs/UE5-CLOUD.md','docs/MECHANICS_DIFF_2D_3D.md']+['art/iris27.mp4']+forge+trial+cooked+shots+sorted(Path('art').glob('contact*.mp4'))+['art/inbound26.mp4','art/safe26.mp4','art/lost26.mp4','forge/preview31.py','forge/preview30.py','forge/proof30.py','forge/conform30.sh','docs/qa30/Strata.md','forge/preview29.py','forge/preview28.py','forge/preview27.py','forge/preview26.py','forge/preview25.py','art/kiln24.mp4','art/rollcall23.mp4','art/rollcall23.jpg','forge/show23.py','forge/mix23.py','forge/proof23.py','forge/validate23.py','art/reef21.jpg','art/reef21.mp4','forge/reef21.py','art/salvo20.jpg','art/salvo20.mp4','forge/salvo20.py','forge/preview18.py','art/depart18.jpg','art/flyby18.mp4']+['docs/NAMELESS-MASS.md','voice/演绎交接.md','voice/lines.jsonl','forge/compact.py','forge/voice.mjs','forge/reel22.py','art/cues','art/encore/README.md','forge/conform.py','forge/README.md','HANDOFF-DEEPSEEK.md','.gitignore','qa/music-audit.py','build.mjs','package.py','src','package.json','package-lock.json','classic/src','classic/VERSION','classic/assets/fonts','art/cast.png','art/captain37.png','art/cast-prompt.txt','art/prompts.json','art/bay.png']+list(Path('art').glob('sky*.png'))+list(Path('art').glob('boss_*.png'))+[Path('art/b5_entity.png')]+list(Path('qa').glob('*.mjs'))+[p for p in Path('classic/assets/audio').glob('*.mp3') if not p.name.startswith('bgm-')]+['classic/assets/audio/bgm-'+s+'.mp3' for s in music])
