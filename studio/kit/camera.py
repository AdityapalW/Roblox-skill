"""Data-driven camera presets (numbers in data/cameras.json). All positions are [x, y, z]; subject = feet position."""
import json, math
from pathlib import Path

PRESETS = {k: v for k, v in json.load(open(Path(__file__).parent / 'data/cameras.json')).items() if not k.startswith('_')}

def _unit(a, b):
    """Horizontal unit vector from a toward b (default +z)."""
    dx, dz = b[0] - a[0], b[2] - a[2]; L = math.hypot(dx, dz)
    return (dx / L, dz / L) if L > 1e-9 else (0., 1.)

def _spec(preset, ov):
    c = dict(PRESETS[preset]); c.update({k: v for k, v in ov.items() if v is not None})
    if 'move' not in ov and 'movement' in ov: c['move'] = ov['movement']
    c.setdefault('cam_height', c['height']); c.setdefault('side', 0.)
    return c

def _out(cam, target, c):
    return dict(cam=[round(x, 4) for x in cam], target=[round(x, 4) for x in target], focal=c['focal'], move=c['move'], strength=c['strength'])

def frame(preset, subject, toward=None, subject_h=2.0, **overrides):
    """Camera dict for `subject` (feet position, `subject_h` metres tall) from the side of `toward` (point; default +z). Overrides: distance, height, cam_height, side, focal, move, strength, up."""
    c = _spec(preset, overrides); h = subject_h
    ux, uz = _unit(subject, toward if toward is not None else [subject[0], 0, subject[2] + 1])
    d, s = c['distance'] * h, c['side'] * h
    cam = [subject[0] + ux * d + uz * s, subject[1] + h * c['cam_height'] + c.get('up', 0), subject[2] + uz * d - ux * s]
    return _out(cam, [subject[0], subject[1] + h * c['height'], subject[2]], c)

def two_shot(a, b, toward=None, subject_h=2.0, preset='two_shot', **overrides):
    """Both subjects in frame from the side of `toward` (default: the +z-ish normal of the a-b line)."""
    c = _spec(preset, overrides); h = subject_h
    mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
    if toward is None:
        ux, uz = _unit(a, b); nx, nz = -uz, ux
        if nz < 0 or (abs(nz) < 1e-9 and nx < 0): nx, nz = -nx, -nz
    else:
        nx, nz = _unit(mid, toward)
    d = c['distance'] * h + math.dist((a[0], a[2]), (b[0], b[2])) * .8
    cam = [mid[0] + nx * d, mid[1] + h * c['cam_height'] + c.get('up', 0), mid[2] + nz * d]
    return _out(cam, [mid[0], mid[1] + h * c['height'], mid[2]], c)

def over_shoulder(over, at, subject_h=2.0, preset='over_shoulder', **overrides):
    """Camera behind `over` (feet position), looking past their shoulder at `at`."""
    c = _spec(preset, overrides); h = subject_h
    ux, uz = _unit(at, over)    # from the looked-at subject out past `over`
    d, s = c['distance'] * h, c['side'] * h
    cam = [over[0] + ux * d + uz * s, over[1] + h * c['cam_height'] + c.get('up', 0), over[2] + uz * d - ux * s]
    return _out(cam, [at[0], at[1] + h * c['height'], at[2]], c)

def set_camera(lib, set_dir, name, offset_x=0, **overrides):
    """Camera dict from a set's named camera (exact name, else unique case-insensitive substring).
    offset_x=0 gives set-local coords (what Film Shots expect); pass the set's x offset for world coords."""
    cams = lib.set_cameras(set_dir)
    if name not in cams:
        hits = [n for n in cams if name.lower() in n.lower()]
        if len(hits) != 1: raise KeyError(f'{set_dir}: camera {name!r} matches {hits or "nothing"}; have {list(cams)}')
        name = hits[0]
    k = cams[name]
    out = dict(cam=[k['p'][0] + offset_x, k['p'][1], k['p'][2]], target=[k['target'][0] + offset_x, k['target'][1], k['target'][2]],
               focal=k['focal'], move=k.get('movement', 'Static'), strength=0.)
    out.update(overrides)
    return out
