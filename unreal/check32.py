"""Offline atlas checks. Does not launch UE or verify imports on the GPU."""
import ast
from pathlib import Path
from PIL import Image, ImageStat

root = Path(__file__).resolve().parent
ast.parse((root/'Content/Python/optical32.py').read_text())
assert '|optical32)' in (root/'flight.sh').read_text()
with Image.open(root/'DockAssets/T_Optical32.png') as img:
    assert img.size == (4096, 2048)
    rgb = img.convert('RGB')
energy = []
for j in range(64):
    x, y = (j % 8) * 512, (j // 8) * 256
    cell = rgb.crop((x, y, x+512, y+256))
    bounds = cell.getbbox()
    if j in (30, 31, 61, 62, 63):
        assert not bounds, j
    else:
        assert bounds, j
        assert all(v >= 2 for v in (bounds[0], bounds[1], 512-bounds[2], 256-bounds[3]))
    energy.append(sum(ImageStat.Stat(cell).sum))
assert energy[2] > energy[12] and energy[32] > energy[48] > energy[63]
assert min(rgb.getpixel((256, 1152))) > 245
print('PASS Optical32 offline 64 cells, black gutters, two attacks, success core and tail')

# Execute only the UV math with numbers, without importing the Unreal module.
import math
source = ast.parse((root/'Content/Python/optical32.py').read_text())
uv_fn = next(f for f in source.body if isinstance(f, ast.FunctionDef) and f.name == 'atlas_uv')
ns = {}
exec(compile(ast.Module(body=[uv_fn], type_ignores=[]), 'atlas-uv', 'exec'), ns)
def numeric(kind, x, y, *args, **props):
    if kind == 'Floor': return math.floor(args[0])
    if kind == 'Constant': return props['r']
    if kind == 'Frac': return args[0] % 1
    if kind == 'AppendVector': return args
    if kind == 'Add': return tuple(a+b for a,b in zip(*args))
    if kind == 'Multiply':
        a,b = args
        return tuple(v*b for v in a) if isinstance(a, tuple) else a*b
    raise ValueError(kind)
for i in range(64):
    for u,v in ((0,0),(.5,.5),(1,1),(.125,.75)):
        assert ns['atlas_uv'](numeric,i+.25,(u,v)) == ((i%8+u)/8,(i//8+v)/8)
print('PASS 256 UV samples on material formula (offline)')
