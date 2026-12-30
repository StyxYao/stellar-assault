"""Bundle the user-facing local review player without dev logs or source."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path("docs/qa45")
dest = Path("release/Stellar-Assault-Alpha45.2-Review.zip")
files = [root / k for k in ("index.html","bilingual.svg","Hangar.mp4","menu-1440-menu.jpg","report.md","montage.jpg","cloud.txt","Preview.json","Trailer.json")]
shots = sorted((root / "scenes").glob("shot-*.mp4"))
frames = sorted((root / "scenes").glob("hit-*.jpg"))
assert len(shots) == 5 and len(frames) == 10
with ZipFile(dest, "w", ZIP_DEFLATED, compresslevel=2) as z:
    for p in files + shots + frames:
        z.write(p, p.relative_to(root))
with ZipFile(dest) as z:
    assert z.testzip() is None
    assert len(z.namelist()) == len(set(z.namelist())) == 24
print(dest, dest.stat().st_size)
