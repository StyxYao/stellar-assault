"""Bake seamless carbon armour with NumPy, SciPy and Pillow.

The web archive retains its original path and RGXY layout. The two 2K masters
are for manual UE import only. Never overwrite assets in an existing UE dock.
"""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter

root = Path(__file__).resolve().parents[1]
dest = root / 'forge/Carbon19'
dest.mkdir(exist_ok=True)
size = 2048
rng = np.random.default_rng(1919)
v, u = (np.indices((size, size), dtype=np.float32) + .5) / size


def smooth(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def gauss(x):
    return np.exp(-x*x)


# Seven pitches by eight staggered rows, with the small aspect correction
# confined to the tile border period. Both cosets wrap onto themselves.
x = u * 7
y = v * 4
odd = (x - np.round(x))**2 + 3*(y - np.round(y))**2 > (x % 1 - .5)**2 + 3*(y % 1 - .5)**2
ix, iy = np.rint(x - odd*.5).astype('i'), np.rint(y - odd*.5).astype('i')
dx, dy = np.abs(x - ix - odd*.5), np.abs(y - iy - odd*.5)
edge = (.5 - np.maximum(dx, .5*dx + 1.5*dy)).astype('f')
cell = rng.uniform(-1, 1, (8, 7)).astype('f')[(iy*2+odd) % 8, ix % 7]
resin = 1 - smooth(.007, .031, edge)
lip = gauss((edge - .042) / .014)
border = 1 - smooth(.055, .082, edge)
# Alternating two-over-two bundles. Integer diagonal frequencies are multiples
# of four so the over/under phase survives both axes of texture repetition.
a, b = (u + v) * 32, (u - v) * 32
warp = ((np.floor(a) - np.floor(b)) % 4) < 2
thread = np.where(warp, a, b)
crown = np.sin(np.pi * (thread % 1))**.65
glint = np.cos(2*np.pi*(thread*4 + .07*np.sin(2*np.pi*(u*4+v*8))))
weave = (1-border) * ((crown-.66)*.21 + np.where(warp, .054, -.054) + .028*glint)
noise = rng.standard_normal((size, size), dtype=np.float32)
height = -1.62*resin + .52*lip + .25*border + 1.5*weave
albedo = .856 + .044*cell + weave - .55*resin + .172*lip - .07*border + .013*noise
roughness = .739 + .069*cell - .82*weave + .224*resin - .312*lip + .026*noise
metal = .96 - .47*resin + .044*lip - .06*border


def pack(*channels):
    return (np.clip(np.stack(channels, -1), 0, 1)*255 + .5).astype('uint8')


def normal(field, strength):
    sm = gaussian_filter(field, .72, mode='wrap')
    a, b = [strength*(np.roll(sm, 1, i) - np.roll(sm, -1, i)) for i in (1, 0)]
    w = .5 / np.sqrt(1 + a*a + b*b)
    return .5 + a*w, .5 + b*w, .5 + w


def web(field):
    return field.reshape(512, 4, 512, 4).mean(axis=(1, 3))


# UE uses DirectX tangent space. OpenGL needs inverted green for this bake.
nx, ny, nz = normal(height, .92)
Image.fromarray(pack(nx, ny, nz)).save(dest / 'Armor_N.png')
Image.fromarray(pack(albedo, roughness, metal)).save(dest / 'Armor_Masks.png')
nx, ny, _ = normal(web(height), .52)
pack(web(albedo), web(roughness), nx, 1-ny).tofile(root / 'art/armor18.bin')
