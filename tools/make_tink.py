"""Music-box notes for episodes/lullaby (free, synthesised): public/audio/sfx/tink.wav, tink2.wav (a higher note),
tinkrev.wav (reversed). 48 kHz mono 16-bit, standard library only.    python3 tools/make_tink.py"""
import math, struct, wave
from pathlib import Path
SR = 48000; out = Path(__file__).resolve().parent.parent / 'public/audio/sfx'
def note(f, dur=0.9):
    n = int(SR * dur); x = []
    for i in range(n):
        t = i / SR
        # a struck metal comb tooth: fundamental + inharmonic partials, fast decay, tiny click at the start
        v = math.sin(2 * math.pi * f * t) * math.exp(-t * 5) + 0.45 * math.sin(2 * math.pi * f * 2.76 * t) * math.exp(-t * 9) + 0.25 * math.sin(2 * math.pi * f * 5.4 * t) * math.exp(-t * 16)
        x.append(v * min(1, t / 0.002))
    m = max(abs(v) for v in x); return [v / m * 0.9 for v in x]
def write(name, x):
    with wave.open(str(out / f'{name}.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(b''.join(struct.pack('<h', int(v * 32767)) for v in x))
    print(name, f'{len(x) / SR:.2f} s')
a = note(1568); b = note(2093)
write('tink', a); write('tink2', b); write('tinkrev', a[::-1])
