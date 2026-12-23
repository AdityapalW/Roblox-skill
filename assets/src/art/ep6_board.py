"""The ep6 turn board: a blackboard of whose turn it is each day, chalked by hand. Drawn in code (free) into assets/art/.
Run with the kit's Python (it has Pillow):  ~/Documents/Higgsfield/roblox-shorts/kit/py assets/src/art/ep6_board.py
Names are made up for ep6 (none from the reference)."""
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FONT = str(Path.home() / 'Documents/Youtube-Roblox-Skill/studio/public/fonts/Poppins-Bold.ttf')
out = Path(__file__).resolve().parents[2] / 'art'; W, H = 1024, 704
DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
def board(name, rows, seed):
    R = random.Random(seed); im = Image.new('RGB', (W, H), '#24302a'); d = ImageDraw.Draw(im)
    for i in range(700):                                   # old chalk dust and smudges
        x, y = R.randrange(W), R.randrange(H); r = R.randrange(8, 60); d.ellipse([x - r, y - r // 3, x + r, y + r // 3], fill=R.choice(['#2b3832', '#2f3c36', '#28332d']))
    im = im.filter(ImageFilter.GaussianBlur(6)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W - 1, H - 1], outline='#5b3a22', width=34)
    f = ImageFont.truetype(FONT, 58); fs = ImageFont.truetype(FONT, 52)
    d.text((W / 2 - d.textlength('TURNS', font=f) / 2, 42), 'TURNS', font=f, fill='#e9e6da')
    d.line([(90, 118), (W - 90, 122)], fill='#cfcabb', width=4)
    for i, (day, who) in enumerate(zip(DAYS, rows)):
        y = 140 + i * 74; jx = R.randrange(-3, 4)
        for k in range(2): d.text((80 + jx + k, y + k), day, font=fs, fill='#d9d5c8')
        hi = who == 'LIAM'
        for k in range(3 if hi else 2): d.text((330 + jx + R.randrange(-2, 3), y + R.randrange(-2, 3)), who, font=fs, fill='#f4f1e6' if hi else '#cfcabb')
        if hi: d.line([(320, y + 66), (330 + d.textlength(who, font=fs) + 10, y + 70)], fill='#f4f1e6', width=5)
    im = im.filter(ImageFilter.GaussianBlur(0.7)); im.save(out / f'{name}.png'); print(name)
board('ep6-turn-board', ['CARR', 'PRUITT', 'BRANDT', 'WEXLEY', 'VANCE', 'MARKET', 'DOVE'], 3)
board('ep6-turn-board-liam', ['CARR', 'PRUITT', 'BRANDT', 'WEXLEY', 'LIAM', 'MARKET', 'DOVE'], 3)
