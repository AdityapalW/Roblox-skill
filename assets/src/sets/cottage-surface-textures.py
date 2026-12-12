"""Bake the cottage's original surface textures with the Python standard library."""
import math
import struct
import zlib
from pathlib import Path

SIZE = 256
OUT = Path(__file__).resolve().parents[2] / "art"


def hash2(x, y, seed):
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return (n ^ (n >> 16)) / 0xffffffff


def noise(x, y, seed):
    a, b = math.floor(x), math.floor(y)
    u, v = x-a, y-b
    u, v = u*u*(3-2*u), v*v*(3-2*v)
    low = hash2(a, b, seed)*(1-u) + hash2(a+1, b, seed)*u
    high = hash2(a, b+1, seed)*(1-u) + hash2(a+1, b+1, seed)*u
    return low*(1-v) + high*v


def chunk(kind, payload):
    return (struct.pack(">I", len(payload)) + kind + payload
            + struct.pack(">I", zlib.crc32(kind + payload)))


def write(name, color, sample):
    rows = bytearray()
    for y in range(SIZE):
        rows.append(0)
        for x in range(SIZE):
            delta = sample(x, y)
            rows.extend(max(0, min(255, round(c + delta))) for c in color)
    header = struct.pack(">IIBBBBB", SIZE, SIZE, 8, 2, 0, 0, 0)
    path = OUT / f"autumn-cottage-{name}.png"
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
                     + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b""))


def oak(x, y, seed):
    warp = noise(x / 50, y / 115, seed)
    ring = math.sin((x + 12*math.sin(y/69) + warp*16) * .46)
    pores = noise(x/2.6, y/44, seed+8)
    cloud = noise(x/47, y/78, seed+3)
    return 8*ring + 26*(pores-.5) + 16*(cloud-.5) + 5*(hash2(x,y,seed)-.5)


def linen(x, y, seed):
    weft = (1 if (x + y//2) % 4 < 2 else -1)
    warp = (1 if (y + x//2) % 4 < 2 else -1)
    lint = hash2(x, y, seed)-.5
    return 6*weft + 5*warp + 12*lint + 9*(noise(x/24,y/19,seed)-.5)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for i, color in enumerate([(148,102,65),(163,116,77),(151,106,68),(167,119,77)]):
        write(f"oak-{i}", color, lambda x,y: oak(x,y,39+i*11))
    write("paper", (223,214,181), lambda x,y:
          11*(hash2(x,y,8)-.5) + 13*(noise(x/28,y/26,19)-.5))
    write("curtain", (101,129,135), lambda x,y: linen(x,y,21) + 3*math.sin(x*.31))
    write("linen", (235,228,208), lambda x,y: linen(x,y,4)*.67)
    write("quilt", (199,189,157), lambda x,y: linen(x,y,72) +
          (3 if min(x%32,y%32)<2 else 0))
