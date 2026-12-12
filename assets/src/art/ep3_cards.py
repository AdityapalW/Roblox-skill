"""Card, slip and test-paper faces for episodes/ep3, drawn in code (free) into assets/art/.
Run with the kit's Python (it has Pillow):  ~/Documents/Higgsfield/roblox-shorts/kit/py assets/src/art/ep3_cards.py"""
import math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
FONT = str(Path.home() / 'Documents/Youtube-Roblox-Skill/studio/public/fonts/Poppins-Bold.ttf')
out = Path(__file__).resolve().parents[2] / 'art'; R = random.Random(3)
W, H = 768, 1024; CREAM, INK, BROWN, DARK = '#f6efdc', '#2b4fa8', '#b9824a', '#6b4526'

def teddy(d, cx, cy, s):                      # a sitting teddy with a bandage round its head and a plaster on its arm
    e = lambda x, y, rx, ry, f, o=DARK: d.ellipse([cx + (x - rx) * s, cy + (y - ry) * s, cx + (x + rx) * s, cy + (y + ry) * s], fill=f, outline=o, width=max(2, int(s * 6)))
    for sx in (-1, 1): e(sx * 115, -235, 55, 55, BROWN); e(sx * 115, -235, 28, 28, '#e7c79a', None)      # ears
    for sx in (-1, 1): e(sx * 120, 250, 70, 55, BROWN); e(sx * 150, 60, 50, 95, BROWN)                    # feet, arms
    e(0, 110, 150, 170, BROWN); e(0, 130, 85, 100, '#e7c79a', None)                                       # body, tummy
    e(0, -130, 150, 135, BROWN)                                                                           # head
    d.polygon([(cx - 152 * s, cy - 215 * s), (cx + 152 * s, cy - 165 * s), (cx + 150 * s, cy - 95 * s), (cx - 150 * s, cy - 145 * s)], fill='#ffffff', outline='#9aa0a6')   # bandage
    d.line([(cx - 150 * s, cy - 180 * s), (cx + 150 * s, cy - 130 * s)], fill='#c9ced3', width=max(2, int(s * 5)))
    for sx in (-1, 1): e(sx * 55, -100, 15, 18, '#1d1a18', None)
    e(0, -45, 55, 42, '#e7c79a', None); e(0, -62, 20, 14, '#1d1a18', None)
    d.arc([cx - 30 * s, cy - 60 * s, cx + 30 * s, cy - 10 * s], 200, 340, fill='#1d1a18', width=max(2, int(s * 6)))   # a small sad mouth
    d.rounded_rectangle([cx + 105 * s, cy + 30 * s, cx + 195 * s, cy + 80 * s], radius=int(12 * s), fill='#f2c9a0', outline='#b98a60', width=max(2, int(s * 4)))   # plaster
    d.rectangle([cx + 135 * s, cy + 36 * s, cx + 165 * s, cy + 74 * s], fill='#fff4e2')
def cross(d, x, y, r): d.rectangle([x - r, y - r / 3, x + r, y + r / 3], fill='#d8392f'); d.rectangle([x - r / 3, y - r, x + r / 3, y + r], fill='#d8392f')
def hand(d, s, x, y, size, fill=INK, wob=5):  # letters set one by one, a little crooked, to read as handwriting
    f = ImageFont.truetype(FONT, size)
    for ch in s:
        im = Image.new('RGBA', (size * 2, size * 2), (0, 0, 0, 0)); ImageDraw.Draw(im).text((size, size), ch, font=f, fill=fill, anchor='mm')
        im = im.rotate(R.uniform(-9, 9) - 6, resample=Image.BICUBIC); d._image.paste(im, (int(x - size), int(y - size + R.uniform(-wob, wob))), im); x += d.textlength(ch, font=f) * 0.92
def scrawl(d, x0, y, w, fill, width, amp, n=70):  # a signature: loops that settle into a line
    pts = [(x0 + w * i / n, y + math.sin(i * 0.9) * amp * (1 - i / n) + R.uniform(-amp, amp) * 0.25) for i in range(n)]
    d.line(pts, fill=fill, width=width, joint='curve')
def card(bg=CREAM): im = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(im); d.rounded_rectangle([18, 18, W - 18, H - 18], radius=26, outline='#d9cfb4', width=6); return im, d

im, d = card(); teddy(d, W / 2, H / 2 + 20, 1.25); cross(d, 110, 120, 46); cross(d, W - 110, H - 120, 46); im.save(out / 'card-front.png')
im, d = card('#fbf7ea'); hand(d, 'For Nana', 150, 330, 120); scrawl(d, 170, 760, 430, INK, 9, 46); d.line([(140, 830), (W - 140, 830)], fill='#c8bfa6', width=4); im.save(out / 'card-inside.png')
im, d = card('#fbf7ea'); hand(d, 'For Nana', 150, 330, 120)
for k, c in enumerate(['#d8392f', '#e0762a']): scrawl(d, 150 + k * 20, 720 + k * 50, 470, c, 26, 70, 24)
d.line([(140, 850), (W - 140, 850)], fill='#c8bfa6', width=4); im.save(out / 'card-crayon.png')
im, d = card(); d.rounded_rectangle([150, 380, W - 150, 640], radius=18, outline='#c22a22', width=16)
f = ImageFont.truetype(FONT, 130); t = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(t).text((W / 2, 510), 'NANA', font=f, fill='#c22a22', anchor='mm'); im.paste(t, (0, 0), t)
im = im.rotate(-7, resample=Image.BICUBIC, fillcolor=CREAM); im.save(out / 'card-stamped.png')
# delivery slip: lines, a box to sign; the back has the same teddy
im = Image.new('RGB', (W, H), '#fff8c8'); d = ImageDraw.Draw(im); d.rectangle([0, 0, W, 150], fill='#d9a21c')
for y in range(230, 640, 70): d.line([(70, y), (W - 70, y)], fill='#b9ad7a', width=8)
d.rectangle([70, 720, W - 70, 930], outline='#1d1a18', width=10); d.line([(110, 880), (W - 110, 880)], fill='#1d1a18', width=6)
d.line([(120, 830), (170, 880)], fill='#1d1a18', width=10); d.line([(170, 830), (120, 880)], fill='#1d1a18', width=10); im.save(out / 'slip-front.png')
d = ImageDraw.Draw(im); scrawl(d, 200, 850, 400, INK, 9, 40); im.save(out / 'slip-signed.png')
im, d = card(); teddy(d, W / 2, H / 2 - 60, 1.0); cross(d, 110, 120, 40); hand(d, 'For Nana', 200, 900, 90); im.save(out / 'slip-back.png')
# test paper with a zero
im = Image.new('RGB', (W, H), '#ffffff'); d = ImageDraw.Draw(im)
for y in range(330, H - 60, 62): d.line([(60, y), (W - 60, y)], fill='#b8c4d8', width=5)
d.line([(120, 0), (120, H)], fill='#e3a0a0', width=5); d.ellipse([W / 2 - 150, 40, W / 2 + 150, 300], outline='#d8392f', width=22)
d.text((W / 2, 170), '0', font=ImageFont.truetype(FONT, 210), fill='#d8392f', anchor='mm'); im.save(out / 'test-paper-zero.png')
print('ep3 art written to', out)
