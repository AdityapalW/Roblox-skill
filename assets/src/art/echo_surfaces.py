"""Generate deterministic skin and torn cloth color maps for the Echo."""
import math
import random
import struct
import zlib
from pathlib import Path

SIZE = 512
OUT = Path(__file__).resolve().parents[2] / "art"

def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

def surface(name, cloth):
    rng = random.Random(1402 if cloth else 5744)
    raw = bytearray()
    for y in range(SIZE):
        raw.append(0)
        for x in range(SIZE):
            u, v = x / SIZE * math.tau, y / SIZE * math.tau
            warp = math.sin(v * 2 + math.cos(u * 3))
            stains = math.sin(u * 5 + warp * 1.6) * math.sin(v * 7 + math.sin(u * 3))
            patches = math.cos(u * 13 - v * 5 + warp * 2) * math.sin(v * 9 + u * 7)
            grain = rng.random() - .5
            if cloth:
                weave = (x % 4 == 0) * 11 + (y % 3 == 0) * 10
                value = 88 + stains * 19 + patches * 9 + weave + grain * 19
                tint = (1, 1.04, .91)
            else:
                wrinkles = math.sin(v * 43 + warp * 3 + math.sin(u * 9)) ** 10
                cracks = abs(math.sin(u * 19 + v * 13 + warp * 4) + math.sin(u * 12 - v * 18)) < .08
                value = 68 + stains * 22 + patches * 14 + wrinkles * 12 - 12 * cracks + grain * 33
                tint = (.99, 1.02, .89)
            raw.extend(max(0, min(255, round(value * channel))) for channel in tint)
    header = struct.pack(">IIBBBBB", SIZE, SIZE, 8, 2, 0, 0, 0)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / (name + ".png")).write_bytes(
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) +
        chunk(b"IDAT", zlib.compress(raw, 8)) + chunk(b"IEND", b"")
    )

surface("echo-weathered-skin", False)
surface("echo-torn-linen", True)
