"""Writes the kit's sound effects as files: public/audio/sfx/<name>.wav (48 kHz mono, peak-normalised).
The sounds are synthesised by roblox-shorts kit/mix.py, read in place; the editor preview and the final mix both use
these files. Run once with the kit's Python (it has numpy and soundfile):
    ~/Documents/Higgsfield/roblox-shorts/kit/py tools/make_sfx.py"""
import sys
from pathlib import Path
import numpy as np, soundfile as sf

sys.path.insert(0, str(Path.home() / 'Documents/Higgsfield/roblox-shorts/kit')); sys.dont_write_bytecode = True
import mix

out = Path(__file__).resolve().parent.parent / 'public/audio/sfx'; out.mkdir(parents=True, exist_ok=True)
for name in ['boom', 'clink', 'plop', 'pop', 'whoosh', 'thud', 'ding', 'squeak', 'splash', 'heartbeat', 'knock', 'lampoff', 'chain', 'scrape']:
    x = mix.sfx(name)
    if x is None: print('missing in the kit:', name); continue
    x = np.asarray(x, dtype=np.float32); x = x / (np.abs(x).max() + 1e-9) * 0.9
    sf.write(out / f'{name}.wav', x, mix.SR, subtype='PCM_16'); print(f'{name}: {len(x) / mix.SR:.2f} s')
