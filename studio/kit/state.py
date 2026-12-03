"""Per-video progress file for /create-short: episodes/<NN-slug>/state.json.

    python3 -m kit.state <episode-dir> init "<idea>"          create state.json (+ idea.md)
    python3 -m kit.state <episode-dir> set <step> <status> "<note>"
    python3 -m kit.state <episode-dir> show                   print steps; exit 0
    python3 -m kit.state find                                 print the newest unfinished episode dir (exit 1 if none)

Status is one of: todo, doing, done, waiting (stopped at an approval gate), failed."""
import json, sys, time
from pathlib import Path

STEPS = ['idea', 'story', 'story_approved', 'voice', 'spec', 'preview', 'render', 'qc', 'fixes', 'delivered']
STATUSES = ('todo', 'doing', 'done', 'waiting', 'failed')
EPISODES = Path(__file__).resolve().parents[2] / 'episodes'

def load(d): return json.loads((Path(d) / 'state.json').read_text())

def save(d, st):
    st['updated'] = time.strftime('%Y-%m-%d %H:%M:%S %Z')
    (Path(d) / 'state.json').write_text(json.dumps(st, indent=1))

def init(d, idea):
    d = Path(d); d.mkdir(parents=True, exist_ok=True)
    if (d / 'state.json').exists(): sys.exit(f'{d}/state.json already exists')
    (d / 'idea.md').write_text(idea.strip() + '\n')
    save(d, {'idea': idea, 'steps': {s: {'status': 'todo', 'note': ''} for s in STEPS}})
    set_step(d, 'idea', 'done', 'idea.md written')

def set_step(d, step, status, note=''):
    if step not in STEPS or status not in STATUSES: sys.exit(f'step must be one of {STEPS}, status one of {STATUSES}')
    st = load(d); st['steps'][step] = {'status': status, 'note': note}; save(d, st)

def next_step(st):
    return next((s for s in STEPS if st['steps'][s]['status'] != 'done'), None)

def find():
    """Newest episode folder whose state.json is not delivered."""
    open_ = [f.parent for f in EPISODES.glob('*/state.json') if next_step(json.loads(f.read_text()))]
    return max(open_, key=lambda p: (p / 'state.json').stat().st_mtime, default=None)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['find']:
        d = find(); print(d or ''); sys.exit(0 if d else 1)
    if len(a) < 2: sys.exit(__doc__)
    d, cmd = a[0], a[1]
    if cmd == 'init': init(d, a[2])
    elif cmd == 'set': set_step(d, a[2], a[3], a[4] if len(a) > 4 else '')
    elif cmd != 'show': sys.exit(__doc__)
    st = load(d)
    for s in STEPS: print(f'{s:15} {st["steps"][s]["status"]:8} {st["steps"][s]["note"]}')
    print('next:', next_step(st) or 'nothing (delivered)')
