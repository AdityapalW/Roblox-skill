"""Extra sound effects, synthesised in code (free): public/audio/sfx/<name>.wav (48 kHz mono).
Made for episodes/echoes; any episode can use them once the names are in engine/audio.js SFX.
    ~/Documents/Higgsfield/roblox-shorts/kit/py tools/make_sfx_echoes.py
thunder, starfall, blast, wind, rustle, rattle, crickets, creak, eerie, whistle1, whistle2, whistle3, steps"""
from pathlib import Path
import numpy as np, soundfile as sf
SR = 48000; out = Path(__file__).resolve().parent.parent / 'public/audio/sfx'; rng = np.random.default_rng(7)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
def band(x, lo, hi):                                   # brick-wall band-pass in the frequency domain, soft edges
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6); return np.fft.irfft(X * g, len(x))
def sweep(x, f0, f1, q=4, n=24):                       # a band-pass whose centre slides from f0 to f1
    y = np.zeros(len(x)); seg = len(x) // n; w = np.hanning(seg * 2)
    for i in range(n - 1):
        a = i * seg; c = f0 * (f1 / f0) ** (i / (n - 2)); y[a:a + seg * 2] += band(x[a:a + seg * 2], c / (1 + 1 / q), c * (1 + 1 / q)) * w
    return y
env = lambda n, a, d: np.minimum(1, np.arange(n) / max(1, a * SR)) * np.exp(-np.arange(n) / (d * SR))
fade = lambda x, a=0.02, b=0.05: x * np.minimum(1, np.arange(len(x)) / (a * SR)) * np.minimum(1, (len(x) - np.arange(len(x))) / (b * SR))
def save(name, x, peak=0.9):
    x = np.asarray(x, dtype=np.float64); x = fade(x, 0.002, 0.03); x = x / (np.abs(x).max() + 1e-9) * peak
    sf.write(out / f'{name}.wav', x.astype(np.float32), SR, subtype='PCM_16'); print(f'{name}: {len(x) / SR:.2f} s')

# thunder: a tearing crack, then a long rolling rumble
n = int(3.6 * SR); crack = band(noise(3.6), 300, 7000) * env(n, 0.002, 0.07)
for k in (0.05, 0.11, 0.2): m = int(k * SR); crack[m:] += 0.6 * band(noise(3.6), 200, 5000)[:n - m] * env(n - m, 0.002, 0.05)
roll = band(noise(3.6), 25, 140) * env(n, 0.05, 1.1) * (1 + 0.6 * np.sin(2 * np.pi * 2.3 * T(3.6)) * np.sin(2 * np.pi * 0.7 * T(3.6)))
save('thunder', crack * 0.8 + roll * 2.4)
# starfall: a falling, tearing roar that swells as it comes
t = T(1.5); swell = (t / 1.5) ** 2.2
roar = sweep(noise(1.5), 2600, 220, q=2.5) * swell; tone = np.sin(2 * np.pi * np.cumsum(1500 * (0.16 ** (t / 1.5))) / SR) * swell * 0.25
save('starfall', roar * 1.5 + tone + band(noise(1.5), 40, 160) * swell * 1.2)
# blast: a white crack, a sub thump that drops, and a long low tail with falling debris
n = int(4.2 * SR); t = T(4.2); thump = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-t * 2.2) + 26) / SR) * env(n, 0.003, 0.6)
body = band(noise(4.2), 30, 420) * env(n, 0.004, 0.9); snap = band(noise(4.2), 800, 9000) * env(n, 0.001, 0.05)
deb = band(noise(4.2), 1500, 7000) * (rng.random(n) > 0.9993).astype(float); deb = np.convolve(deb, np.exp(-np.arange(900) / 120), 'same') * np.exp(-t / 1.4) * (t > 0.25)
save('blast', thump * 2.2 + body * 1.6 + snap * 0.7 + deb * 0.5)
# wind: a twisting gust for the wind traps
t = T(2.8); g = sweep(noise(2.8), 380, 900, q=3) * (0.6 + 0.4 * np.sin(2 * np.pi * 3.1 * t)) + 0.5 * band(noise(2.8), 90, 300)
howl = np.sin(2 * np.pi * np.cumsum(520 + 160 * np.sin(2 * np.pi * 1.3 * t)) / SR) * 0.06
save('wind', fade((g + howl) * np.sin(np.pi * t / 2.8) ** 0.7, 0.3, 0.6), 0.8)
# rustle: grass and leaves thrashing
t = T(1.4); gate = np.convolve((rng.random(len(t)) > 0.9985).astype(float), np.hanning(1400), 'same')
save('rustle', band(noise(1.4), 2500, 11000) * (0.25 + gate) * np.sin(np.pi * t / 1.4) ** 0.5, 0.7)
# rattle: a parked car shaking on its springs
t = T(1.4); hits = (rng.random(len(t)) > 0.9989).astype(float)
ring = sum(np.exp(-np.arange(2400) / d) * np.sin(2 * np.pi * f * np.arange(2400) / SR) for f, d in ((310, 500), (740, 380), (1220, 260), (2150, 180)))
save('rattle', np.convolve(hits, ring, 'same') + 0.25 * band(noise(1.4), 60, 200) * (0.5 + 0.5 * np.sin(2 * np.pi * 11 * t)), 0.8)
# crickets: a night chorus that cuts off dead at the end (put the cue so it ends where they stop)
t = T(2.6); ch = np.zeros(len(t))
for f, rate, ph in ((4300, 17, 0), (4750, 21, 0.3), (3900, 14, 0.7)):
    pulse = (np.sin(2 * np.pi * rate * t + ph) > 0.2) * (np.sin(2 * np.pi * 1.6 * t + ph * 5) > -0.3); ch += np.sin(2 * np.pi * f * t) * np.convolve(pulse.astype(float), np.hanning(240) / 60, 'same')
x = ch * np.minimum(1, t / 0.5); x[-int(0.004 * SR):] = 0; save('crickets', x, 0.5)
# creak: a slow door on dry hinges
t = T(1.5); f = 210 + 120 * np.sin(2 * np.pi * 0.55 * t) + 30 * np.sin(2 * np.pi * 7 * t); ph = np.cumsum(f) / SR
saw = (2 * (ph % 1) - 1) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 23 * t + 3 * np.sin(2 * np.pi * 0.9 * t))))
save('creak', band(saw, 250, 4200) * np.sin(np.pi * t / 1.5) ** 0.6 + 0.1 * band(noise(1.5), 900, 3000) * np.sin(np.pi * t / 1.5), 0.7)
# eerie: something wrong is close (an Echo speaks)
t = T(2.4); x = sum(np.sin(2 * np.pi * f * t * (1 + 0.004 * np.sin(2 * np.pi * r * t))) for f, r in ((110, 0.5), (116.5, 0.7), (165, 0.4), (233, 0.9), (466.2, 1.3))) * (t / 2.4) ** 1.5
save('eerie', x + 0.5 * sweep(noise(2.4), 700, 2400, q=8) * (t / 2.4) ** 2, 0.7)
# whistle1..3: three notes whistled by a person (breathy, a little vibrato, each note bends up into pitch)
for i, f0 in enumerate((1318.5, 1568.0, 1975.5), 1):
    t = T(0.36); f = f0 * (1 - 0.06 * np.exp(-t / 0.03)) * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * t)); a = np.minimum(1, t / 0.025) * np.minimum(1, (0.36 - t) / 0.09)
    save(f'whistle{i}', (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.12 * np.sin(4 * np.pi * np.cumsum(f) / SR) + 0.22 * band(noise(0.36), f0 * 0.8, f0 * 1.3)) * a, 0.6)
# steps: four quick footfalls on grit
x = np.zeros(int(1.3 * SR))
for k in range(4):
    m = int((0.05 + k * 0.3) * SR); d = int(0.16 * SR); x[m:m + d] += (band(noise(0.16), 90, 600) * 1.6 + band(noise(0.16), 1800, 6000) * 0.5) * env(d, 0.002, 0.03) * (1 if k % 2 else 0.8)
save('steps', x, 0.7)
