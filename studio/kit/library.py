"""Everything a build reads from studio/public: cast, wardrobe, prop packs, sets; plus kit/data (heights, spots)."""
import json
from pathlib import Path

DATA = Path(__file__).parent / 'data'

class Library:
    def __init__(self, public_dir, packs=None):
        """packs: optional list of prop pack names in priority order (first wins on duplicate ids)."""
        self.public = Path(public_dir)
        self.cast = json.load(open(self.public / 'cast/manifest.json'))
        self.outfits = {o['id']: o for o in json.load(open(self.public / 'cast/wardrobe.json'))}
        self.sets = {e['dir']: e for e in json.load(open(self.public / 'environments/index.json'))}
        self.props = {}
        self._load_props(packs)
        f = DATA / 'characters.json'
        self._chars = json.load(open(f)) if f.exists() else {}
        self._cams = {}

    def _load_props(self, packs):
        idx = self.public / 'props/index.json'
        if packs is None:
            packs = [p['pack'] for p in json.load(open(idx))] if idx.exists() else sorted(f.parent.name for f in (self.public / 'props').glob('*/manifest.json'))
        for pack in packs:
            f = self.public / f'props/{pack}/manifest.json'
            if not f.exists(): continue
            for p in json.load(open(f)):
                pid = 'user-' + p['id'] if pack == 'assets' and p['id'] in self.props else p['id']   # same rule as episode 02
                self.props.setdefault(pid, dict(p, pack=pack))

    def height(self, cast_id):
        return self._chars.get(cast_id, {}).get('height', 2.0)

    def set_cameras(self, set_dir):
        """{name: {p, target, focal, movement}} for the named camera entities in a set file."""
        if set_dir not in self._cams:
            doc = json.load(open(self.public / 'environments' / self.sets[set_dir]['project']))
            self._cams[set_dir] = {e['name']: {k: e.get(k) for k in ('p', 'target', 'focal', 'movement')} for e in doc['entities'] if e['kind'] == 'camera'}
        return self._cams[set_dir]

    def spots(self, set_dir):
        """{name: [x, y, z]} from kit/data/spots/<set_dir>.json (set-local positions)."""
        f = DATA / 'spots' / f'{set_dir}.json'
        return {k: v['p'] for k, v in json.load(open(f)).items()} if f.exists() else {}
