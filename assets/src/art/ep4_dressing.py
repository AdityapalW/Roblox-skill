"""Shop posters and the OPEN sign for the ep4 set dressing, drawn in code (free) into assets/art/.
Made-up shop text only: no brands, no real logos.
Run with the kit's Python (it has Pillow):  ~/Documents/Higgsfield/roblox-shorts/kit/py assets/src/art/ep4_dressing.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
FONT = str(Path.home() / 'Documents/Youtube-Roblox-Skill/studio/public/fonts/Poppins-Bold.ttf')
out = Path(__file__).resolve().parents[2] / 'art'; W, H = 512, 724   # posters are 0.6 x 0.85 m

def f(size): return ImageFont.truetype(FONT, size)
def centre(d, y, text, size, fill, stroke=0, sfill=None, w=W):
    fo = f(size); tw = d.textlength(text, font=fo); d.text(((w - tw) / 2, y), text, font=fo, fill=fill, stroke_width=stroke, stroke_fill=sfill)
def tape(d, w=W, h=H):                                   # four bits of tape at the corners
    for x, y in [(30, 18), (w - 30, 18), (30, h - 18), (w - 30, h - 18)]: d.rectangle([x - 34, y - 12, x + 34, y + 12], fill='#efe7c9')

def sale():
    im = Image.new('RGB', (W, H), '#f6d23a'); d = ImageDraw.Draw(im)
    d.rectangle([22, 22, W - 22, H - 22], outline='#c8352f', width=14)
    centre(d, 90, 'BIG', 120, '#c8352f'); centre(d, 220, 'SALE', 170, '#c8352f', 6, '#7a1d1a')
    d.ellipse([W / 2 - 120, 440, W / 2 + 120, 640], fill='#c8352f'); centre(d, 470, '50%', 92, '#fff6d8'); centre(d, 570, 'OFF', 44, '#fff6d8')
    tape(d); im.save(out / 'shop-poster-sale.png')

def icecream():
    im = Image.new('RGB', (W, H), '#9fd8ea'); d = ImageDraw.Draw(im)
    centre(d, 40, 'ICE', 110, '#ffffff', 6, '#2c4f8f'); centre(d, 150, 'CREAM', 100, '#ffffff', 6, '#2c4f8f')
    cx = W / 2; d.polygon([(cx - 80, 430), (cx + 80, 430), (cx, 680)], fill='#d9a35a')          # cone
    for i in range(6): d.line([(cx - 80 + i * 30, 430), (cx - 10 + i * 12, 680)], fill='#b5803e', width=4)
    for (x, y, c) in [(cx - 60, 380, '#f29cc0'), (cx + 60, 380, '#fff1d0'), (cx, 300, '#7a4a2e')]: d.ellipse([x - 85, y - 85, x + 85, y + 85], fill=c)
    d.ellipse([cx - 14, 196 + 70, cx + 14, 224 + 70], fill='#c8352f')                          # cherry
    tape(d); im.save(out / 'shop-poster-icecream.png')

def milk():
    im = Image.new('RGB', (W, H), '#ffffff'); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 150], fill='#2f6fcf'); centre(d, 18, 'FRESH', 96, '#ffffff')
    d.rectangle([150, 200, 360, 520], fill='#f4f1ea', outline='#2f6fcf', width=8); d.polygon([(150, 200), (255, 140), (360, 200)], fill='#2f6fcf')
    d.rectangle([170, 300, 340, 400], fill='#2f6fcf'); centre(d, 315, 'MILK', 56, '#ffffff')
    centre(d, 560, '2 FOR 1', 96, '#c8352f')
    tape(d); im.save(out / 'shop-poster-milk.png')

def lostcat():
    im = Image.new('RGB', (W, H), '#f4efe2'); d = ImageDraw.Draw(im)
    centre(d, 30, 'LOST', 120, '#1d1e22'); centre(d, 150, 'CAT', 120, '#1d1e22')
    cx, cy = W / 2, 420                                                                       # a drawn orange cat face
    d.polygon([(cx - 120, cy - 60), (cx - 90, cy - 170), (cx - 30, cy - 90)], fill='#e08a3a'); d.polygon([(cx + 120, cy - 60), (cx + 90, cy - 170), (cx + 30, cy - 90)], fill='#e08a3a')
    d.ellipse([cx - 130, cy - 120, cx + 130, cy + 110], fill='#e08a3a')
    for sx in (-1, 1): d.ellipse([cx + sx * 50 - 18, cy - 40, cx + sx * 50 + 18, cy], fill='#1d1e22')
    d.polygon([(cx - 14, cy + 20), (cx + 14, cy + 20), (cx, cy + 36)], fill='#c8352f')
    for sx in (-1, 1):
        for k in (-1, 0, 1): d.line([(cx + sx * 40, cy + 40), (cx + sx * 140, cy + 30 + k * 22)], fill='#1d1e22', width=3)
    centre(d, 560, 'ANSWERS TO', 44, '#1d1e22'); centre(d, 610, 'BISCUIT', 64, '#c8352f')
    for i in range(7): x = 40 + i * 66; d.line([(x, H - 40), (x, H)], fill='#9c968a', width=2)   # tear-off strips
    tape(d); im.save(out / 'shop-poster-lostcat.png')

def open_sign():
    w, h = 512, 640; im = Image.new('RGB', (w, h), '#1f2a24'); d = ImageDraw.Draw(im)       # a chalkboard
    d.rectangle([0, 0, w, h], outline='#8a5a3a', width=26)
    centre(d, 60, 'OPEN', 150, '#ffffff', w=w); d.line([(90, 250), (w - 90, 250)], fill='#f2c84b', width=6)
    centre(d, 290, 'HOT COCOA', 62, '#f2c84b', w=w); centre(d, 380, 'APPLE PIE', 62, '#f29cc0', w=w); centre(d, 470, 'COLD SODA', 62, '#9fd0ea', w=w)
    im.save(out / 'shop-sign-open.png')

for fn in (sale, icecream, milk, lostcat, open_sign): fn(); print(fn.__name__)
