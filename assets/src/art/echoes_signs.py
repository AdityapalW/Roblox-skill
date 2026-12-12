"""Sign face for episodes/echoes, drawn in code (free): assets/art/sign-quiet.png (1024 x 768).
An old warning board: faded paint, rust eating in from the edges and bolts, drip streaks, scratches, moss and ivy.
Run with the kit's Python (it has Pillow):  ~/Documents/Higgsfield/roblox-shorts/kit/py assets/src/art/echoes_signs.py"""
import math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FONT = str(Path.home() / 'Documents/Youtube-Roblox-Skill/studio/public/fonts/Poppins-Bold.ttf')
out = Path(__file__).resolve().parents[2] / 'art'
R = random.Random(7)
W, H = 1024, 768; im = Image.new('RGB', (W, H), '#d9b93a'); d = ImageDraw.Draw(im)
d.rectangle([0, 0, W, 230], fill='#1d1c1a'); d.rectangle([14, 14, W - 14, H - 14], outline='#1d1c1a', width=12)
for x in range(-H, W, 120): d.polygon([(x, H - 14), (x + 60, H - 14), (x + 150, H - 104), (x + 90, H - 104)], fill='#1d1c1a')
def text(s, y, size, fill):
    f = ImageFont.truetype(FONT, size)
    while d.textlength(s, font=f) > W - 90: size -= 4; f = ImageFont.truetype(FONT, size)
    d.text((W / 2, y), s, font=f, fill=fill, anchor='mm')
text('THE QUIET', 122, 150, '#d9b93a'); text('KEEP OUT', 345, 170, '#1d1c1a'); text('NO ONE COMES BACK', 530, 90, '#7d2a1c')

def layer(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))
# sun-faded, dirty paint
dirt = layer(); dd = ImageDraw.Draw(dirt)
for _ in range(260):
    x, y, r = R.uniform(0, W), R.uniform(0, H), R.uniform(20, 110)
    dd.ellipse([x - r, y - r * .6, x + r, y + r * .6], fill=(R.choice([92, 120, 70]), R.choice([78, 96, 60]), 48, R.randint(10, 34)))
im.paste(dirt.filter(ImageFilter.GaussianBlur(18)), (0, 0), dirt.filter(ImageFilter.GaussianBlur(18)))
# rust: thick at the edges and round the four bolts, loose patches inside, each with a drip below it
rust = layer(); rd = ImageDraw.Draw(rust); RUST = [(122, 59, 28), (154, 79, 34), (90, 42, 20), (170, 98, 44), (66, 32, 18)]
def blotch(x, y, r, a=230):
    for _ in range(int(r / 3) + 6):
        q = R.uniform(.25, 1) * r; ox, oy = R.gauss(0, r * .45), R.gauss(0, r * .45)
        rd.ellipse([x + ox - q, y + oy - q * .8, x + ox + q, y + oy + q * .8], fill=R.choice(RUST) + (R.randint(a - 70, a),))
def drip(x, y, n):
    rd.line([(x, y), (x + R.uniform(-6, 6), y + n)], fill=R.choice(RUST) + (R.randint(120, 190),), width=R.randint(3, 9))
for _ in range(70):
    s = R.choice('tblr'); t = R.random()
    x, y = {'t': (t * W, R.uniform(0, 26)), 'b': (t * W, H - R.uniform(0, 30)), 'l': (R.uniform(0, 26), t * H), 'r': (W - R.uniform(0, 26), t * H)}[s]
    blotch(x, y, R.uniform(16, 46));
    if s in 'tlr' and R.random() < .5: drip(x, y, R.uniform(60, 240))
for bx, by in [(60, 60), (W - 60, 60), (60, H - 60), (W - 60, H - 60)]: blotch(bx, by, 52); drip(bx, by, R.uniform(140, 320)); drip(bx + 14, by, R.uniform(80, 200))
for _ in range(16):
    x, y = R.uniform(40, W - 40), R.uniform(40, H - 40); blotch(x, y, R.uniform(10, 34), 200); drip(x, y, R.uniform(40, 170))
rust = rust.filter(ImageFilter.GaussianBlur(2.2)); im.paste(rust, (0, 0), rust)
d = ImageDraw.Draw(im, 'RGBA')
for bx, by in [(60, 60), (W - 60, 60), (60, H - 60), (W - 60, H - 60)]: d.ellipse([bx - 13, by - 13, bx + 13, by + 13], fill=(52, 40, 34, 255)); d.ellipse([bx - 6, by - 8, bx + 3, by - 1], fill=(120, 104, 92, 255))
for _ in range(46):                                         # scratches and chipped paint
    x, y, a, n = R.uniform(0, W), R.uniform(0, H), R.uniform(-.5, .5), R.uniform(20, 150)
    d.line([(x, y), (x + math.cos(a) * n, y + math.sin(a) * n)], fill=(226, 214, 180, R.randint(40, 110)), width=R.choice([1, 1, 2]))
for _ in range(150): x, y, q = R.uniform(0, W), R.uniform(0, H), R.uniform(1, 5); d.ellipse([x - q, y - q, x + q, y + q], fill=R.choice(RUST) + (R.randint(120, 220),))
# moss creeping up from the bottom and down one corner, then ivy leaves on top of it
moss = layer(); md = ImageDraw.Draw(moss); GREEN = [(52, 84, 38), (70, 104, 46), (40, 66, 32), (92, 120, 52)]
for _ in range(520):
    t = R.random(); x = R.uniform(0, W); y = H - abs(R.gauss(0, 46)) if t < .6 else abs(R.gauss(0, 60)); x = x if t < .6 else W - abs(R.gauss(0, 150))
    q = R.uniform(5, 20); md.ellipse([x - q, y - q * .7, x + q, y + q * .7], fill=R.choice(GREEN) + (R.randint(110, 215),))
moss = moss.filter(ImageFilter.GaussianBlur(1.4)); im.paste(moss, (0, 0), moss)
def leaf(x, y, s, a, c):
    L = Image.new('RGBA', (int(s * 2.4), int(s * 2.4)), (0, 0, 0, 0)); ld = ImageDraw.Draw(L); m = s * 1.2
    ld.polygon([(m, m - s), (m + s * .62, m - s * .15), (m + s * .38, m + s * .55), (m, m + s), (m - s * .38, m + s * .55), (m - s * .62, m - s * .15)], fill=c + (255,))
    ld.line([(m, m - s * .8), (m, m + s * .9)], fill=(28, 50, 24, 255), width=max(1, int(s / 9)))
    L = L.rotate(a, resample=Image.BICUBIC); im.paste(L, (int(x - m), int(y - m)), L)
def vine(x, y, ang, n):
    for _ in range(n):
        ang += R.uniform(-.5, .5); x += math.cos(ang) * 30; y += math.sin(ang) * 30
        d.line([(x, y), (x - math.cos(ang) * 30, y - math.sin(ang) * 30)], fill=(44, 60, 30, 255), width=5)
        for _ in range(2): leaf(x + R.uniform(-22, 22), y + R.uniform(-22, 22), R.uniform(15, 27), R.uniform(0, 360), R.choice(GREEN))
vine(20, H - 10, -1.1, 9); vine(W - 10, 10, 2.0, 4); vine(W - 30, H - 20, -2.4, 6); vine(160, H, -1.5, 4)
im.save(out / 'sign-quiet.png'); print('sign-quiet')
