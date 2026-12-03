"""Builds studio/public/episodes/soulmate-hand/soulmate-hand.blockfilm from the voice timeline and the shots below.
Run: python3 assemble.py && python3 build.py   (no server needed). Then open it in the Studio editor (Import) and save it there.

Same structure as One Call (episodes/02-one-call/production/build.py), which is what the editor's own Place actions make:
library sets are 'set-root' groups at a world offset, cast actors use cast-<id>, wardrobe donors outfit-<id>, props
prop-<pack>-<id>, all with same-origin library URLs. Every shot owns its own actors and props (visible only during it).
Cuts are found by the WORD the reference cuts on (reference/ref-words.tsv), so pacing changes never break them.
Anything the Codex pack hasn't delivered yet falls back to a plain coloured box so the cut still plays."""
import json, math, re, sys, os
from pathlib import Path
sys.path.insert(0, '/Users/waraichmac/Documents/Youtube-Roblox-Skill/studio')
from kit import Timeline, Library, Film, face_to

HERE = Path('/Users/waraichmac/Documents/Youtube-Roblox-Skill/episodes/05-soulmate-hand/production')
PUB = Path('/Users/waraichmac/Documents/Youtube-Roblox-Skill/studio/public')
OUT = Path('/private/tmp/claude-501/-Users-waraichmac--claude-spares-spare-x7IU3A/1037c578-5637-45a9-bc9f-7bb5e01ec2ee/scratchpad/kit-port/out_kit'); OUT.mkdir(exist_ok=True)
lib = Library(PUB)
CAST, INDEX = lib.cast, lib.sets
def pick(*dirs): return next((d for d in dirs if d in INDEX), None)
SETS = {  # key: (dir or None for a void, x offset, {set entity name: hidden})
    'dining': (pick('home-dining', 'bedroom'), 0, {}),
    'room': ('bedroom', 600, {'Old decor (armchair, photos)': True}),
    'school': ('school', 1200, {}),
    'store': ('corner-store', 1800, {}),
    'sub': ('suburban', 2400, {}),
    'cards': (None, 3000, {}),     # polaroid / calendar inserts: flat colour cards, built here
    'dream': (None, 3300, {}),     # the imagined girl on soft pink
    'salon': (pick('glam-nails', 'corner-store'), 3600, {}),
}
film = Film(Timeline(PUB / 'episodes/soulmate-hand/timeline.json'), lib, SETS)
W, Shot = film.W, film.Shot
BRUNO = 'bruno' if 'bruno' in CAST else 'brock'
SKIN = '#f1c9a5'

# ====================== CARD INSERTS (cards void: backdrop faces +z, camera on +z) ======================
CARD_CAM, CARD_TGT = [0, 1.5, 3.7], [0, 1.45, 0]
def card(phrase, bg, photo, push=.35, focal=30, hand=None):
    s = Shot(phrase, 'cards', CARD_CAM, CARD_TGT, focal, 'Dolly in', push, light='Daylight', key=40)
    s.box(bg, [0, -5.5, -.6], [14, 14, .05], name='backdrop')
    s.prop(photo, [0, .9, 0], h=1.2, fallback=('#fafafa', (1.0, 1.2, .04)))
    if hand: s.prop(hand, [0, 1.15, .05], h=.55, fallback=(SKIN, (.4, .5, .05)))
    return s

# ====================== SHOT LIST (see ../README.md) ======================
# 1-5 birthday ------------------------------------------------------------
# Dining room (home-dining when Codex delivers it; until then the bedroom stands in). TABLE = cake spot on the table top.
DIN = json.loads((HERE / 'dining.json').read_text()) if (HERE / 'dining.json').exists() else \
    {'table': [-.4, .72, -.4], 'liam': [-.4, 0, -1.25], 'mom': [.7, 0, -1.6], 'dad': [-1.5, 0, -1.6], 'banner': [-.4, 2.6, -2.9], 'cam': [-.4, 1.65, 1.7]}
T = DIN['table']
def birthday(s, liam_face='Laughing', photo=False, mom_photo=False):
    s.prop('birthday-cake-18', [T[0], T[1], T[2]], h=.5, fallback=('#f4b6c2', (.6, .45, .6)))
    s.prop('happy-18th-liam-banner', DIN['banner'], h=.4, fallback=('#f2d23c', (2.2, .4, .04)))
    s.prop('birthday-balloons', [DIN['banner'][0] + 1.7, 1.2, DIN['banner'][2] + .3], h=1.8)
    s.actor('liam', DIN['liam'], look=DIN['cam'], face=liam_face, hold='photo-glam-hand' if photo else None, hold_p=[0, .1, .35], hold_r=(-.2, 0, 0), hold_h=.32)
    s.actor('helena', DIN['mom'], look=DIN['cam'], act='Wave', face='Laughing', hold='photo-plain-hand' if mom_photo else None, hold_p=[0, .1, .2], hold_h=.32)
    return s
C = DIN['cam']
birthday(Shot('In this world', 'dining', C, [T[0], 1.25, T[2] - .6], 26, 'Dolly in', .5, light='Clear Day', key=30))
card('But only of', '#c9ced6', 'photo-plain-hand')
s = birthday(Shot('Most people got', 'dining', [C[0] + .3, 1.35, C[2] + .6], [T[0], 1.05, T[2] - .8], 22, 'Dolly in', .3, light='Clear Day', key=30), mom_photo=True)
s.actor('owen', DIN['dad'], look=DIN['cam'], face='Laughing')
card('like a hand', '#c9ced6', 'photo-wedding-ring')
card('or a hand', '#dcc9a6', 'photo-coffee-jake')
birthday(Shot('My photo showed', 'dining', [T[0], 1.75, T[2] + .9], [DIN['liam'][0], 1.55, DIN['liam'][2]], 30, 'Dolly in', .4, light='Clear Day', key=40), liam_face='Laughing', photo=True)
card('with perfect pink', '#e9b9c6', 'photo-glam-hand', push=.6)

# 8-9 two years, dreaming --------------------------------------------------
s = Shot('So for two', 'cards', CARD_CAM, CARD_TGT, 30, 'Dolly in', .3, key=40)
s.box('#bdbdbd', [0, -5.5, -.6], [14, 14, .05], name='backdrop').prop('calendar-jan-year2', [0, .95, 0], h=1.1, fallback=('#f3ead8', (.9, 1.1, .04)))
BED = [-2.05, .62, -1.6]
s = Shot('I was sure', 'room', [-.2, 1.75, -1.3], [-2.05, 1.6, -1.6], 26, 'Dolly in', .4, light='Clear Day', key=30)
s.actor('liam', BED, ry=math.pi / 2, act='Sit', face='Laughing', hold='photo-glam-hand', hold_p=[0, .05, .32], hold_h=.3)
s = Shot('the most beautiful', 'dream', [0, 1.5, 4.4], [0, 1.25, 0], 26, 'Dolly in', .4, light='Clear Day', key=40)
s.box('#f7c9dc', [0, -6, -1.2], [16, 16, .05], name='pink dream backdrop')
s.prop('sparkle-burst', [-.9, 2.3, .2], h=.5).prop('sparkle-burst', [1.0, 1.1, .3], h=.35)
s.actor('jessica', [0, 0, 0], look=[0, 0, 3.6], act='Wave', face='Soft Smile')

# 11-14 searching ------------------------------------------------------------
MAYA = [-10, .8, -15.15]          # school: Maya in the chair of the desk at (-10, z -16.2), facing the board (-z)
LEAN = {'head': [.25, 0, 0]}
s = Shot('I looked at', 'school', [-10.9, 1.9, -18.1], [-9.1, 1.55, -15.3], 20, 'Dolly in', .4, light='Daylight', key=30)
s.actor('maya', MAYA, ry=math.pi, act='Sit', face='Annoyed', hat='bear-ear-hat')
s.actor('liam', [-8.85, 0, -15.3], look=[-10, 0, -15.3], face='Serious', pose=LEAN, hold='magnifying-glass', hold_p=[.12, .05, .5], hold_r=(0, 0, .5), hold_h=.45, hold_joint='head')
s = Shot('at school', 'school', [-9.95, 3.0, -15.85], [-10, 1.25, -15.9], 30, 'Static', 0, light='Daylight', key=30)
s.prop('hand-plain', [-10, 1.29, -15.9], h=.3, r=(-math.pi / 2, 0, 0), fallback=(SKIN, (.25, .05, .3)))
s.prop('magnifying-glass', [-9.95, 1.6, -15.8], h=.45, r=(-math.pi / 2, 0, 0), fallback=('#d9b23c', (.3, .03, .3)))
BUS_AT = [2.0, .02, 8.0]          # suburban street: school bus parked, front +Z. Seats: right bench x .14..1.8, row 3 z -2.07..-1.16; aisle x +-.14
BX = lambda x, y, z: [BUS_AT[0] + x, BUS_AT[1] + y, BUS_AT[2] + z]
s = Shot('on the bus', 'sub', BX(4.6, 2.6, -1.0), BX(0, 2.35, -1.6), 20, 'Dolly in', .3, light='Daylight', key=40)
s.prop('school-bus', BUS_AT, h=3.365)
s.actor('avery', BX(.95, 1.15, -1.6), ry=math.pi / 2, act='Sit', face='Annoyed')  # window seat; the camera looks in through her window
s.actor('liam', BX(-.15, .6, -1.0), ry=math.pi / 2 + .5, face='Serious', pose=LEAN, hold='magnifying-glass', hold_p=[.12, .05, .5], hold_r=(0, 0, .5), hold_h=.45, hold_joint='head')
s = Shot('at the grocery', 'store', [-1.5, 1.75, -1.5], [-2.3, 1.5, .8], 26, 'Dolly in', .4, light='Daylight', key=30)
s.actor('priya', [-2.6, 0, .4], look=[-3.9, 0, .4], face='Neutral')
s.actor('liam', [-1.9, 0, 1.1], look=[-2.6, 0, .4], face='Serious', pose=LEAN, hold='magnifying-glass', hold_p=[.12, .05, .5], hold_r=(0, 0, .5), hold_h=.45, hold_joint='head')

# 15-38 the salon ------------------------------------------------------------
# Salon spots in set coordinates. glam-nails writes them to salon.json after Codex delivers; these are the corner-store stand-ins.
SAL = json.loads((HERE / 'salon.json').read_text()) if (HERE / 'salon.json').exists() else {
    'clerk': [1.2, 0, -2.0], 'customer': [.15, 0, .9], 'counter_top': [.6, 1.05, -1.0], 'station': [1.2, .75, -2.6],
    'door': [.5, 0, 3.6], 'wide_cam': [4.6, 2.9, 6.8], 'wide_tgt': [.3, 1.2, -1.6], 'facing': 0.0}
CLERK, CUST, TOP = SAL['clerk'], SAL['customer'], SAL['counter_top']
def liam(s, face='Flat', **kw): return s.actor('liam', CLERK, look=CUST, face=face, **kw)
def bruno(s, face='Smirk', **kw): return s.actor(BRUNO, CUST, look=CLERK, face=face, outfit=None, **kw)
def toward(a, b, d, up=0.):   # point d metres from a toward b, raised
    dx, dz = b[0] - a[0], b[2] - a[2]; L = math.hypot(dx, dz) or 1
    return [a[0] + dx / L * d, a[1] + up, a[2] + dz / L * d]
def head(p, h=2.0): return [p[0], p[1] + h * .86, p[2]]

s = Shot('I even got', 'salon', SAL['wide_cam'], SAL['wide_tgt'], 20, 'Dolly in', .4, light='Daylight', key=0)
liam(s, 'Neutral')
s = Shot('just so I', 'salon', toward(head(CLERK), CUST, 1.6, -.1), [SAL['station'][0], 1.0, SAL['station'][2]], 30, 'Dolly in', .3, key=30)
liam(s, 'Flat').prop('manicure-cushion', SAL['station'], h=.15, fallback=('#f0a7c7', (.4, .12, .3)))
s = Shot('Then one Saturday', 'salon', toward(head(CLERK), CUST, 2.2, -.2), head(CLERK), 30, 'Static', 0, key=40)
liam(s, 'Flat', act='Idle')
s = Shot('the door opened', 'salon', [SAL['door'][0] - 1.2, 1.3, SAL['door'][2] - 1.4], [SAL['door'][0], 1.2, SAL['door'][2]], 30, 'Dolly in', .4, key=30)
s.prop('glam-hand-spread', [SAL['door'][0] - .2, 1.2, SAL['door'][2] - .1], h=.5, r=(0, math.pi, 0), fallback=(SKIN, (.4, .5, .1)))
s.prop('sparkle-burst', [SAL['door'][0] - .4, 1.5, SAL['door'][2] - .3], h=.35)
s = Shot('A hand reached', 'salon', toward(head(CUST, 2.7), CLERK, 2.8, -1.2), head(CLERK), 26, 'Dolly in', .3, key=40)
liam(s, 'Laughing')
s.prop('glam-hand-on-counter', TOP, h=.5, r=(0, math.pi, 0), path=[(toward(TOP, CUST, .9, .2), 0), (TOP, .6)], fallback=(SKIN, (.4, .1, .5)))
INS_CAM = lambda d, up: [TOP[0] + .05, TOP[1] + up, TOP[2] + d]
s = Shot('Perfect pink nails', 'salon', toward(TOP, CLERK, .9, .45), TOP, 30, 'Dolly in', .5, key=40)
s.prop('glam-hand-on-counter', TOP, h=.5, r=(0, math.pi, 0)).prop('sparkle-burst', toward(TOP, CLERK, .2, .2), h=.25)
s = Shot('tiny heart ring', 'salon', toward(TOP, CLERK, .45, .25), TOP, 40, 'Dolly in', .5, key=40)
s.prop('glam-hand-on-counter', TOP, h=.5, r=(0, math.pi, 0))
s = Shot('glitter on every', 'salon', toward(TOP, CLERK, .6, .3), TOP, 34, 'Side tracking', .5, key=40)
s.prop('glam-hand-on-counter', TOP, h=.5, r=(0, math.pi, 0)).prop('sparkle-burst', toward(TOP, CLERK, .1, .25), h=.3)
s = Shot('My heart started', 'salon', toward(head(CLERK), CUST, 1.4, -.25), [CLERK[0], 1.45, CLERK[2]], 30, 'Dolly in', .5, key=40)
liam(s, 'Grin')
s.prop('beating-heart', [0, 0, 0], h=.25, pulse=(.8, 1.35, 6), fallback=('#d8233a', (.25, .25, .1)))
s.items[-1][1]['attach'] = 'torso'
# the look up the arm: a low camera behind Liam's shoulder, tilting up Bruno in steps
B_HEAD = head(CUST, 2.7)
low = toward(CUST, CLERK, 1.6, .9)
s = Shot('Slowly I looked', 'salon', low, [CUST[0], 1.2, CUST[2]], 30, 'Tilt', .5, key=40)
bruno(s, 'Smirk').prop('glam-hand-on-counter', TOP, h=.5, r=(0, math.pi, 0))
for i, up in enumerate([1.55, 1.9]):
    s = Shot('And up', 'salon', low, [CUST[0], up, CUST[2]], 30, 'Crane rise', .4, key=40)
    bruno(s, 'Smirk')
s = Shot('And up', 'salon', toward(CUST, CLERK, 1.2, .7), B_HEAD, 26, 'Static', 0, key=50)
bruno(s, 'Grin')
s = Shot('It was a', 'salon', toward(CUST, CLERK, 3.4, .6), [CUST[0], 1.4, CUST[2]], 20, 'Dolly in', .3, key=40)
bruno(s, 'Smirk')
s = Shot('with a giant', 'salon', toward(B_HEAD, CLERK, 1.1, -.05), B_HEAD, 30, 'Dolly in', .4, key=50)
bruno(s, 'Grin')
s = Shot('a leather jacket', 'salon', toward(CUST, CLERK, 1.1, 1.6), [CUST[0], 1.6, CUST[2]], 30, 'Tilt', .4, key=50)
bruno(s, 'Smirk')
s = Shot('and a skull', 'salon', toward(CUST, CLERK, .9, 2.1), [CUST[0], 2.1, CUST[2]], 30, 'Dolly in', .5, key=50)
bruno(s, 'Smirk')
s = Shot('I froze', 'salon', toward(head(CLERK), CUST, 1.2, -.15), head(CLERK), 32, 'Dolly in', .6, key=40)
liam(s, 'Worried').prop('sweat-drop', [0, 0, 0], h=.18)
s.items[-1][1]['attach'] = 'head'
s = Shot('The biker pulled', 'salon', toward(head(CLERK), CUST, 2.2, -.4), [CUST[0], 1.9, CUST[2]], 26, 'Dolly in', .3, key=40)
bruno(s, 'Smirk', hold='photo-plain-hand', hold_p=[0, .2, .4], hold_h=.5)
card('It showed my', '#c9ced6', 'photo-plain-hand')
s = Shot('He smiled and', 'salon', toward(B_HEAD, CLERK, 1.3, -.2), B_HEAD, 28, 'Dolly in', .5, key=50)
bruno(s, 'Laughing')
s = Shot('Hi Im Bruno', 'salon', toward(CUST, CLERK, 2.4, 1.3), [CUST[0], 1.9, CUST[2]], 24, 'Static', 0, key=50)
bruno(s, 'Laughing', act='Wave')
s = Shot('Then he wiggled', 'salon', toward(TOP, CLERK, .8, .5), [TOP[0], TOP[1] + .3, TOP[2]], 30, 'Handheld', .3, key=50)
s.prop('glam-hand-spread', [TOP[0], TOP[1] + .3, TOP[2]], h=.5, r=(0, math.pi, 0), swap=['glam-hand-wiggle-a', 'glam-hand-wiggle-b'])
s = Shot('So you like', 'salon', toward(head(CLERK), [CLERK[0] * 2 - CUST[0], 0, CLERK[2] * 2 - CUST[2]], 1.4, -.1), [CUST[0], 1.75, CUST[2]], 22, 'Dolly in', .2, key=50)
bruno(s, 'Smirk')
liam(s, 'Worried').prop('sweat-drop', [0, 0, 0], h=.18)
s.items[-1][1]['attach'] = 'head'

film.emit(OUT / 'soulmate-hand.blockfilm', 'soulmate-hand', 'Soulmate Hand')
