"""Film: shot registry + .blockfilm writer (generalised from episode 05's build.py).
Coordinates given to Shot are SET-LOCAL; W() adds the set's world x offset."""
import json, math, re
from pathlib import Path

def face_to(a, b): return math.atan2(b[0] - a[0], b[2] - a[2])

class Shot:
    film = None   # bound by Film.__init__ (each Film gets its own Shot subclass)
    def __init__(self, phrase, set_key, cam=None, target=None, focal=28, move='Dolly in', strength=.4, light='Daylight', key=0, cam_path=None, camera=None, follow=None):
        self.start = self.film.timeline.at(phrase) if isinstance(phrase, str) else phrase
        if camera:   # dict from kit.camera.frame/two_shot/over_shoulder/set_camera
            cam, target, focal, move, strength = camera['cam'], camera['target'], camera['focal'], camera['move'], camera['strength']
        self.set, self.cam, self.target, self.focal, self.move, self.strength, self.light, self.key = set_key, cam, target, focal, move, strength, light, key
        self.cam_path = cam_path   # [(cam, target, fraction)]
        self.follow = follow       # cast id of an actor in this shot: the camera aims at and travels with them
        self.items = []
        self.film.shots.append(self)
    def actor(self, who, p, look=None, ry=0., outfit=None, act=None, face=None, pose=None, h=None, hold=None, hold_p=None, hold_r=(0, 0, 0), hold_h=.3, poses=None, hat=None, hold_joint='rightHand', path=None):
        """path: [(point, fraction of the shot)] position keys; the rig walks (or runs above 3.2 m/s) automatically."""
        self.items.append(('actor', dict(who=who, p=p, look=look, ry=ry, outfit=outfit, act=act, face=face, pose=pose, h=h, hold=hold, hold_p=hold_p, hold_r=hold_r, hold_h=hold_h, poses=poses, hat=hat, hold_joint=hold_joint, path=path)))
        return self
    def prop(self, pid, p, h=None, r=(0, 0, 0), path=None, pulse=None, swap=None, fallback=('#ffffff', (1, 1, 1))):
        self.items.append(('prop', dict(pid=pid, p=p, h=h, r=list(r), path=path, pulse=pulse, swap=swap, fallback=fallback)))
        return self
    def box(self, color, p, s, r=(0, 0, 0), name='card'):
        self.items.append(('box', dict(color=color, p=p, s=s, r=list(r), name=name)))
        return self

class Film:
    def __init__(self, timeline, library, sets):
        """sets: {key: (set dir or None for a void, world x offset, {entity name: hidden})}"""
        self.timeline, self.lib, self.sets = timeline, library, sets
        self.shots, self.missing = [], set()
        self.Shot = type('Shot', (Shot,), {'film': self})

    def W(self, set_key, p): return [round(p[0] + self.sets[set_key][1], 4), round(p[1], 4), round(p[2], 4)]

    def emit(self, path, id, name, voice=None, **project_fields):
        """Write the project to `path`; project_fields override the defaults (lighting, grade, ratio, captionStyle...)."""
        lib, W, END, WORDS = self.lib, self.W, self.timeline.duration, self.timeline.words
        SHOTS, missing = self.shots, self.missing
        SHOTS.sort(key=lambda s: s.start)
        SHOTS[0].start = 0
        for i, sh in enumerate(SHOTS):
            sh.end = SHOTS[i + 1].start if i + 1 < len(SHOTS) else END
            if sh.end - sh.start < .3: print('warning: short shot', i + 1, round(sh.end - sh.start, 2))
        entities, keys, clips, assets = [], [], [], {}
        uid = [0]
        def nid(p): uid[0] += 1; return f'{p}{uid[0]}'
        PROPS, OUTFITS, INDEX, PUB = lib.props, lib.outfits, lib.sets, lib.public

        used = {s.set for s in SHOTS}
        for key, (d, ox, overrides) in self.sets.items():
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
                    e = {'id': eid, 'name': f'{who} · shot {i + 1}', 'kind': 'actor', 'asset': aid, 'p': p0, 'r': [0, round(ry, 4), 0], 's': [1, 1, 1], 'modelHeight': it['h'] or lib.height(who)}
                    if it['outfit']:
                        oid = 'outfit-' + it['outfit']; o = OUTFITS[it['outfit']]
                        assets.setdefault(oid, {'name': o['label'], 'type': 'model', 'data': '/cast/' + o['file']})
                        e['outfit'] = oid
                    if it['pose']: e['pose'] = it['pose']
                    entities.append(e); vis(eid, a, b); last_actor = eid
                    if it.get('path'):
                        for pt, f in it['path']: keys.append({'id': nid('k'), 'entity': eid, 'time': round(a + (b - a) * f, 3), 'p': W(sh.set, pt), 'ease': .3})
                    if sh.follow == who:   # engine: camera aims at `look` and its position moves with them under 'Follow'
                        cam_e = next(c for c in entities if c['id'] == cid); cam_e['look'] = eid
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
                if it.get('attach'):   # set by callers after .prop(): 'head' (sweat drop) or 'torso' (heart)
                    eid = prop_entity(it['pid'], list(it['p']), it['h'], it['r'], f'{it["pid"]} · shot {i + 1}', it['fallback'])
                    entities[-1].update(attach=last_actor, attachJoint='head')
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

        # voice and captions: one uppercase word at a time
        assets['voice'] = {'name': 'Narration and dialogue', 'type': 'audio', 'data': voice or f'/episodes/{id}/voice.wav'}
        clips.append({'id': 'voice', 'track': 'audio', 'name': 'Voice', 'start': 0, 'end': END, 'source': 'voice', 'volume': 1})
        for i, w in enumerate(WORDS):
            text = re.sub(r'[.,;:"…]', '', w['w']).upper().strip()
            if not text: continue
            nxt = WORDS[i + 1]['s'] if i + 1 < len(WORDS) else w['e'] + .4
            end = nxt if nxt - w['e'] < .6 else w['e'] + .25
            clips.append({'id': nid('c'), 'track': 'caption', 'name': text, 'start': round(w['s'], 3), 'end': round(min(end, END), 3), 'text': text})

        project = {'version': 1, 'id': id, 'name': name, 'duration': round(END, 2), 'entities': entities, 'keys': keys, 'clips': clips, 'assets': assets,
                   'lighting': 'Clear Day', 'grade': 'Story', 'ratio': '9:16', 'quality': 'Cinematic', 'guides': False, 'safe': False, 'safeMargin': 10,
                   'captionStyle': 'Bold Mixed', 'captionY': .19}
        project.update(project_fields)
        Path(path).write_text(json.dumps(project))
        n = len(SHOTS)
        print(f'{n} shots, avg {END / n:.2f}s, {len(entities)} entities, {len(keys)} keys, {len(clips)} clips, sets: {sorted(used)}')
        print('cuts:', ' '.join(f'{k + 1}:{s.start:.2f}' for k, s in enumerate(SHOTS)))
        if missing: print('placeholders for', len(missing), 'missing props:', ' '.join(sorted(missing)))
        return project
