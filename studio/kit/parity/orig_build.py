"""Builds studio/public/episodes/soulmate-hand/soulmate-hand.blockfilm from the voice timeline and the shots below.
Run: python3 assemble.py && python3 build.py   (no server needed). Then open it in the Studio editor (Import) and save it there.

Same structure as One Call (episodes/02-one-call/production/build.py), which is what the editor's own Place actions make:
library sets are 'set-root' groups at a world offset, cast actors use cast-<id>, wardrobe donors outfit-<id>, props
prop-<pack>-<id>, all with same-origin library URLs. Every shot owns its own actors and props (visible only during it).
Cuts are found by the WORD the reference cuts on (reference/ref-words.tsv), so pacing changes never break them.
Anything the Codex pack hasn't delivered yet falls back to a plain coloured box so the cut still plays."""
import json, math, re, sys
from pathlib import Path

HERE = Path('/Users/waraichmac/Documents/Youtube-Roblox-Skill/episodes/05-soulmate-hand/production')
STUDIO = Path('/Users/waraichmac/Documents/Youtube-Roblox-Skill/studio')
PUB = STUDIO / 'public'
OUT = Path('/private/tmp/claude-501/-Users-waraichmac--claude-spares-spare-x7IU3A/1037c578-5637-45a9-bc9f-7bb5e01ec2ee/scratchpad/kit-port/out_orig'); OUT.mkdir(exist_ok=True)
TL = json.loads((PUB / 'episodes/soulmate-hand/timeline.json').read_text())
WORDS, END = TL['words'], TL['duration']
INDEX = {e['dir']: e for e in json.loads((PUB / 'environments/index.json').read_text())}
CAST = json.loads((PUB / 'cast/manifest.json').read_text())

# ---------- world layout: sets far apart (camera far plane is 240 m) ----------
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
def W(set_key, p): return [round(p[0] + SETS[set_key][1], 4), round(p[1], 4), round(p[2], 4)]

# ---------- library ----------
PROPS = {}
for pack in ['guardians', 'one-call', 'last-ten', 'fx', 'soulmate-hand']:
    f = PUB / f'props/{pack}/manifest.json'
    if f.exists():
        for p in json.loads(f.read_text()):
            PROPS.setdefault(p['id'], dict(p, pack=pack))
OUTFITS = {o['id']: o for o in json.loads((PUB / 'cast/wardrobe.json').read_text())}
BRUNO = 'bruno' if 'bruno' in CAST else 'brock'
HEIGHT = {'liam': 2.0, 'jessica': 1.95, 'avery': 1.95, 'owen': 2.0, 'maya': 1.95, 'priya': 2.0, 'helena': 2.0, BRUNO: 2.7}
SKIN = '#f1c9a5'
missing = set()
import os
DEBUG_TOP = os.environ.get('DEBUG_TOP', '').split(',')

# ---------- word lookup ----------
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
cursor = 0
def at(phrase, lead=.08):
    """Start time of the next occurrence of phrase at or after the cursor (cuts land just before the word)."""
    global cursor
    toks = [norm(t) for t in phrase.split()]
    for i in range(cursor, len(WORDS) - len(toks) + 1):
        if all(norm(WORDS[i + k]['w']) == toks[k] for k in range(len(toks))):
            cursor = i + 1
            return max(0, WORDS[i]['s'] - lead)
    sys.exit(f'phrase not found after word {cursor}: {phrase!r}')

def face_to(a, b): return math.atan2(b[0] - a[0], b[2] - a[2])

SHOTS = []
class Shot:
    def __init__(self, phrase, set_key, cam, target, focal=28, move='Dolly in', strength=.4, light='Daylight', key=0, cam_path=None):
        self.start = at(phrase) if isinstance(phrase, str) else phrase
        self.set, self.cam, self.target, self.focal, self.move, self.strength, self.light, self.key = set_key, cam, target, focal, move, strength, light, key
        self.cam_path = cam_path   # [(cam, target, fraction)]
        self.items = []
        SHOTS.append(self)
    def actor(self, who, p, look=None, ry=0., outfit=None, act=None, face=None, pose=None, h=None, hold=None, hold_p=None, hold_r=(0, 0, 0), hold_h=.3, poses=None, hat=None, hold_joint='rightHand'):
        self.items.append(('actor', dict(who=who, p=p, look=look, ry=ry, outfit=outfit, act=act, face=face, pose=pose, h=h, hold=hold, hold_p=hold_p, hold_r=hold_r, hold_h=hold_h, poses=poses, hat=hat, hold_joint=hold_joint)))
        return self
    def prop(self, pid, p, h=None, r=(0, 0, 0), path=None, pulse=None, swap=None, fallback=('#ffffff', (1, 1, 1))):
        self.items.append(('prop', dict(pid=pid, p=p, h=h, r=list(r), path=path, pulse=pulse, swap=swap, fallback=fallback)))
        return self
    def box(self, color, p, s, r=(0, 0, 0), name='card'):
        self.items.append(('box', dict(color=color, p=p, s=s, r=list(r), name=name)))
        return self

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

# ====================== EMIT ======================
SHOTS.sort(key=lambda s: s.start)
SHOTS[0].start = 0
for i, sh in enumerate(SHOTS):
    sh.end = SHOTS[i + 1].start if i + 1 < len(SHOTS) else END
    if sh.end - sh.start < .3: print('warning: short shot', i + 1, round(sh.end - sh.start, 2))

entities, keys, clips, assets = [], [], [], {}
uid = [0]
def nid(p): uid[0] += 1; return f'{p}{uid[0]}'

used = {s.set for s in SHOTS}
for key, (d, ox, overrides) in SETS.items():
    if key not in used: continue
    root = f'{key}-root'
    if d is None:
        entities.append({'id': root, 'name': f'{key.title()} cards', 'kind': 'group', 'asset': 'set-root', 'p': [ox, 0, 0], 'r': [0, 0, 0], 's': [1, 1, 1]})
        continue
    idx = INDEX[d]; doc = json.loads((PUB / 'environments' / idx['project']).read_text())
    entities.append({'id': root, 'name': f'{doc["name"]} ({key})', 'kind': 'group', 'asset': 'set-root', 'p': [ox, 0, 0], 'r': [0, 0, 0], 's': [1, 1, 1]})
    for e in doc['entities']:
        if e['kind'] == 'camera': continue
        c = dict(e, id=f'{key}-{e["id"]}'[:80], parent=f'{key}-{e["parent"]}' if e.get('parent') else root)
        if e['asset'] in doc['assets']:
            aid = f'{d}-{e["asset"]}'[:80]; c['asset'] = aid
            f = idx['files'].get(e['asset'])
            assets.setdefault(aid, dict(doc['assets'][e['asset']], data=f'/environments/{d}/{f}') if f else doc['assets'][e['asset']])
        if e['name'] in overrides:
            if overrides[e['name']]: c['hidden'] = True
            else: c.pop('hidden', None)
        entities.append(c)

def vis(eid, a, b):
    if a > 0: keys.append({'id': nid('v'), 'entity': eid, 'time': 0, 'visible': False})
    keys.append({'id': nid('v'), 'entity': eid, 'time': round(a, 3), 'visible': True})
    if b < END: keys.append({'id': nid('v'), 'entity': eid, 'time': round(b, 3), 'visible': False})

def prop_entity(pid, p, h, r, name, fallback=('#ffffff', (.3, .3, .3))):
    if pid not in PROPS:   # not delivered yet: a plain box of the right size and colour
        missing.add(pid); eid = nid('p'); col, sz = fallback
        entities.append({'id': eid, 'name': name + ' (placeholder)', 'kind': 'prop', 'asset': 'Box', 'p': p, 'r': r, 's': list(sz), 'color': col})
        return eid
    pr = PROPS[pid]; pk = pr['pack']; aid = f'prop-{pk}-{pr["id"]}'
    assets.setdefault(aid, {'name': pr['label'], 'type': 'model', 'data': pr.get('url') or f'/props/{pk}/' + pr['file']})
    eid = nid('p')
    entities.append({'id': eid, 'name': name, 'kind': 'model', 'asset': aid, 'p': p, 'r': r, 's': [1, 1, 1], 'modelHeight': round(h or pr['height'], 4)})
    return eid

for i, sh in enumerate(SHOTS):
    a, b = sh.start, sh.end
    cid = f'cam{i}'
    if str(i + 1) in os.environ.get('DEBUG_SIDE', '').split(','):
        sh.cam, sh.focal, sh.move = [sh.target[0] + 7, sh.target[1] + .3, sh.target[2]], 22, 'Static'
    if str(i + 1) in DEBUG_TOP:   # look straight down on the shot's target (debug stills only)
        sh.cam, sh.focal, sh.move = [sh.target[0], sh.target[1] + 7, sh.target[2] + .01], 18, 'Static'
    entities.append({'id': cid, 'name': f'Shot {i + 1}', 'kind': 'camera', 'asset': 'Film Camera', 'p': W(sh.set, sh.cam), 'r': [0, 0, 0], 's': [1, 1, 1],
                     'target': W(sh.set, sh.target), 'focal': sh.focal, 'movement': sh.move, 'strength': sh.strength, 'ease': .5})
    clips.append({'id': f'shot{i}', 'track': 'shot', 'name': f'Shot {i + 1}', 'start': round(a, 3), 'end': round(b, 3), 'entity': cid})
    clips.append({'id': nid('l'), 'track': 'lighting', 'name': sh.light, 'start': round(a, 3), 'end': round(b, 3), 'light': sh.light})
    if sh.key:
        cp, tp = sh.cam, sh.target
        kp = [cp[0] + (tp[0] - cp[0]) * .45 + .4, cp[1] + .5, cp[2] + (tp[2] - cp[2]) * .45]
        lid = nid('key'); entities.append({'id': lid, 'name': f'Key light · shot {i + 1}', 'kind': 'light', 'asset': 'Point Light', 'p': W(sh.set, kp), 'r': [0, 0, 0], 's': [1, 1, 1],
                                          'color': '#fff1e0', 'power': sh.key}); vis(lid, a, b)
    last_actor = None
    for kind, it in sh.items:
        if kind == 'box':
            eid = nid('b'); entities.append({'id': eid, 'name': f'{it["name"]} · shot {i + 1}', 'kind': 'prop', 'asset': 'Box', 'p': W(sh.set, it['p']), 'r': it['r'], 's': it['s'], 'color': it['color']})
            vis(eid, a, b); continue
        if kind == 'actor':
            who = it['who']; aid = 'cast-' + who
            assets.setdefault(aid, {'name': who.title(), 'type': 'model', 'data': f'/cast/{who}.glb'})
            p0 = W(sh.set, it['p'])
            ry = face_to(it['p'], it['look']) if it['look'] else it['ry']
            eid = nid('a')
            e = {'id': eid, 'name': f'{who} · shot {i + 1}', 'kind': 'actor', 'asset': aid, 'p': p0, 'r': [0, round(ry, 4), 0], 's': [1, 1, 1], 'modelHeight': it['h'] or HEIGHT[who]}
            if it['outfit']:
                oid = 'outfit-' + it['outfit']; o = OUTFITS[it['outfit']]
                assets.setdefault(oid, {'name': o['label'], 'type': 'model', 'data': '/cast/' + o['file']})
                e['outfit'] = oid
            if it['pose']: e['pose'] = it['pose']
            entities.append(e); vis(eid, a, b); last_actor = eid
            if it['hold']:
                pe = prop_entity(it['hold'], list(it['hold_p'] or [0, 0, 0]), it['hold_h'], list(it['hold_r']), f'{it["hold"]} · {who} {i + 1}', ('#fafafa', (.25, .3, .02)))
                entities[-1].update(attach=eid, attachJoint=it['hold_joint']); vis(pe, a, b)
            if it['hat']:
                pe = prop_entity(it['hat'], [0, .22, 0], .35, [0, 0, 0], f'{it["hat"]} · {who} {i + 1}', ('#c8506a', (.6, .3, .6)))
                entities[-1].update(attach=eid, attachJoint='head'); vis(pe, a, b)
            if it['act']:
                clips.append({'id': nid('ac'), 'track': 'action', 'name': it['act'], 'start': round(max(0, a - 1.5) if it['act'] == 'Sit' else a, 3), 'end': round(b, 3), 'entity': eid, 'action': it['act'], 'loop': it['act'] in ('Idle', 'Wave', 'Cheer'), 'speed': 1})
            if it['face']:
                clips.append({'id': nid('f'), 'track': 'face', 'name': it['face'], 'start': round(a, 3), 'end': round(b, 3), 'entity': eid, 'face': it['face']})
            continue
        # prop
        if it.get('attach'):
            eid = prop_entity(it['pid'], list(it['p']), it['h'], it['r'], f'{it["pid"]} · shot {i + 1}', it['fallback'])
            entities[-1].update(attach=last_actor, attachJoint='head' if it['attach'] == 'head' else 'head')
            if it['attach'] == 'torso': entities[-1]['p'] = [0, -.75, .32]   # on the chest, below the head joint
            if it['attach'] == 'head': entities[-1]['p'] = [.32, .15, .1]    # sweat drop at the temple
        else:
            eid = prop_entity(it['pid'], W(sh.set, it['p']), it['h'], it['r'], f'{it["pid"]} · shot {i + 1}', it['fallback'])
        base_s = entities[-1]['s']
        if it['swap']:   # pose models swapped in turn (finger wiggle): every model visible in its own slices
            ids = [eid] + [prop_entity(pid, W(sh.set, it['p']), it['h'], it['r'], f'{pid} · shot {i + 1}', it['fallback']) for pid in it['swap']]
            n = 9; step = (b - a) / n
            for e2 in ids: keys.append({'id': nid('v'), 'entity': e2, 'time': 0, 'visible': False})
            for k in range(n):
                e2 = ids[k % len(ids)]
                keys.append({'id': nid('v'), 'entity': e2, 'time': round(a + k * step, 3), 'visible': True})
                keys.append({'id': nid('v'), 'entity': e2, 'time': round(a + (k + 1) * step - .001, 3), 'visible': False})
            continue
        vis(eid, a, b)
        if it['path']:
            for pt, f in it['path']: keys.append({'id': nid('k'), 'entity': eid, 'time': round(a + (b - a) * f, 3), 'p': W(sh.set, pt), 'ease': .3})
        if it['pulse']:   # lub-dub: scale keys between lo and hi, `beats` times through the shot
            lo, hi, beats = it['pulse']; step = (b - a) / beats
            for k in range(beats):
                for f, m in [(0, lo), (.18, hi), (.36, lo * 1.05), (.5, hi * .9), (.75, lo)]:
                    keys.append({'id': nid('k'), 'entity': eid, 'time': round(a + (k + f) * step, 3), 's': [round(x * m, 4) for x in base_s], 'ease': .2})

# voice and captions: one uppercase word at a time, upper third (reference style)
assets['voice'] = {'name': 'Narration and dialogue', 'type': 'audio', 'data': '/episodes/soulmate-hand/voice.wav'}
clips.append({'id': 'voice', 'track': 'audio', 'name': 'Voice', 'start': 0, 'end': END, 'source': 'voice', 'volume': 1})
for i, w in enumerate(WORDS):
    text = re.sub(r'[.,;:"…]', '', w['w']).upper().strip()
    if not text: continue
    nxt = WORDS[i + 1]['s'] if i + 1 < len(WORDS) else w['e'] + .4
    end = nxt if nxt - w['e'] < .6 else w['e'] + .25
    clips.append({'id': nid('c'), 'track': 'caption', 'name': text, 'start': round(w['s'], 3), 'end': round(min(end, END), 3), 'text': text})

project = {'version': 1, 'id': 'soulmate-hand', 'name': 'Soulmate Hand', 'duration': round(END, 2), 'entities': entities, 'keys': keys, 'clips': clips, 'assets': assets,
           'lighting': 'Clear Day', 'grade': 'Story', 'ratio': '9:16', 'quality': 'Cinematic', 'guides': False, 'safe': False, 'safeMargin': 10,
           'captionStyle': 'Bold Mixed', 'captionY': .19}
(OUT / 'soulmate-hand.blockfilm').write_text(json.dumps(project))
n = len(SHOTS)
print(f'{n} shots, avg {END / n:.2f}s, {len(entities)} entities, {len(keys)} keys, {len(clips)} clips, sets: {sorted(used)}')
print('cuts:', ' '.join(f'{k + 1}:{s.start:.2f}' for k, s in enumerate(SHOTS)))
if missing: print('placeholders for', len(missing), 'missing props:', ' '.join(sorted(missing)))
