"""Build a .blockfilm from a JSON episode spec, so a new video is data, not code.

    python3 -m kit.spec ../episodes/_example/episode.json        (run from studio/)

Spec shape (see ENGINE.md for the full reference and episodes/_example/episode.json for a working one):
  id, name                      project id/name
  timeline                      path under studio/public to the voice timeline.json (words + duration)
  voice                         same-origin URL of the voice track (default /episodes/<id>/voice.wav)
  out                           output path under studio/public
  project                       extra project fields: lighting, grade, quality, captionStyle, captionY...
  sets   {key: {dir, x, hide}}  library set dir (null = empty void), world x offset (keep sets >= 600 m apart), entity names to hide
  cast   {role: {id, outfit, h}} story roles -> cast id, outfit and height, so a character looks the same in every shot
  shots  [ ... ]                in story order (cuts are found by phrase, scanning forward):
    at       phrase the cut lands on (or seconds)
    set      set key;  light: lighting preset;  key: optional key-light power
    camera   one of  {"set_camera": "Bed close"}            a named camera saved in the set
                     {"preset": "close", "subject": "hero", "toward": <pos>, ...overrides}   (kit/data/cameras.json)
                     {"two_shot": ["hero", "mom"], ...}     {"over_shoulder": ["hero", "mom"], ...}
                     {"cam": [x,y,z], "target": [x,y,z], "focal": 28, "move": "Dolly in", "strength": .4}
             plus optional "follow": "<role>" (camera travels with that actor) and any movement/strength/focal override
    actors   [{role, at, look, act, face, path, outfit, hold, ...}]   positions are [x,y,z] or a spot name from kit/data/spots/<dir>.json
    props    [{id, at, h, r}]
Positions are set-local; the kit adds the set's x offset."""
import json, sys
from pathlib import Path
from .timeline import Timeline
from .library import Library
from .film import Film
from .camera import frame, two_shot, over_shoulder, set_camera

STUDIO = Path(__file__).resolve().parent.parent
PASS = ('look', 'ry', 'outfit', 'act', 'face', 'pose', 'h', 'hold', 'hold_p', 'hold_r', 'hold_h', 'hat', 'hold_joint')

def build(spec_path):
    spec = json.loads(Path(spec_path).read_text())
    pub = STUDIO / 'public'
    lib = Library(pub)
    sets = {k: (v.get('dir'), v.get('x', 0), {n: True for n in v.get('hide', [])}) for k, v in spec['sets'].items()}
    film = Film(Timeline(pub / spec['timeline']), lib, sets)
    cast = spec.get('cast', {})

    for n, sh in enumerate(spec['shots'], 1):
        where = f'shot {n} ({sh.get("at")!r})'
        set_dir = sets[sh['set']][0]
        spots = lib.spots(set_dir) if set_dir else {}
        def pos(v):
            if isinstance(v, str):
                if v not in spots: sys.exit(f'{where}: no spot {v!r} in kit/data/spots/{set_dir}.json (have {sorted(spots)})')
                return spots[v]
            return v
        # actors first, so cameras can frame them by role
        actors = []
        for a in sh.get('actors', []):
            role = cast.get(a['role'], {'id': a['role']})
            kw = {k: a[k] for k in PASS if k in a}
            kw.setdefault('outfit', role.get('outfit')); kw.setdefault('h', role.get('h'))
            if 'path' in a: kw['path'] = [(pos(p), f) for p, f in a['path']]
            actors.append((a['role'], role['id'], pos(a['at']), kw))
        placed = {r: (p, kw.get('h') or lib.height(cid)) for r, cid, p, kw in actors}
        for r, cid, p, kw in actors:   # look at a spot, another actor's role, or a point
            if isinstance(kw.get('look'), str): kw['look'] = placed[kw['look']][0] if kw['look'] in placed else pos(kw['look'])
        def subject(v):
            if isinstance(v, str) and v in placed: return placed[v]
            return pos(v), 2.0

        c = dict(sh['camera']); follow = c.pop('follow', None)
        common = {k: c.pop(k) for k in ('focal', 'move', 'strength') if k in c}
        if 'set_camera' in c:
            cam = set_camera(lib, set_dir, c.pop('set_camera'), **common)
        elif 'preset' in c:
            p, h = subject(c.pop('subject'))
            toward = pos(c.pop('toward')) if 'toward' in c else None
            cam = frame(c.pop('preset'), p, toward, h, **common, **c)
        elif 'two_shot' in c:
            (pa, h), (pb, _) = (subject(r) for r in c.pop('two_shot'))
            cam = two_shot(pa, pb, pos(c.pop('toward')) if 'toward' in c else None, h, **common, **c)
        elif 'over_shoulder' in c:
            (po, h), (pt, _) = (subject(r) for r in c.pop('over_shoulder'))
            cam = over_shoulder(po, pt, h, **common, **c)
        else:
            cam = {'cam': c['cam'], 'target': c['target'], 'focal': c.get('focal', 28), 'move': c.get('move', 'Static'), 'strength': c.get('strength', .4)}
            cam.update(common)
        if follow:   # engine adds (actor aim - target) to the camera, so aim the target at the actor's tracking point
            p, _ = subject(follow); cam['target'] = [p[0], p[1] + 1.38, p[2]]; cam['move'] = common.get('move', 'Follow')

        at = sh['at']
        shot = film.Shot(at, sh['set'], camera=cam, light=sh.get('light', spec.get('project', {}).get('lighting', 'Daylight')),
                         key=sh.get('key', 0), follow=cast.get(follow, {'id': follow})['id'] if follow else None)
        for role, cid, p, kw in actors: shot.actor(cid, p, **kw)
        for pr in sh.get('props', []):
            shot.prop(pr['id'], pos(pr['at']), h=pr.get('h'), r=tuple(pr.get('r', (0, 0, 0))))

    out = pub / spec['out']; out.parent.mkdir(parents=True, exist_ok=True)
    film.emit(out, spec['id'], spec['name'], voice=spec.get('voice'), **spec.get('project', {}))
    print('wrote', out, '-> open /' + spec['out'])
    return out

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    build(sys.argv[1])
