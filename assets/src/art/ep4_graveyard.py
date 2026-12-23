"""Graveyard textures for ep4, drawn in code (free) into assets/art/: weathering decals for the headstones (lichen, rain streaks,
worn carved lines, no readable names) and a soft mist sheet. All have alpha.
Run with the kit's Python (it has Pillow):  ~/Documents/Higgsfield/roblox-shorts/kit/py assets/src/art/ep4_graveyard.py"""
import math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
out = Path(__file__).resolve().parents[2] / 'art'

def weathering(name, W, H, seed, lines):
    R = random.Random(seed); im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    stain = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(stain)
    d.rectangle([0, int(H * 0.78), W, H], fill=(40, 46, 32, 200))   # damp dark band at the foot
    for i in range(int(W * H / 700)):                        # lichen and grime blotches: yellow-green, sage, rust, dark moss; denser low down
        x, y = R.randrange(W), int(H * (1 - R.random() ** 1.8)); r = R.randrange(5, 30)
        c = R.choice([(140, 160, 60), (100, 124, 60), (190, 160, 60), (52, 66, 38), (160, 104, 50), (78, 88, 56)])
        d.ellipse([x - r, y - r * 0.7, x + r, y + r * 0.7], fill=c + (R.randrange(170, 245),))
    for i in range(int(W / 14)):                             # rain streaks running down from the top edge
        x = R.randrange(W); l = R.randrange(H // 4, int(H * 0.7)); w = R.randrange(4, 12)
        d.rectangle([x, 0, x + w, l], fill=(40, 44, 38, R.randrange(120, 190)))
    stain = stain.filter(ImageFilter.GaussianBlur(3)); im.alpha_composite(stain)
    d = ImageDraw.Draw(im); top = int(H * 0.16)
    d.arc([W * 0.3, top - H * 0.06, W * 0.7, top + H * 0.14], 200, 340, fill=(30, 32, 30, 220), width=8)   # a worn carved arc
    y = top + H * 0.14
    for i, frac in enumerate(lines):                         # worn carved lines: short broken dashes, no letters
        lw = W * frac; x = (W - lw) / 2; h = 7 if i == 0 else 5
        while x < (W + lw) / 2:
            seg = R.randrange(10, 34); gap = R.randrange(4, 12)
            d.rectangle([x, y, min(x + seg, (W + lw) / 2), y + h], fill=(20, 22, 20, R.randrange(220, 255)))
            d.rectangle([x, y + h, min(x + seg, (W + lw) / 2), y + h + 2], fill=(230, 230, 220, 120))   # lit lower lip of the cut
            x += seg + gap
        y += H * (0.09 if i == 0 else 0.07)
    # soften the edges so the decal fades into the stone
    mask = Image.new('L', (W, H), 0); ImageDraw.Draw(mask).rounded_rectangle([10, 10, W - 10, H - 10], radius=40, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(18)); a = im.getchannel('A'); im.putalpha(Image.composite(a, Image.new('L', (W, H), 0), mask))
    im.save(out / f'{name}.png'); print(name)

def mist(name, W, H, seed):
    R = random.Random(seed); im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    for i in range(60):                                      # overlapping soft puffs, thicker low down
        x = R.randrange(int(W * 0.08), int(W * 0.92)); y = int(H * (0.45 + R.random() * 0.45)); rx = R.randrange(W // 12, W // 5); ry = R.randrange(H // 6, H // 3)
        d.ellipse([x - rx, y - ry, x + rx, y + ry], fill=R.randrange(40, 90))
    im = im.filter(ImageFilter.GaussianBlur(28))
    fade = Image.new('L', (W, H), 0); fd = ImageDraw.Draw(fade)
    for yy in range(H):                                      # fade out at the top and a little at the bottom
        v = min(1, (yy / H) / 0.55) * min(1, (1 - yy / H) / 0.25); fd.line([(0, yy), (W, yy)], fill=int(255 * v))
    side = Image.new('L', (W, H), 0); sd = ImageDraw.Draw(side)
    for xx in range(W): v = min(1, min(xx, W - xx) / (W * 0.2)); sd.line([(xx, 0), (xx, H)], fill=int(255 * v))
    from PIL import ImageChops
    a = ImageChops.multiply(ImageChops.multiply(im, fade), side)
    rgba = Image.new('RGBA', (W, H), (235, 240, 245, 0)); rgba.putalpha(a); rgba.save(out / f'{name}.png'); print(name)

weathering('stone-weathering', 768, 528, 5, [0.62, 0.8, 0.72, 0.5])
weathering('stone-weathering-tall', 640, 720, 9, [0.6, 0.78, 0.7, 0.74, 0.55, 0.66])
mist('mist-soft', 1024, 256, 3)
