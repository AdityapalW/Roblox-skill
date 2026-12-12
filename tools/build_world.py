"""World cache for one episode: the set, cast and lighting as a studio project the engine can load.
Generated from episodes/<id>/episode.json by the dev server whenever that file is newer. Never edit the output:
episode.json is the only source of truth.
    python3 tools/build_world.py episodes/<id>
Sets of our own (assets/sets/<dir>/set.json, made with tools/asset-kit.mjs) are unknown to the studio builder: it gets
an empty set in their place, and their models are added to the finished project here, at authored size."""
import json, os, sys, tempfile
from pathlib import Path

STUDIO = Path.home() / 'Documents/Youtube-Roblox-Skill/studio'
sys.path.insert(0, str(STUDIO)); sys.dont_write_bytecode = True
from kit.spec import build

ROOT = Path(__file__).resolve().parent.parent
OURS = Path(os.environ.get('ASSETS_DIR') or ROOT / 'assets')
folder = Path(sys.argv[1]).resolve()
ep = json.loads((folder / 'episode.json').read_text())
PRESETS = ROOT / 'characters'
# a cast entry may name a saved character preset (characters/<name>.json); its own fields win
ep['cast'] = {role: {**(json.loads((PRESETS / f"{c['character']}.json").read_text()) if 'character' in c else {}), **c} for role, c in ep['cast'].items()}
SETS = ep.get('sets') or {'main': ep['set']}   # {key: {dir, hide}}; `set` is the one-set short form
ours = {key: json.loads(f.read_text()) for key, s in SETS.items() if s.get('dir') and (f := OURS / 'sets' / s['dir'] / 'set.json').exists()}
placements = {}
for path in sorted((OURS / 'sets').glob('*/set.json')):
    room = json.loads(path.read_text())
    placement = room.get('placement')
    if placement:
        placements.setdefault(placement['dir'], []).append(room)
cache = folder / '.cache'; cache.mkdir(exist_ok=True)
tmp = Path(tempfile.mkdtemp())
# the studio builder wants a voice timeline; the world has one endless shot, so a stub does
(tmp / 'timeline.json').write_text(json.dumps({'duration': 3600 + len(SETS) + 1, 'words': [{'w': 'world', 's': 0, 'e': 1, 'sp': 'N', 'line': 0}]}))
spec = {
    'id': ep['id'], 'name': ep.get('title', ep['id']), 'timeline': str(tmp / 'timeline.json'), 'out': str(cache / 'world.blockfilm'),
    'project': ep.get('look', {}),
    'sets': {key: {'dir': None if key in ours else s.get('dir'), 'x': 600 * i, 'hide': s.get('hide', [])} for i, (key, s) in enumerate(SETS.items())},
    'cast': {role: {k: c[k] for k in ('id', 'outfit', 'h') if k in c} for role, c in ep['cast'].items()},
    # one endless shot in the first set holds the cast; a 1 s shot per further set only makes the builder include it
    'shots': [{'at': 0 if i == 0 else 3600 + i, 'set': key, 'camera': {'cam': [0, 2, 20], 'target': [0, 1, 0]},
               'actors': [{'role': role, 'at': [0, 0, 0]} for role in ep['cast']] if i == 0 else []} for i, key in enumerate(SETS)],
}
(tmp / 'spec.json').write_text(json.dumps(spec))
try: build(tmp / 'spec.json')
finally:
    for f in tmp.iterdir(): f.unlink()
    tmp.rmdir()

if ours or any(s.get('dir') in placements for s in SETS.values()):
    out = cache / 'world.blockfilm'; doc = json.loads(out.read_text())

    def add_models(key, i, room, prefix, placement=None):
        origin = placement['origin'] if placement else [0, 0, 0]
        scale = placement['scale'] if placement else [1, 1, 1]
        for n, model in enumerate(room['models']):
            lo, hi = model['bounds']['min'], model['bounds']['max']
            asset = f"ours-{room['dir']}-{n}"
            doc['assets'][asset] = {'name': room['name'], 'type': 'model',
                                    'data': f"/assets/sets/{room['dir']}/{model['file']}"}
            centre = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]
            p = [origin[axis] + centre[axis] * scale[axis] for axis in range(3)]
            p[0] += 600 * i
            doc['entities'].append({'id': f'{key}-{prefix}-{n}', 'name': room['name'], 'kind': 'model',
                                    'asset': asset, 'modelHeight': hi[1] - lo[1],
                                    'p': p, 'r': [0, 0, 0], 's': scale})

        for n, light in enumerate(room.get('lights', [])):
            p = [origin[axis] + light['p'][axis] * scale[axis] for axis in range(3)]
            p[0] += 600 * i
            doc['entities'].append({'id': f'{key}-{prefix}-light-{n}', 'name': light['name'],
                                    'kind': 'light', 'asset': 'Point Light', 'p': p,
                                    'r': [0, 0, 0], 's': [1, 1, 1],
                                    'color': light['color'], 'power': light['power']})

    for i, (key, spec_set) in enumerate(SETS.items()):
        if key in ours:
            add_models(key, i, ours[key], 'ours')
        for n, room in enumerate(placements.get(spec_set.get('dir'), [])):
            placement = room['placement']
            if base := placement.get('baseModel'):
                doc['assets'][base['asset']]['data'] = f"/assets/sets/{room['dir']}/{base['file']}"
            add_models(key, i, room, f'placed-{n}', placement)
    out.write_text(json.dumps(doc))
