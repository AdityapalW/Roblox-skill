"""Final voice for an episode: ONE paid ElevenLabs take per chunk of the script, cached and never paid twice, with word
times from ElevenLabs' own alignment (never Whisper). Only run after the owner says the episode is final.
    python3 tools/voice.py <episode id> --dry      what would be sent, and the cost in characters (free)
    python3 tools/voice.py <episode id>            voice what is missing, then build voice.wav and words.json
Run it OUTSIDE the Bash sandbox: the sandbox proxy cuts the with-timestamps response, which bills the line and saves nothing.
House narrator (owner, 2026-11): Liam, eleven_v4, stability 0.9, no emotion tags, pitch +4 semitones.
Reads  episodes/<id>/script.txt  (beats under "## " headings; tags in [..] are dropped: the narrator is flat).
Writes episodes/<id>/voice/NN/{take.mp3, alignment.json, take.json}   the paid takes (kept for ever)
       episodes/<id>/voice/voice.wav    all chunks, silence trimmed between them, pitched
       episodes/<id>/voice/words.json   [{w, s, e}] one entry per caption word, the same words the draft clock makes
A chunk whose text no longer matches its paid take is NOT re-voiced: the script stops and says so (ask the owner first)."""
import base64, json, re, subprocess, sys, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOICE, NAME, MODEL, STABILITY, PITCH = 'TX3LPaxmHKxFdv7VOQHJ', 'Liam', 'eleven_v4', 0.9, 4
MAX_CHARS, GAP, MAX_PAUSE = 420, 0.14, 0.25        # chunk size the API returns whole; pause left between chunks (the voice never stops)
ep = next((a for a in sys.argv[1:] if not a.startswith('--')), None) or sys.exit(__doc__)
DRY = '--dry' in sys.argv
D = ROOT / 'episodes' / ep; OUT = D / 'voice'

def key():
    for f in [ROOT / '.env.local', Path.home() / 'Documents/Youtube-Roblox-Skill/.env.local', Path.home() / 'Documents/Higgsfield/roblox-shorts/.env.local']:
        if f.exists():
            for line in f.read_text().splitlines():
                if line.startswith('ELEVENLABS_API_KEY='): return line.split('=', 1)[1].strip().strip('"\'')
    sys.exit('no ELEVENLABS_API_KEY found in an .env.local')

# the draft clock's idea of a word (engine/kit/cam.js fakeWords): a token with at least one letter or digit
norm = lambda s: re.sub(r"[^a-z0-9']+", ' ', s.lower().replace('’', "'")).strip().replace("'", '')
show = lambda raw: re.sub(r"^[^\w']+|[^\w'!?.,]+$", '', raw)

beats, cur = [], ''
for line in (D / 'script.txt').read_text().splitlines():
    if line.startswith('## '):
        if cur.strip(): beats.append(cur)
        cur = ''
    elif not line.startswith('#'): cur += ' ' + line
if cur.strip(): beats.append(cur)
chunks = []
for b in beats:
    text = re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', b)).strip(); part = ''
    for s in re.split(r'(?<=[.!?…"])\s+(?=[A-Z"])', text):
        if part and len(part) + 1 + len(s) > MAX_CHARS: chunks.append(part); part = s
        else: part = (part + ' ' + s).strip()
    if part: chunks.append(part)
total = sum(len(c) for c in chunks)
print(f'{ep}: {len(chunks)} chunks, {total} characters, voice {NAME} ({MODEL}, stability {STABILITY}, pitch +{PITCH})')

def align_words(al):
    out, w, s0, e0 = [], '', None, None
    for c, a, b in zip(al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']):
        if c.isspace():
            if w: out.append((w, s0, e0))
            w, s0 = '', None; continue
        if s0 is None: s0 = a
        w += c; e0 = b
    if w: out.append((w, s0, e0))
    return [x for x in out if norm(x[0])]

todo = 0
for n, text in enumerate(chunks, 1):
    d = OUT / f'{n:02d}'; take = d / 'take.json'
    if take.exists():
        if json.loads(take.read_text())['text'] != text: sys.exit(f'chunk {n}: the script changed since its paid take. Ask the owner before re-voicing; nothing was sent.')
        continue
    todo += len(text)
    if DRY: print(f'  would voice chunk {n} ({len(text)} chars): {text[:70]}…'); continue
    d.mkdir(parents=True, exist_ok=True)
    body = {'text': text, 'model_id': MODEL, 'voice_settings': {'stability': STABILITY, 'similarity_boost': 0.8}}
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128',
                                 data=json.dumps(body).encode(), headers={'xi-api-key': key(), 'content-type': 'application/json'})
    try: res = json.loads(urllib.request.urlopen(req, timeout=300).read())
    except urllib.error.HTTPError as err: sys.exit(f'chunk {n}: HTTP {err.code} {err.read()[:300]!r}')
    al = res.get('alignment') or res.get('normalized_alignment')
    want = [w for w in text.split() if norm(w)]
    (d / 'take.mp3').write_bytes(base64.b64decode(res['audio_base64'])); (d / 'alignment.json').write_text(json.dumps(al))
    (d / 'take.json').write_text(json.dumps({'voice': VOICE, 'name': NAME, 'model': MODEL, 'stability': STABILITY, 'characters': len(text), 'text': text}, indent=1))
    print(f'  chunk {n}: voiced, {len(text)} characters billed, {len(align_words(al))}/{len(want)} words aligned', flush=True)
if DRY: sys.exit(f'dry run: {todo} characters would be billed ({total - todo} already paid)')

# build the track: each chunk from just before its first word to just after its last, a short gap, then the next
dur = lambda f: float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)], capture_output=True, text=True).stdout)
words, wavs, t = [], [], 0.0
for n, text in enumerate(chunks, 1):
    d = OUT / f'{n:02d}'; al = align_words(json.loads((d / 'alignment.json').read_text())); want = [w for w in text.split() if norm(w)]
    a0, b0 = max(0.0, al[0][1] - 0.04), min(dur(d / 'take.mp3'), al[-1][2] + 0.1); wav = d / 'part.wav'
    # the voice never stops: any pause over MAX_PAUSE is cut down to it (from the middle of the pause), and later words move up
    keep, cut, shift, start = [], 0.0, [0.0] * len(al), a0
    for i in range(len(al) - 1):
        g = al[i + 1][1] - al[i][2]
        if g > MAX_PAUSE: x = g - MAX_PAUSE; mid = al[i][2] + g / 2; keep.append((start, mid - x / 2)); start = mid + x / 2; cut += x
        shift[i + 1] = cut
    keep.append((start, b0))
    sel = '+'.join(f'between(t,{x:.3f},{y:.3f})' for x, y in keep)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(d / 'take.mp3'), '-af', f"aselect='{sel}',asetpts=N/SR/TB,aresample=48000,apad=pad_dur={GAP}", '-ar', '48000', '-ac', '1', str(wav)], check=True)
    al = [(w, a - sh, b - sh) for (w, a, b), sh in zip(al, shift)]
    if len(al) == len(want):
        for w, (_, a, b) in zip(want, al): words.append({'w': show(w), 's': round(t + a - a0, 3), 'e': round(t + b - a0, 3)})
    else:   # the model read a token as several words (or none): spread this chunk's words over its span by length
        print(f'  chunk {n}: {len(al)} aligned words for {len(want)} script words; spread by length')
        span0, span1 = al[0][1] - a0, al[-1][2] - a0; wt = [len(w) + 1 for w in want]; tot, c = sum(wt), 0.0
        for w, x in zip(want, wt): words.append({'w': show(w), 's': round(t + span0 + c / tot * (span1 - span0), 3), 'e': round(t + span0 + (c + x - 1) / tot * (span1 - span0), 3)}); c += x
    t += dur(wav); wavs.append(wav)
lst = OUT / 'concat.txt'; lst.write_text(''.join(f"file '{w}'\n" for w in wavs))
k = 2 ** (PITCH / 12)   # pitch up without changing the speed
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-af', f'asetrate=48000*{k:.5f},aresample=48000,atempo={1 / k:.5f}', '-ar', '48000', '-ac', '1', str(OUT / 'voice.wav')], check=True)
(OUT / 'words.json').write_text(json.dumps(words))
print(f'voice.wav {dur(OUT / "voice.wav"):.2f} s, {len(words)} words, {len(words) / dur(OUT / "voice.wav") * 60:.0f} wpm; {total} characters in paid takes')
