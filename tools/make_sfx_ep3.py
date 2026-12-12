"""Sound effects for episodes/ep3, synthesised in code (free): public/audio/sfx/<name>.wav (48 kHz mono).
    ~/Documents/Higgsfield/roblox-shorts/kit/py tools/make_sfx_ep3.py
penscratch, stamp, jointclick, paperpeel, cardoor"""
from pathlib import Path
import numpy as np, soundfile as sf
SR = 48000; out = Path(__file__).resolve().parent.parent / 'public/audio/sfx'; rng = np.random.default_rng(3)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6), len(x))
env = lambda n, a, d: np.minimum(1, np.arange(n) / max(1, a * SR)) * np.exp(-np.arange(n) / (d * SR))
def save(name, x, peak=0.9):
    x = np.asarray(x, dtype=np.float64); n = len(x); x = x * np.minimum(1, np.arange(n) / (0.002 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.03 * SR))
    sf.write(out / f'{name}.wav', (x / (np.abs(x).max() + 1e-9) * peak).astype(np.float32), SR, subtype='PCM_16'); print(f'{name}: {n / SR:.2f} s')
def at(y, x, t): i = int(t * SR); m = min(len(x), len(y) - i); y[i:i + m] += x[:m]

# penscratch: five quick strokes of a pen on card, the last one a long underline
y = np.zeros(int(1.1 * SR))
for t0, d, g in [(0.0, 0.11, 0.8), (0.14, 0.09, 0.7), (0.26, 0.13, 0.9), (0.42, 0.08, 0.7), (0.56, 0.42, 1.0)]:
    s = band(noise(d), 2500, 9000) * np.hanning(int(d * SR)) * (1 + 0.5 * np.sin(2 * np.pi * 37 * T(d))); at(y, s * g, t0)
save('penscratch', y, 0.7)
# stamp: a rubber stamp slammed on a desk: woody thump, a slap, a short desk ring
n = int(0.7 * SR); t = T(0.7); thump = np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 9) + 55) / SR) * env(n, 0.001, 0.09)
slap = band(noise(0.7), 700, 5000) * env(n, 0.0005, 0.018); ring = np.sin(2 * np.pi * 310 * t) * env(n, 0.002, 0.12) * 0.15
save('stamp', thump * 1.6 + slap * 0.9 + ring)
# jointclick: a dry double crack, like a hip or a knee
y = np.zeros(int(0.35 * SR))
for t0, f, g in [(0.0, 1900, 1.0), (0.09, 1500, 0.7)]:
    d = 0.08; n = int(d * SR); at(y, (band(noise(d), 900, 6000) * env(n, 0.0003, 0.006) + 0.5 * np.sin(2 * np.pi * f * T(d)) * env(n, 0.0003, 0.01)) * g, t0)
save('jointclick', y, 0.8)
# paperpeel: a glued card pulled open: a tearing crackle that rises
d = 0.9; t = T(d); crack = band(noise(d), 1800, 9000) * (rng.random(int(d * SR)) > 0.985); crack = np.convolve(crack, np.exp(-np.arange(300) / 40), 'same')
save('paperpeel', (crack * 1.4 + band(noise(d), 3000, 8000) * 0.25) * (0.3 + 0.7 * t / d) * np.hanning(int(d * SR)) ** 0.4, 0.7)
# cardoor: a car door shutting: a low body thud and a latch click
n = int(0.6 * SR); t = T(0.6); body = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t * 6) + 45) / SR) * env(n, 0.002, 0.11) + band(noise(0.6), 60, 500) * env(n, 0.002, 0.08)
y = body * 1.5; at(y, band(noise(0.05), 1500, 6000) * env(int(0.05 * SR), 0.0003, 0.008) * 0.8, 0.012)
save('cardoor', y)
