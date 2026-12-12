"""Sign faces for episodes/lullaby, drawn in code (free): assets/art/sign-town-law.png, sign-sleepovers.png (1024 x 768).
Run with the kit's Python (it has Pillow):  ~/Documents/Higgsfield/roblox-shorts/kit/py assets/src/art/lullaby_signs.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
FONT = str(Path.home() / 'Documents/Youtube-Roblox-Skill/studio/public/fonts/Poppins-Bold.ttf')
out = Path(__file__).resolve().parents[2] / 'art'
def sign(name, bg, band, head, lines, ink, head_ink):
    W, H = 1024, 768; im = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 210], fill=band); d.rectangle([14, 14, W - 14, H - 14], outline=ink, width=12)
    def text(s, y, size, fill):
        f = ImageFont.truetype(FONT, size)
        while d.textlength(s, font=f) > W - 90: size -= 4; f = ImageFont.truetype(FONT, size)
        d.text((W / 2, y), s, font=f, fill=fill, anchor='mm')
    text(head, 112, 150, head_ink)
    ys = [330, 480, 630] if len(lines) == 3 else [400, 590]
    for s, y in zip(lines, ys): text(s, y, 150 if len(lines) == 2 else 128, ink)
    im.save(out / f'{name}.png'); print(name)
sign('sign-town-law', '#f4f1e6', '#1f3a7a', 'TOWN LAW', ['BEDTIME', 'LIGHTS OUT', '8:00 PM'], '#16233f', '#ffffff')
sign('sign-sleepovers', '#f6c21c', '#16171a', 'NOTICE', ['SLEEPOVERS', 'ARE BANNED'], '#16171a', '#f6c21c')

# the factory's name board (1344 x 640, two lines so it fits a 9:16 frame)
W, H = 1344, 640; im = Image.new('RGB', (W, H), '#2a1a12'); d = ImageDraw.Draw(im); d.rectangle([10, 10, W - 10, H - 10], outline='#d1a53a', width=10)
f = ImageFont.truetype(FONT, 200); d.text((W / 2, 200), 'TICK & TUNE', font=f, fill='#f2c860', anchor='mm'); d.text((W / 2, 440), 'TOY CO.', font=f, fill='#f2c860', anchor='mm'); im.save(out / 'sign-tick-and-tune.png'); print('sign-tick-and-tune')
