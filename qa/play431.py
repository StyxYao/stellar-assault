"""Verify the local player archive and create a launcher smoke-test folder."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import sys

root = Path('release')
pack = root / 'Stellar-Assault-Alpha45.1-Play.zip'
game = root / 'Stellar-Assault-3D.html'
prefix = 'Stellar-Assault-3D/'
with ZipFile(pack) as z:
    assert z.testzip() is None
    files = z.namelist()
    assert len(set(files)) == len(files)
    for name in files:
        if name.startswith(prefix):
            relative = Path(name.removeprefix(prefix))
            assert '..' not in relative.parts and not relative.is_absolute()
            assert z.read(name) == relative.read_bytes(), relative
        else:
            assert name in ['00-启动游戏.html', '00-启动说明.txt']
    assert (prefix + str(game)) in z.read('00-启动游戏.html').decode()
    note = z.read('00-启动说明.txt').decode('utf-8-sig')
    assert all(x in note for x in ['Alpha 45.1', '晶谷', '高线'])
    assert all(x in game.read_bytes() for x in [b'relay431', b'detour431', b'spool44', b'tear44', b'latch44'])
    assert b'probe431' not in game.read_bytes()
    if '--extract' in sys.argv:
        z.extractall('build/verify431')
    print('Verified', len(files), 'entries, launcher, guide, credits and release bytes')
for item in [game,pack]:
    print(sha256(item.read_bytes()).hexdigest(), item)
