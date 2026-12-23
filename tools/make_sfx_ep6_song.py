"""Mom's song and the rampage sounds for episodes/ep6, synthesised in code (free): public/audio/sfx/<name>.wav (48 kHz mono).
    ~/Documents/Higgsfield/roblox-shorts/kit/py tools/make_sfx_ep6_song.py
lullaby     Mom's Monday song, sung soft on "oo": a slow minor tune with a raised seventh, a little flat, wavering, in a long room
lullabylow  the same tune hummed by the Giant an octave and a half down: rough, stony, a growl under it
lullabybox  the same tune on a worn music box that slows down as it plays (the ending)
treecreak   a tree bent by something huge: a wooden groan, then the leaves thrash
rooftear    a roof torn off a house: nails shriek, beams crack, tiles and dust rain down
(owner, 2026-12-14: "add sound effect especially scary eerie song the mom sings")"""
from pathlib import Path
import numpy as np, soundfile as sf
SR = 48000; out = Path(__file__).resolve().parent.parent / 'public/audio/sfx'; rng = np.random.default_rng(66)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6), len(x))
def formants(x, peaks):   # a sung vowel: resonances at (f, width, gain)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = np.zeros_like(f)
    for fc, bw, a in peaks: g += a / (1 + ((f - fc) / bw) ** 2)
    return np.fft.irfft(X * (g + 0.02), len(x))
def room(x, secs=2.6, wet=0.38, dark=3500):   # a long, dark room
    ir = band(rng.standard_normal(int(secs * SR)), 120, dark) * np.exp(-T(secs) / (secs / 5)); ir /= np.abs(ir).max()
    w = np.fft.irfft(np.fft.rfft(x, len(x) + len(ir)) * np.fft.rfft(ir, len(x) + len(ir)), len(x) + len(ir))
    w /= np.abs(w).max() + 1e-9; d = np.concatenate([x / (np.abs(x).max() + 1e-9), np.zeros(len(ir))])
    return (1 - wet) * d + wet * w
def save(name, x, peak=0.9):
    x = np.asarray(x, dtype=np.float64); n = len(x); x = x * np.minimum(1, np.arange(n) / (0.002 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.08 * SR))
    sf.write(out / f'{name}.wav', (x / (np.abs(x).max() + 1e-9) * peak).astype(np.float32), SR, subtype='PCM_16'); print(f'{name}: {n / SR:.2f} s')

# the tune: A minor with a raised seventh (the G sharp is what makes it wrong), semitones from A, beats
TUNE = [(7, 1), (0, 1), (3, 1.5), (2, 0.5), (0, 1), (-1, 1), (0, 2), (None, 0.6),
        (3, 1), (7, 1), (8, 1.5), (7, 0.5), (3, 1), (2, 1), (-1, 1.5), (0, 2.5)]
def sing(base, beat, rough=0.0, ghost=True, flat=-0.012):
    out_, tail = [], np.zeros(0)
    for semi, beats in TUNE:
        d = beats * beat; t = T(d + 0.25)
        if semi is None: out_.append(np.zeros(int(d * SR))); continue
        drift = 1 + flat + 0.006 * np.sin(2 * np.pi * 0.37 * t + rng.random() * 6) + 0.007 * np.sin(2 * np.pi * 5.1 * t) * np.minimum(1, t / 0.4)
        f = base * 2 ** (semi / 12) * drift; ph = 2 * np.pi * np.cumsum(f) / SR
        src = sum(np.sin(ph * k) / k ** 1.7 for k in range(1, 22))
        v = formants(src, [(330, 70, 1.0), (820, 110, 0.55), (2600, 220, 0.12)]) + band(rng.standard_normal(len(t)), 1200, 5000) * 0.05
        if ghost: v += 0.16 * np.sin(ph * 2 ** (-1 / 12))   # a faint second voice a semitone under her: it should not be there
        v += rough * band(rng.standard_normal(len(t)), 40, 300) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t))
        env = np.minimum(1, t / 0.14) * np.minimum(1, np.maximum(0, (d + 0.25 - t)) / 0.3)
        seg = v * env
        if len(tail): seg[:len(tail)] += tail[:len(seg)]
        out_.append(seg[:int(d * SR)]); tail = seg[int(d * SR):]
    return np.concatenate(out_ + [tail])

save('lullaby', room(sing(311, 0.46), 2.8, 0.42), 0.6)                                     # Mom: soft, slightly flat, an empty room
low = sing(311 / 2.83, 0.5, rough=0.9, ghost=False, flat=-0.02); low += band(noise(len(low) / SR), 30, 120) * 0.5
save('lullabylow', room(low, 3.5, 0.45, 1600), 0.85)                                       # the Giant: low, rough, stone in it

# music box: bell partials, slightly out of tune, the spring running down (each note later and lower than the last)
seg, t_at, beat = [], 0.0, 0.42; total = sum(b for _, b in TUNE) * beat * 1.9 + 3; box = np.zeros(int(total * SR))
for i, (semi, beats) in enumerate(TUNE):
    slow = 1 + 0.06 * i; d = beats * beat * slow
    if semi is not None:
        f = 880 * 2 ** (semi / 12) * (1 - 0.004 * i); t = T(2.2)
        b = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / (1.1 / m ** 0.7)) for m, a in [(1, 1), (2.76, 0.4), (5.4, 0.18), (8.9, 0.08)])
        k = int(t_at * SR); box[k:k + len(b)] += b[:len(box) - k] * (1 - 0.03 * i)
    t_at += d
save('lullabybox', room(box[:int((t_at + 2.2) * SR)], 3.0, 0.5, 5000), 0.5)

# treecreak: a trunk bending: a low wooden groan that rises, a crack, then leaves thrashing and settling
d = 2.6; t = T(d); groan = np.sin(2 * np.pi * np.cumsum(70 + 90 * np.minimum(1, t / 0.9)) / SR) * (1 + 0.6 * np.sin(2 * np.pi * 23 * t)) * np.exp(-((t - 0.5) / 0.45) ** 2)
crack = band(noise(d), 800, 6000) * np.exp(-np.maximum(0, t - 0.55) / 0.03) * (t > 0.55) * 1.2
leaves = band(noise(d), 1500, 9000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 6 * t))) * np.minimum(1, t / 0.3) * np.exp(-np.maximum(0, t - 0.6) / 0.8) * 0.5
save('treecreak', band(groan, 50, 900) * 0.9 + crack + leaves, 0.75)

# rooftear: a roof wrenched off: nails shrieking, beams splitting, then tiles and grit raining down
d = 3.2; t = T(d); shriek = sum(np.sin(2 * np.pi * np.cumsum(f0 + 400 * t) / SR) * np.exp(-np.maximum(0, t - t0) / 0.18) * (t > t0) for f0, t0 in [(1900, 0.05), (2400, 0.22), (1600, 0.4)]) * 0.25
split = sum(band(noise(d), 200, 4000) * np.exp(-np.maximum(0, t - t0) / 0.05) * (t > t0) for t0 in [0.1, 0.32, 0.5, 0.75]) * 0.9
groan = band(noise(d), 40, 260) * np.exp(-((t - 0.5) / 0.4) ** 2) * 1.4
rain = band(noise(d), 1500, 9000) * np.minimum(1, np.maximum(0, t - 0.7) / 0.2) * np.exp(-np.maximum(0, t - 1.0) / 0.9) * (0.6 + 0.4 * (rng.random(len(t)) > 0.97)) * 0.6
save('rooftear', shriek + split + groan + rain, 0.9)
