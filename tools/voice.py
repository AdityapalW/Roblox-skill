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
TAGS = False   # keep [emotion] tags in the text sent to ElevenLabs. Verified 2026-12-17 on eleven_v4:
               # a tag is PERFORMED, not spoken ('[tired] Anything hot.' 1.84 s vs 1.36 s plain, no extra word).
               # Off by default so every earlier episode keeps its flat house read.
MAX_CHARS, GAP, MAX_PAUSE = 420, 0.14, 0.25        # chunk size the API returns whole; pause left between chunks (the voice never stops)
ep = next((a for a in sys.argv[1:] if not a.startswith('--')), None) or sys.exit(__doc__)
DRY = '--dry' in sys.argv
D = ROOT / 'episodes' / ep; OUT = D / 'voice'
# Per-episode cast (ep9-recut onward). episodes/<id>/voice/cast.json overrides the house narrator above.
# An episode without that file is untouched, so every earlier episode keeps Liam and its paid takes stay valid.
# NOTE: a take is cached by its TEXT only, so these settings are locked in by the first paid chunk --
# changing stability or pitch afterwards will NOT re-voice anything. Get them right before spending.
_cast = OUT / 'cast.json'
if _cast.exists():
    _c = json.loads(_cast.read_text())
    VOICE = _c.get('voice_id', VOICE); NAME = _c.get('name', NAME); MODEL = _c.get('model', MODEL)
    STABILITY = _c.get('stability', STABILITY); PITCH = _c.get('pitch', PITCH)
    TAGS = _c.get('audio_tags', TAGS)
# Extra speakers (2026-12-18, ep11, opt-in): cast.json "speakers": { "grandpa": { voice_id, name, model, stability, pitch } }.
# In the script, [grandpa] switches the voice to that speaker and [narrator] switches back; each beat starts with the narrator.
# A switch ends the chunk. Without "speakers" nothing here changes, so every earlier episode builds exactly as before.
SPEAKERS = json.loads((OUT / 'cast.json').read_text()).get('speakers', {}) if (OUT / 'cast.json').exists() else {}
# Chunks the owner has explicitly authorised re-voicing for, e.g. --revoice 1,2,3. Re-voicing COSTS money,
# so it never happens implicitly: without this flag a chunk whose text changed stops the run and asks.
REVOICE = set()
_av = sys.argv[1:]
for i, a in enumerate(_av):
    if a.startswith('--revoice'):
        raw = a.split('=', 1)[1] if '=' in a else (_av[i+1] if i+1 < len(_av) and not _av[i+1].startswith('--') else '')
        REVOICE = {int(x) for x in raw.split(',') if x.strip().isdigit()}
        _REVOICE_RAW = raw

def key():
    for f in [ROOT / '.env.local', Path.home() / 'Documents/Youtube-Roblox-Skill/.env.local', Path.home() / 'Documents/Higgsfield/roblox-shorts/.env.local']:
        if f.exists():
            for line in f.read_text().splitlines():
                if line.startswith('ELEVENLABS_API_KEY='): return line.split('=', 1)[1].strip().strip('"\'')
    sys.exit('no ELEVENLABS_API_KEY found in an .env.local')

# the draft clock's idea of a word (engine/kit/cam.js fakeWords): a token with at least one letter or digit
norm = lambda s: re.sub(r"[^a-z0-9']+", ' ', s.lower().replace('’', "'")).strip().replace("'", '')
show = lambda raw: re.sub(r"^[^\w']+|[^\w'!?.,]+$", '', raw)
# The words the CAPTIONS and the draft clock use: performance tags are not spoken, so they are never words.
# Without this the tag counts as a script word, the aligned/wanted counts disagree, and the length-spread
# fallback writes 'tired' into words.json as a caption word.
spoken = lambda s: re.sub(r'\[[^\]]*\]', ' ', s)

beats, cur = [], ''
for line in (D / 'script.txt').read_text().splitlines():
    if line.startswith('## '):
        if cur.strip(): beats.append(cur)
        cur = ''
    elif not line.startswith('#'): cur += ' ' + line
if cur.strip(): beats.append(cur)
chunks, pause_after, who = [], {}, []   # [pause 1.2] in the script (ep6): the chunk ends there and that much silence follows it; who: each chunk's speaker
SPLIT = re.compile(r'\[(narrator|' + '|'.join(map(re.escape, SPEAKERS)) + r')\]', re.I) if SPEAKERS else None
for b in beats:
    parts = [('narrator', b)]
    if SPLIT:   # [grandpa] ... [narrator] ...: cut the beat into runs of one speaker
        bits = SPLIT.split(b); parts = [('narrator', bits[0])] + [(bits[i].lower(), bits[i + 1]) for i in range(1, len(bits), 2)]
    for spk, run in parts:
      for seg, sec in zip(*[iter(re.split(r'\[pause(?:\s+([\d.]+))?\]', run, flags=re.I) + [None])] * 2):
        text = re.sub(r'\s+', ' ', seg if TAGS else re.sub(r'\[[^\]]*\]', ' ', seg)).strip(); part = ''
        for s in re.split(r'(?<=[.!?…"])\s+(?=[A-Z"])', text):
            if part and len(part) + 1 + len(s) > MAX_CHARS: chunks.append(part); who.append(spk); part = s
            else: part = (part + ' ' + s).strip()
        if part: chunks.append(part); who.append(spk)
        if sec is not None or re.search(r'\[pause\]\s*$', seg + '', re.I): pause_after[len(chunks)] = float(sec or 0.8)
total = sum(len(c) for c in chunks)
print(f'{ep}: {len(chunks)} chunks, {total} characters, voice {NAME} ({MODEL}, stability {STABILITY}, pitch +{PITCH})')

def align_words(al):
    out, w, s0, e0, in_tag = [], '', None, None, False
    for c, a, b in zip(al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']):
        # A tag is performance only. Its characters come back in the alignment, so they are skipped here --
        # otherwise 'tired' would become a caption word and shift every word-anchored shot in the film.
        if c == '[': in_tag = True
        if in_tag:
            if c == ']': in_tag = False
            continue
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
        if json.loads(take.read_text())['text'] != text:
            if n not in REVOICE: sys.exit(f'chunk {n}: the script changed since its paid take. Ask the owner before re-voicing; nothing was sent. To authorise just this one: --revoice {n}')
            print(f'  chunk {n}: re-voicing on explicit --revoice authorisation')
        else: continue
    todo += len(text)
    sp = SPEAKERS.get(who[n - 1], {}); vid, vname, vmodel, vstab = sp.get('voice_id', VOICE), sp.get('name', NAME), sp.get('model', MODEL), sp.get('stability', STABILITY)
    if DRY: print(f'  would voice chunk {n} as {vname} ({len(text)} chars): {text[:70]}…'); continue
    d.mkdir(parents=True, exist_ok=True)
    body = {'text': text, 'model_id': vmodel, 'voice_settings': {'stability': vstab, 'similarity_boost': 0.8}}
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps?output_format=mp3_44100_128',
                                 data=json.dumps(body).encode(), headers={'xi-api-key': key(), 'content-type': 'application/json'})
    try: res = json.loads(urllib.request.urlopen(req, timeout=300).read())
    except urllib.error.HTTPError as err: sys.exit(f'chunk {n}: HTTP {err.code} {err.read()[:300]!r}')
    al = res.get('alignment') or res.get('normalized_alignment')
    want = [w for w in spoken(text).split() if norm(w)]
    (d / 'take.mp3').write_bytes(base64.b64decode(res['audio_base64'])); (d / 'alignment.json').write_text(json.dumps(al))
    (d / 'take.json').write_text(json.dumps({'voice': vid, 'name': vname, 'model': vmodel, 'stability': vstab, 'characters': len(text), 'text': text}, indent=1))
    print(f'  chunk {n}: voiced, {len(text)} characters billed, {len(align_words(al))}/{len(want)} words aligned', flush=True)
if DRY: sys.exit(f'dry run: {todo} characters would be billed ({total - todo} already paid)')

# build the track: each chunk from just before its first word to just after its last, a short gap, then the next
dur = lambda f: float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)], capture_output=True, text=True).stdout)
words, wavs, t = [], [], 0.0
for n, text in enumerate(chunks, 1):
    d = OUT / f'{n:02d}'; al = align_words(json.loads((d / 'alignment.json').read_text())); want = [w for w in spoken(text).split() if norm(w)]
    a0, b0 = max(0.0, al[0][1] - 0.04), min(dur(d / 'take.mp3'), al[-1][2] + 0.1); wav = d / 'part.wav'
    # the voice never stops: any pause over MAX_PAUSE is cut down to it (from the middle of the pause), and later words move up
    keep, cut, shift, start = [], 0.0, [0.0] * len(al), a0
    for i in range(len(al) - 1):
        g = al[i + 1][1] - al[i][2]
        if g > MAX_PAUSE: x = g - MAX_PAUSE; mid = al[i][2] + g / 2; keep.append((start, mid - x / 2)); start = mid + x / 2; cut += x
        shift[i + 1] = cut
    keep.append((start, b0))
    sel = '+'.join(f'between(t,{x:.3f},{y:.3f})' for x, y in keep)
    kp = 2 ** (SPEAKERS.get(who[n - 1], {}).get('pitch', PITCH) / 12); pf = f',asetrate=48000*{kp:.5f},aresample=48000,atempo={1 / kp:.5f}' if SPEAKERS else ''
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(d / 'take.mp3'), '-af', f"aselect='{sel}',asetpts=N/SR/TB,aresample=48000{pf},apad=pad_dur={pause_after.get(n, GAP)}", '-ar', '48000', '-ac', '1', str(wav)], check=True)
    al = [(w, a - sh, b - sh) for (w, a, b), sh in zip(al, shift)]
    if len(al) == len(want):
        for w, (_, a, b) in zip(want, al): words.append({'w': show(w), 's': round(t + a - a0, 3), 'e': round(t + b - a0, 3)})
    else:   # the model read a token as several words (or none): spread this chunk's words over its span by length
        print(f'  chunk {n}: {len(al)} aligned words for {len(want)} script words; spread by length')
        span0, span1 = al[0][1] - a0, al[-1][2] - a0; wt = [len(w) + 1 for w in want]; tot, c = sum(wt), 0.0
        for w, x in zip(want, wt): words.append({'w': show(w), 's': round(t + span0 + c / tot * (span1 - span0), 3), 'e': round(t + span0 + (c + x - 1) / tot * (span1 - span0), 3)}); c += x
    t += dur(wav); wavs.append(wav)
lst = OUT / 'concat.txt'; lst.write_text(''.join(f"file '{w}'\n" for w in wavs))
k = 1 if SPEAKERS else 2 ** (PITCH / 12)   # pitch up without changing the speed (with speakers each chunk was pitched on its own)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-af', f'asetrate=48000*{k:.5f},aresample=48000,atempo={1 / k:.5f}', '-ar', '48000', '-ac', '1', str(OUT / 'voice.wav')], check=True)
(OUT / 'words.json').write_text(json.dumps(words))
print(f'voice.wav {dur(OUT / "voice.wav"):.2f} s, {len(words)} words, {len(words) / dur(OUT / "voice.wav") * 60:.0f} wpm; {total} characters in paid takes')
