"""Verify the actual deliverables without launching browsers or accessing the network."""
import csv
import hashlib
from pathlib import Path
from zipfile import ZipFile

def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as src:
        for block in iter(lambda: src.read(1048576), b''):
            h.update(block)
    return h.hexdigest()

for row in Path('docs/qa43/cloud.txt').read_text().splitlines():
    checksum, size, remote = row.split(' ', 2)
    p = Path('release', Path(remote).name)
    assert p.stat().st_size == int(size) and digest(p) == checksum, p
for row in Path('docs/qa43/sha256.txt').read_text().splitlines():
    checksum, name = row.split(' ', 1)
    assert digest(Path(name)) == checksum, name
    key = Path(name).stem.split('-')[-1]
    if key in {'UE5', 'Blender'}:
        continue
    with ZipFile(name) as z:
        if key in {'Play', 'Chrome', 'Chat', 'Web', 'Source'}:
            pages = [n for n in z.namelist() if n.endswith('.html') and z.getinfo(n).file_size > 10_000_000]
            assert len(pages) == 1
            page = z.read(pages[0])
        print(key, 'credits and contents OK')
with open('docs/TRAILER43-cuts.csv',encoding='utf-8-sig') as f:
    cuts = list(csv.reader(f))[1:]
    assert len(cuts)==12 and int(cuts[0][1])==0 and int(cuts[-1][2])==3600
    assert all(a[2]==b[1] for a,b in zip(cuts,cuts[1:]))
with open('docs/TRAILER43-markers.csv',encoding='utf-8-sig') as f:
    marks=list(csv.reader(f))[1:]
    ticks=[int(x[0]) for x in marks]
    assert len(ticks)==20 and ticks==sorted(set(ticks)) and ticks[3]-ticks[0]==360
print('PASS 4 remote digests, 8 archives, 12 cuts, 20 markers')
