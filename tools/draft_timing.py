"""Silent draft timing: script.txt -> word times at a fixed words-per-minute rate (no voice, no credits).
Writes voice/words.json (kit format) and timeline.json (studio format) next to the script.
    python3 tools/draft_timing.py <episode folder> [wpm=200]"""
import json, re, sys
from pathlib import Path

folder = Path(sys.argv[1]); wpm = float(sys.argv[2]) if len(sys.argv) > 2 else 200
text = re.sub(r'\[[^\]]*\]', ' ', (folder / 'script.txt').read_text())   # emotion tags never reach captions
per, t, words = 60 / wpm, 0.0, []
for raw in text.split():
    n = re.sub(r"[^a-z0-9]", '', raw.lower())
    if not n: continue
    d = per * (0.55 + 0.45 * min(2.2, len(n) / 4.5))
    words.append({'w': raw.strip('"'), 's': round(t, 3), 'e': round(t + d * 0.92, 3), 'sp': 'NARRATOR', 'line': 0})
    t += d + (0.12 if raw[-1] in '.!?' else 0.05 if raw[-1] in ',;:' else 0)
duration = round(t + 0.5, 3)
(folder / 'voice').mkdir(exist_ok=True)
(folder / 'voice' / 'words.json').write_text(json.dumps([{k: w[k] for k in 'wse'} for w in words]))
(folder / 'timeline.json').write_text(json.dumps({'duration': duration, 'draft': True, 'wpm': wpm, 'lines': [], 'words': words}))
print(f'{len(words)} words, {duration} s at {wpm:g} wpm (draft timing, no voice)')
