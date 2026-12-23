"""Sound effects for episodes/ep4, synthesised in code (free): public/audio/sfx/<name>.wav (48 kHz mono).
    ~/Documents/Higgsfield/roblox-shorts/kit/py tools/make_sfx_ep4.py
matchstrike, flamepuff, bark, lowhit"""
from pathlib import Path
import numpy as np, soundfile as sf
SR = 48000; out = Path(__file__).resolve().parent.parent / 'public/audio/sfx'; rng = np.random.default_rng(4)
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

# matchstrike: a dry scrape along the box, then the head flares and settles to a small hiss
d = 1.1; y = np.zeros(int(d * SR)); s = band(noise(0.16), 2500, 10000) * np.linspace(0.3, 1, int(0.16 * SR)) ** 2; at(y, s, 0.0)
fl = band(noise(0.8), 500, 7000) * env(int(0.8 * SR), 0.01, 0.16) * 1.3 + band(noise(0.8), 3000, 9000) * 0.12 * np.exp(-T(0.8) * 2); at(y, fl, 0.15)
save('matchstrike', y, 0.75)
# flamepuff: a candle going out: one soft breath of air and a tiny fizz of the wick
d = 0.6; n = int(d * SR); puff = band(noise(d), 150, 1400) * env(n, 0.012, 0.07); fizz = band(noise(d), 5000, 12000) * env(n, 0.05, 0.12) * 0.18
save('flamepuff', puff + np.roll(fizz, int(0.06 * SR)), 0.7)
# bark: one short bark of a medium dog: a pitched growl burst that drops, with breath noise
d = 0.28; n = int(d * SR); t = T(d); f0 = 420 * np.exp(-t * 5) + 190; ph = 2 * np.pi * np.cumsum(f0) / SR
voice = sum(np.sin(ph * k) / k for k in range(1, 9)) * (1 + 0.5 * np.sin(2 * np.pi * 70 * t)); e = np.minimum(1, t / 0.012) * np.exp(-t * 11)
save('bark', band(voice, 250, 3500) * e + band(noise(d), 800, 4000) * e * 0.5, 0.85)
# lowhit: a low, soft hit for a reveal: a sub drop with a dull knock on top, long tail
d = 2.2; n = int(d * SR); t = T(d); sub = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-t * 2.5) + 36) / SR) * env(n, 0.004, 0.7)
knock = band(noise(d), 80, 600) * env(n, 0.002, 0.06) * 0.8; air = band(noise(d), 200, 900) * env(n, 0.2, 0.9) * 0.08
save('lowhit', sub * 1.4 + knock + air, 0.9)
