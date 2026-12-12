"""Generate the factory's embedded surface textures using the standard library."""
import math
from pathlib import Path
import runpy

# Reuse the project's procedural texture sampling and PNG encoder.
common = runpy.run_path(str(Path(__file__).with_name('cottage-surface-textures.py')))
noise, hash2, chunk = (common[name] for name in ('noise', 'hash2', 'chunk'))
struct, zlib = (common[name] for name in ('struct', 'zlib'))
SIZE = 256
OUT = Path(__file__).resolve().parents[2] / 'art'


def bake(name, sample):
    rows = bytearray()
    for y in range(SIZE):
        rows.append(0)
        for x in range(SIZE):
            rows.extend(max(0, min(255, round(c))) for c in sample(x, y))
    header = struct.pack('>IIBBBBB', SIZE, SIZE, 8, 2, 0, 0, 0)
    (OUT / f'toy-factory-{name}.png').write_bytes(
        b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',header)
        +chunk(b'IDAT',zlib.compress(rows,9))+chunk(b'IEND',b'')
    )


def concrete(x, y):
    dust = 42 * (noise(x/46,y/34,22)-.5) + 31 * (noise(x/12,y/13,31)-.5)
    fleck = 18 * (hash2(x,y,3)-.5)
    stain = -27 * max(0,noise(x/34,y/52,51)-.48)
    return tuple(c+dust+fleck+stain for c in (100,104,102))


def painted_brick(x, y):
    row, r = divmod(y, 32)
    col, c = divmod(x+(row%2)*32, 64)
    wear = hash2(col,row,10)*17+noise(x/8,y/8,25)*13+hash2(x,y,25)*10
    if r<3 or c<3:
        return (57+wear*.5,61+wear*.5,64+wear*.5)
    drift = noise(x/46,y/59,28)
    return (65+wear+drift*15,74+wear+drift*16,79+wear+drift*16)


def metal(x, y):
    grain = 21*(noise(x/107,y/2.7,76)-.5)+17*(hash2(x,y,18)-.5)
    rust = max(0,noise(x/21,y/28,41)*.68+noise(x/7,y/9,42)*.32-.56)*1.7
    return (105+grain+55*rust,113+grain-38*rust,115+grain-72*rust)


def rubber(x, y):
    grain = 17*(hash2(x,y,79)-.5)+20*(noise(x/29,y/21,81)-.5)
    channel = -9 if (x-y//3)%31<3 else 0
    return tuple(c+grain+channel for c in (63,66,67))


def plush(x, y):
    fuzz = 33*(hash2(x,y,84)-.5) + 22*(noise(x/9,y/5,85)-.5)
    return tuple(c+fuzz for c in (148,103,66))


OUT.mkdir(parents=True, exist_ok=True)
for key, sample in [('concrete',concrete),('painted-brick',painted_brick),
                    ('metal',metal),('rubber',rubber),('plush',plush)]:
    bake(key,sample)
