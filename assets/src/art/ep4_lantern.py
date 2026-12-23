"""Brass name plates for the underside of the ep4 lantern, drawn in code (free) into assets/art/.
Run with the kit's Python (it has Pillow):  ~/Documents/Higgsfield/roblox-shorts/kit/py assets/src/art/ep4_lantern.py"""
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FONT = str(Path.home() / 'Documents/Youtube-Roblox-Skill/studio/public/fonts/Poppins-Bold.ttf')
out = Path(__file__).resolve().parents[2] / 'art'; S = 768

def plate(name, text, seed):
    R = random.Random(seed); im = Image.new('RGB', (S, S), '#c9a23a'); d = ImageDraw.Draw(im)
    for i in range(900):                                   # brushed brass: fine streaks, a few dark pits
        y = R.randrange(S); x = R.randrange(S); l = R.randrange(40, 260); c = R.choice(['#d8b24a', '#b98f2c', '#e2bd58', '#ad8426'])
        d.line([(x, y), (x + l, y + R.randrange(-2, 3))], fill=c, width=1)
    for i in range(60): x, y, r = R.randrange(S), R.randrange(S), R.randrange(2, 7); d.ellipse([x - r, y - r, x + r, y + r], fill='#7d5a22')
    d.rectangle([14, 14, S - 14, S - 14], outline='#6e4f1e', width=10)
    for cx, cy in [(60, 60), (S - 60, 60), (60, S - 60), (S - 60, S - 60)]: d.ellipse([cx - 22, cy - 22, cx + 22, cy + 22], fill='#8a6526', outline='#5c4118', width=5); d.line([(cx - 14, cy), (cx + 14, cy)], fill='#5c4118', width=5)
    im = im.filter(ImageFilter.GaussianBlur(0.6)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, 250 if len(text) <= 3 else 190); w = d.textlength(text, font=f); x = (S - w) / 2; y = S / 2 - (150 if len(text) <= 3 else 120)
    for ch in text:                                        # each letter scratched a few times, a little crooked: bright cut, dark edge
        cw = d.textlength(ch, font=f); dy = R.randrange(-14, 15)
        for k in range(3): d.text((x + R.randrange(-4, 5) + 3, y + dy + R.randrange(-4, 5) + 3), ch, font=f, fill='#5c4118', stroke_width=5, stroke_fill='#5c4118')
        for k in range(3): d.text((x + R.randrange(-4, 5), y + dy + R.randrange(-4, 5)), ch, font=f, fill='#fff0b8', stroke_width=2, stroke_fill='#f3e3b0')
        x += cw
    for i in range(14):                                    # stray scratches round the name
        x0, y0 = R.randrange(80, S - 80), R.randrange(80, S - 80); d.line([(x0, y0), (x0 + R.randrange(-90, 90), y0 + R.randrange(-30, 30))], fill='#e2cd92', width=2)
    im.save(out / f'{name}.png'); print(name)

plate('lantern-base-ada', 'ADA', 4)
plate('lantern-base-cal', 'CAL', 7)
plate('lantern-base-liam', 'LIAM', 7)
