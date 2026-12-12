"""Builds <folder>/<name>.blockfilm from <folder>/<name>_episode.json (name defaults to "studio") with the studio's own spec builder.
Reads the studio library in place; writes only inside this repo.
    python3 tools/build_studio_side.py <episode folder> [name]"""
import json, os, sys, tempfile
from pathlib import Path

STUDIO = Path.home() / 'Documents/Youtube-Roblox-Skill/studio'
sys.path.insert(0, str(STUDIO)); sys.dont_write_bytecode = True
from kit.spec import build

folder = Path(sys.argv[1]).resolve(); name = sys.argv[2] if len(sys.argv) > 2 else 'studio'
spec = json.loads((folder / f'{name}_episode.json').read_text())
spec['timeline'], spec['out'] = str(folder / 'timeline.json'), str(folder / f'{name}.blockfilm')   # absolute: stays out of studio/public
with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f: json.dump(spec, f)
try: build(f.name)
finally: os.unlink(f.name)
