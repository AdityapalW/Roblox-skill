"""Sound effects for episodes/ep6, synthesised in code (free): public/audio/sfx/<name>.wav (48 kHz mono).
    ~/Documents/Higgsfield/roblox-shorts/kit/py tools/make_sfx_ep6.py
stonechip, stonegrind, giantstep, drone, cough1, cough2, cough3, coughweak, humtune, humlow, lockclick, sparkfizz,
murmur, clapping, splinter, clatter"""
from pathlib import Path
import numpy as np, soundfile as sf
SR = 48000; out = Path(__file__).resolve().parent.parent / 'public/audio/sfx'; rng = np.random.default_rng(6)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6), len(x))
def save(name, x, peak=0.9):
    x = np.asarray(x, dtype=np.float64); n = len(x); x = x * np.minimum(1, np.arange(n) / (0.002 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.05 * SR))
    sf.write(out / f'{name}.wav', (x / (np.abs(x).max() + 1e-9) * peak).astype(np.float32), SR, subtype='PCM_16'); print(f'{name}: {n / SR:.2f} s')
def tone(t, f, a=1.0): return a * np.sin(2 * np.pi * f * t)

# stonechip: a hammer on stone: a hard crack, a short metal ring from the hammer, grit falling
d = 1.2; t = T(d); crack = band(noise(d), 900, 9000) * np.exp(-t / 0.018) * 2.2
ring = sum(tone(t, f, a) for f, a in [(1830, 1), (2710, 0.6), (4120, 0.35)]) * np.exp(-t / 0.22) * 0.35
grit = band(noise(d), 2000, 8000) * np.exp(-np.maximum(0, t - 0.05) / 0.35) * (t > 0.05) * 0.25
save('stonechip', crack + ring + grit, 0.85)
# stonegrind: a stone head turning: low rough scrape with slow pulses
d = 1.8; t = T(d); g = band(noise(d), 60, 700) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 3.1 * t))) * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4)
save('stonegrind', g + band(noise(d), 1200, 3000) * 0.08, 0.7)
# giantstep: a huge footfall: a sub thump, a crunch, a tail of rumble
d = 2.2; t = T(d); thump = np.sin(2 * np.pi * (38 - 10 * t) * t) * np.exp(-t / 0.35) * 1.6
crunch = band(noise(d), 300, 3000) * np.exp(-t / 0.06) * 0.8; tail = band(noise(d), 30, 160) * np.exp(-t / 0.7) * 0.6
save('giantstep', thump + crunch + tail, 0.95)
# drone: a dark bed for the whole film: two low detuned tones and a breathy wind, slow swell (10 s, loop it by placing several)
d = 10; t = T(d); dr = tone(t, 55) + tone(t, 55.7) * 0.8 + tone(t, 82.4) * 0.35 + band(noise(d), 80, 500) * 0.25
save('drone', dr * (0.75 + 0.25 * np.sin(2 * np.pi * t / d)) * np.minimum(1, t / 2) * np.minimum(1, (d - t) / 2), 0.5)
# coughs: two or three bursts of shaped noise with a chest resonance; one weak one
def cough(n, seed, weak=False):
    r = np.random.default_rng(seed); d = 0.35 * n + 0.3; t = T(d); x = np.zeros(len(t))
    for k in range(n):
        t0 = k * (0.28 + r.random() * 0.12); u = np.maximum(0, t - t0); env = (u > 0) * (1 - np.exp(-u / 0.008)) * np.exp(-u / (0.09 if not weak else 0.06))
        x += band(r.standard_normal(len(t)), 250, 2600 if not weak else 1600) * env * (1 - 0.25 * k) + np.sin(2 * np.pi * (180 + 40 * r.random()) * t) * env * 0.4
    return x
save('cough1', cough(2, 1), 0.8); save('cough2', cough(3, 2), 0.8); save('cough3', cough(1, 3), 0.8); save('coughweak', cough(2, 4, True), 0.5)
# humtune: Mom's Monday song, hummed: a slow eight-note tune on a soft voiced vowel; humlow: the same tune an octave and a half down, rough
NOTES = [(0, 0.5), (2, 0.5), (4, 0.75), (2, 0.25), (0, 0.5), (-3, 0.5), (0, 1.0), (-5, 1.0)]
def hum(base, rough=0.0):
    seg = []
    for semi, dur in NOTES:
        t = T(dur * 1.1); f = base * 2 ** (semi / 12) * (1 + 0.004 * np.sin(2 * np.pi * 5 * t)); ph = 2 * np.pi * np.cumsum(f) / SR
        v = sum(np.sin(ph * k) / k ** 1.6 for k in range(1, 9)); env = np.minimum(1, t / 0.08) * np.minimum(1, (t[-1] - t) / 0.12)
        seg.append(band(v, 90, 1400) * env + rough * band(rng.standard_normal(len(t)), 60, 400) * env)
    return np.concatenate(seg)
save('humtune', hum(262), 0.55); save('humlow', hum(98, 0.6), 0.8)
# lockclick: a heavy padlock opening: two metal clicks
d = 0.5; t = T(d); c = lambda t0: band(noise(d), 2500, 12000) * np.exp(-np.maximum(0, t - t0) / 0.01) * (t > t0)
save('lockclick', c(0.0) + c(0.12) * 0.8 + sum(tone(t, f, 0.2) for f in (3100, 4700)) * np.exp(-t / 0.08), 0.75)
# sparkfizz: an electric lamp post torn out: crackling sparks
d = 1.6; t = T(d); pops = (rng.random(len(t)) < 0.004) * rng.standard_normal(len(t)) * 6
save('sparkfizz', band(pops + noise(d) * 0.15, 1500, 12000) * np.exp(-t / 0.6), 0.6)
# murmur: an uneasy crowd: many low voices as band-limited noise with syllable flutter (4 s)
d = 4; t = T(d); m = sum(band(noise(d), 180 + 60 * k, 900 + 100 * k) * (0.5 + 0.5 * np.abs(band(noise(d), 2, 7)) * 3) for k in range(4))
save('murmur', m * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.8), 0.5)
# clapping: a small street clapping (2.5 s)
d = 2.5; t = T(d); x = np.zeros(len(t))
for k in range(70):
    t0 = rng.random() * (d - 0.3); u = np.maximum(0, t - t0); x += band(rng.standard_normal(len(t)), 800, 6000) * (u > 0) * np.exp(-u / 0.012) * (0.5 + rng.random())
save('clapping', x * np.minimum(1, (d - t) / 0.8), 0.7)
# splinter: a door torn out of its frame: cracking wood, a heavy creak, a thud
d = 1.6; t = T(d); cr = band(noise(d), 600, 5000) * (rng.random(len(t)) < 0.02) * 3 * np.exp(-t / 0.4)
creak = np.sin(2 * np.pi * np.cumsum(140 + 60 * np.sin(2 * np.pi * 2 * t)) / SR) * np.exp(-t / 0.5) * 0.4
save('splinter', band(cr + creak, 80, 8000) + np.sin(2 * np.pi * 60 * t) * np.exp(-np.maximum(0, t - 0.9) / 0.15) * (t > 0.9), 0.85)
# clatter: a wooden cane falling on the road
d = 0.9; t = T(d); x = np.zeros(len(t))
for t0, a in [(0, 1), (0.11, 0.6), (0.19, 0.35), (0.25, 0.2)]: u = np.maximum(0, t - t0); x += band(noise(d), 500, 4000) * (u > 0) * np.exp(-u / 0.02) * a + tone(t, 640, 0.3) * (u > 0) * np.exp(-u / 0.05) * a
save('clatter', x, 0.7)
