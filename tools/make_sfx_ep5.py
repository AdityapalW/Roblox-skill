"""Sound effects for episodes/ep5, synthesised in code (free): public/audio/sfx/<name>.wav (48 kHz mono).
    ~/Documents/Higgsfield/roblox-shorts/kit/py tools/make_sfx_ep5.py
hosespray, busaway"""
from pathlib import Path
import numpy as np, soundfile as sf
SR = 48000; out = Path(__file__).resolve().parent.parent / 'public/audio/sfx'; rng = np.random.default_rng(5)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6), len(x))
def save(name, x, peak=0.9):
    x = np.asarray(x, dtype=np.float64); n = len(x); x = x * np.minimum(1, np.arange(n) / (0.002 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.05 * SR))
    sf.write(out / f'{name}.wav', (x / (np.abs(x).max() + 1e-9) * peak).astype(np.float32), SR, subtype='PCM_16'); print(f'{name}: {n / SR:.2f} s')

# hosespray: the tap opens with a cough, then a steady hiss of water with a low patter where it lands, then it dies
d = 2.4; t = T(d); gate = np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.35)
hiss = band(noise(d), 2500, 11000) * (0.8 + 0.2 * np.sin(2 * np.pi * 9 * t)); patter = band(noise(d), 200, 1200) * (0.5 + 0.5 * np.abs(band(noise(d), 4, 30))) * 0.6
cough = band(noise(d), 300, 2000) * np.exp(-t / 0.05) * 1.5
save('hosespray', (hiss + patter) * gate + cough, 0.7)
# busaway: a diesel bus pulls off: a door hiss, then a low engine that climbs and fades with distance
d = 3.6; t = T(d); f0 = 46 + 34 * np.minimum(1, t / 2.4); ph = 2 * np.pi * np.cumsum(f0) / SR
eng = sum(np.sin(ph * k) / k for k in range(1, 7)) * (1 + 0.35 * np.sin(ph * 0.5)); rumble = band(noise(d), 40, 260) * 0.7
fade = np.minimum(1, t / 0.5) * np.exp(-np.maximum(0, t - 1.4) / 1.0)
door = band(noise(d), 3000, 9000) * np.exp(-t / 0.18) * 0.5
save('busaway', band(eng, 35, 900) * fade + rumble * fade + door, 0.8)
