"""Generate the original dress, walnut and lacquer artwork used by Lullaby's props."""
import math
import random
import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "art"
SIZE = 384

def png(name, shader):
    rng = random.Random(38295)
    rows = bytearray()
    for y in range(SIZE):
        rows.append(0)
        for x in range(SIZE):
            rgb = shader(x / SIZE, y / SIZE, x, y, rng.random() - .5)
            rows.extend(min(255, max(0, round(channel))) for channel in rgb)

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

    OUT.mkdir(parents=True, exist_ok=True)
    header = struct.pack(">IIBBBBB", SIZE, SIZE, 8, 2, 0, 0, 0)
    (OUT / (name + ".png")).write_bytes(
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) +
        chunk(b"IDAT", zlib.compress(rows, 8)) + chunk(b"IEND", b"")
    )

def cloth(u, v, x, y, grain):
    broad = math.sin(u * 17 + math.sin(v * 15)) * math.cos(v * 22 + math.sin(u * 17))
    smudge = max(0, math.sin(u * 28 - 7 * v) * math.cos(v * 19 + u * 3) - .24)
    dirt = 34 * v**3 + 22 * smudge
    weave = (3 if x % 3 == 0 else -1) + (3 if y % 4 == 0 else -1)
    value = 219 + broad * 10 + weave + grain * 13 - dirt
    return value + 3, value - 5, value - 23

def wood(u, v, x, y, grain):
    wav = math.sin(v * 21 + u * 3) * .025 + math.sin(v * 8 - 4 * u) * .019
    fibers = math.sin((u + wav) * 420) * 5 + math.sin((u + wav) * 1100) * 4
    bands = math.sin((u + wav) * 33) * 11 + math.sin((u + wav) * 72) * 7
    age = 9 * math.sin(v * 13 + u * 3)
    value = fibers + bands + age + grain * 11
    return 97 + value, 57 + value * .75, 37 + value * .53

def lacquer(u, v, x, y, grain):
    sag = 8 * math.sin(u * 46 + math.sin(v * 10)) * math.cos(v * 13)
    scuff = 3 * math.sin(u * 890 + v * 12)
    value = sag + scuff + 8 * grain
    return 28 + value * .65, 42 + value, 67 + value * 1.25

png("lullaby-aged-linen", cloth)
png("lullaby-walnut", wood)
png("lullaby-indigo-lacquer", lacquer)
