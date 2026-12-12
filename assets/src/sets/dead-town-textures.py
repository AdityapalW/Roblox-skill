"""Bake the original Dead Town ground and weathered building surfaces."""
from pathlib import Path
import math
import runpy

common = runpy.run_path(str(Path(__file__).with_name("cottage-surface-textures.py")))
noise, hash2, chunk = (common[name] for name in ("noise", "hash2", "chunk"))
struct, zlib = (common[name] for name in ("struct", "zlib"))
OUT = Path(__file__).resolve().parents[2] / "art"
SIZE = 256


def surface(name, base, scale, seed, tint=(0, 0, 0), streak=False):
    rows = bytearray()
    for y in range(SIZE):
        rows.append(0)
        for x in range(SIZE):
            grain = (hash2(x, y, seed) - .5) * 26
            speckle = (noise(x / 3.4, y / 3.4, seed + 1) - .5) * 28
            field = noise(x / scale, y / scale, seed + 2)
            runoff = noise(x / 7, y / 56, seed + 3) if streak else field
            stain = max(0, runoff - .43) * 1.65
            shade = grain + speckle + (field - .5) * 29
            rows.extend(max(0, min(255, round(c + shade + d * stain)))
                        for c, d in zip(base, tint))
    header = struct.pack(">IIBBBBB", SIZE, SIZE, 8, 2, 0, 0, 0)
    (OUT / f"dead-town-{name}.png").write_bytes(
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")
    )


def water():
    size=512
    rows=bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            drift=noise(x/67,y/81,81)
            foam=noise(x/22,y/12,78)
            u,v=(x/size-.5)*2,(y/size-.5)*2
            glow=math.exp(-(((u-.18)/.55)**2+((v-.62)/.43)**2))*.71
            glow+=math.exp(-(((u+.65)/.46)**2+((v-.16)/.35)**2))*.49
            wav=math.sin(y*.39+x*.021+math.sin(x/19)*2.2+drift*7)
            lace=math.sin(x*.064+y*.086+drift*6)
            sheen=max(0,wav-.70)*(5+34*foam)
            veins=max(0,lace-.81)*(11+32*drift)*glow
            shade=15*(drift-.5)+sheen+veins
            rows.extend(round(c+shade+k*glow) for c,k in [(12,20),(44,96),(50,91)])
    header=struct.pack(">IIBBBBB",size,size,8,2,0,0,0)
    (OUT/"dead-town-water.png").write_bytes(
        b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",header)
        +chunk(b"IDAT",zlib.compress(rows,9))+chunk(b"IEND",b"")
    )


def crater():
    size = 608
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        z = 20 - y * 40 / (size - 1)
        for x in range(size):
            east = x * 40 / (size - 1) - 20
            radius = math.hypot(east, z)
            angle = math.atan2(east, z)
            weather = noise(x / 31, y / 29, 142)
            coarse = noise(x / 9, y / 11, 143)
            ridge = radius + math.sin(angle * 6) * .66 + math.sin(angle * 13) * .39
            washed = math.sin(angle * 17 + weather * 3.1) * .54
            grain = (hash2(x, y, 144) - .5) * 27 + (coarse - .5) * 32
            rock = max(0, min(1, .38 + .49 * math.sin(ridge * 2.35) + washed + (coarse - .5) * .5))
            floor = max(0, min(1, (8.9 - radius + (weather - .5) * 1.28) * .82))
            rim = max(0, min(1, (radius - 15.1 + washed * 1.6) * .58))
            moss = max(rim, floor * .84, (weather - .58) * 2.3 + washed * .23)
            iron_earth = (120, 91, 70)
            bedrock = (92, 91, 85)
            green = (82, 94, 47)
            for earth, stone, plant in zip(iron_earth, bedrock, green):
                color = earth + (stone - earth) * rock
                value = color + (plant - color) * moss + grain + (weather - .5) * 20
                rows.append(max(0, min(255, round(value))))
    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    (OUT / "dead-town-crater.png").write_bytes(
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")
    )


def ground_mist():
    width, height = 384, 144
    rows = bytearray()
    for y in range(height):
        rows.append(0)
        v = y / (height - 1)
        for x in range(width):
            u = x / (width - 1)
            edge = math.sin(math.pi * u) ** 1.6 * math.sin(math.pi * v) ** 2
            middle = .60 + .12 * math.sin(8*u) + .11 * math.sin(21*u + 1.2)
            band = math.exp(-((v - middle) / .27) ** 2)
            cloud = noise(x / 51, y / 23, 95) * .59 + noise(x / 23, y / 10, 96) * .41
            alpha = round(111 * edge * band * max(0, .3 + 1.1 * cloud))
            rows.extend((184, 189, 172, alpha))
    header = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    (OUT / "dead-town-mist.png").write_bytes(
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")
    )


def write_rgba(name, width, height, sample):
    rows = bytearray()
    for y in range(height):
        rows.append(0)
        for x in range(width):
            rows.extend(sample(x, y))
    header = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    (OUT / f"dead-town-{name}.png").write_bytes(
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")
    )


def path_maps():
    def clamp(value):
        return max(0.0, min(1.0, value))

    def track(name, double, base):
        width, height = 256, 1024
        def pixel(x, y):
            u = (x / (width - 1) - .5) * (3.8 if double else 2.75)
            variation = noise(x / 12, y / 28, 182)
            weather = noise(x / 32, y / 83, 187)
            fine = hash2(x, y, 181)
            balance = math.sin(y*.041)*.07 + math.sin(y*.093)*.028
            if double:
                edge = .30 + balance - abs(abs(u + balance) - 1.02)
            else:
                edge = 1.16 + balance*2.2 - abs(u + balance)
            coverage = clamp((edge + (variation - .5) * .36 + (fine - .5)*.12)/.30)
            fade = clamp(min(y/120, (height-1-y)/75))
            if double:
                # Isolated grass shoots interrupt the outer edges of each rut.
                coverage *= clamp(1.16 - 1.15 * max(0,.62-edge*1.8)*(variation*.45+fine*.55))
            color = (weather-.5)*28+(fine-.5)*26+(variation-.5)*22
            return (*(round(c+color) for c in base), round(255*coverage*fade))
        write_rgba(name,width,height,pixel)

    track("tracks",True,(132,106,73))
    track("trail",False,(91,82,61))


def canopy():
    size = 284
    cells = 22
    def pixel(x, y):
        u, v = x / size, y / size
        mx, my = u * cells, v * cells
        silhouette = math.hypot((u-.5)*2,(v-.52)*2.23)
        edge = .86 +(noise(x/24,y/27,328)-.5)*.41
        if silhouette > edge:
            return (75,95,43,0)
        for nx in range(math.floor(mx)-1, math.floor(mx)+2):
            for ny in range(math.floor(my)-1, math.floor(my)+2):
                rx,ry = hash2(nx,ny,311),hash2(nx,ny,312)
                dx,dy = mx-nx-rx,my-ny-ry
                a = hash2(nx,ny,314)*math.tau
                along = dx*math.cos(a)+dy*math.sin(a)
                across = dx*math.sin(a)-dy*math.cos(a)
                length = .44 + .46*hash2(nx,ny,316)
                q = abs(along)/length
                span = (.20+.17*ry)*max(0,1-q*q)**.65
                if q >= 1 or abs(across)>span:
                    continue
                shade = 40*rx-12 + 7*(1-min(1,abs(across)*15)) + 10*(hash2(x,y,317)-.5)
                return (round(54+shade),round(76+shade),round(36+shade*.62),255)
        return (75,95,43,0)
    write_rgba("canopy",size,size,pixel)


def city_water():
    size=336
    def pixel(x,y):
        roll = noise(x/76,y/54,215)
        streak = noise(x/15,y/87,231)
        ribbon = math.sin(y*.54 + 4.7*math.sin(x/67) + 9.1*roll + 2.4*noise(x/22,y/25,285))
        break_up = noise(x/38,y/11,227)
        sheen = max(0,ribbon-.39) * (20+61*break_up)
        shade = 26*(streak-.55) + 18*(roll-.5)
        return (round(34+shade+sheen),round(65+shade+sheen*.96),round(63+shade+sheen),255)
    write_rgba("city-water",size,size,pixel)


def hut_surfaces():
    size = 384

    def stone(x, y):
        strata = y + 17 * noise(x/95, y/78, 329) + 9 * noise(x/41, y/46, 328)
        beds = noise(x/82, strata/10, 330)
        split = abs(noise(x/39, strata/4.1, 336) - .51)
        chips = noise(x/4, y/4, 337)
        cloud = noise(x/89, y/73, 338)
        fleck = hash2(x, y, 339)
        lichen = max(0, noise(x/17, y/13, 344)*.71 + chips*.29 - .66)
        shade = 23*(beds-.5)+13*(chips-.5)+9*(fleck-.5)+29*(cloud-.5)
        shade -= max(0, .07-split)*134
        return shade, lichen

    def slate(x, y):
        strata=y+13*noise(x/89,y/57,360)+3*math.sin(x/41)
        fine=math.sin(strata*1.38)
        streak=noise(x/100,strata/11,361)
        weather=noise(x/38,y/44,362)
        pits=hash2(x,y,364)
        shade=(streak-.5)*26 + (weather-.5)*22 + (pits-.5)*10 + fine*2.5
        return shade, max(0,weather-.66)*.52

    def wood(x, y):
        warp=noise(x/42,y/91,369)*12 + math.sin(y/36)*1.7
        fibers=math.sin((x+warp)*.56) + .36*math.sin((x+warp)*1.9)
        grain=noise((x+warp)/2.7,y/145,372)
        knots=noise(x/24,y/62,376)
        shade=6*fibers+25*(grain-.5)+13*(knots-.5)+9*(hash2(x,y,373)-.5)
        return shade, max(0,knots-.63)

    def lime(x,y):
        sand=noise(x/3,y/3,381)
        porous=hash2(x,y,382)
        tint=noise(x/28,y/32,384)
        return (sand-.5)*21 + (porous-.5)*24 + (tint-.5)*18, 0

    specs=[
        ("stone",(113,115,107),stone,(65,49,28)),
        ("stone-dark",(92,97,93),stone,(61,45,23)),
        ("mortar",(83,83,72),lime,(0,0,0)),
        ("slate",(78,86,91),slate,(36,25,9)),
        ("slate-dark",(65,72,75),slate,(39,26,10)),
        ("slate-pale",(91,95,95),slate,(42,30,14)),
        ("timber",(75,61,49),wood,(-29,-22,-12)),
    ]
    for name,base,sample,tint in specs:
        rows=bytearray()
        for y in range(size):
            rows.append(0)
            for x in range(size):
                shade,deposit=sample(x,y)
                rows.extend(max(0,min(255,round(c+shade+deposit*d))) for c,d in zip(base,tint))
        header=struct.pack(">IIBBBBB",size,size,8,2,0,0,0)
        (OUT/f"dead-town-hut-{name}.png").write_bytes(
            b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR",header)
            + chunk(b"IDAT",zlib.compress(rows,9)) + chunk(b"IEND",b"")
        )


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    surface("concrete", (132, 136, 126), 37, 4, (-75, -63, -78), True)
    surface("asphalt", (56, 61, 58), 39, 10, (-10, -6, -12))
    surface("soil", (125, 92, 67), 28, 37, (-36, -28, -20))
    surface("basalt", (95, 87, 75), 29, 51, (-28, -22, -19))
    surface("moss", (81, 96, 46), 43, 68, (-28, -28, -18))
    water()
    crater()
    ground_mist()
    path_maps()
    canopy()
    city_water()
    hut_surfaces()
